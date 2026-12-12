import { randomUUID } from 'node:crypto';
import { authenticator } from 'otplib';
import { BRAND_CONFIG } from '@puravi/shared';
import { authRepository } from '../repositories/auth.repository.js';
import {
  decryptSecret,
  encryptSecret,
  generateOpaqueToken,
  sha256,
  verifyPassword,
} from '../utils/crypto.js';
import { BadRequestError, UnauthorizedError } from '../utils/errors.js';
import { signAdmin2faChallenge, signAdminAccessToken, verifyAdmin2faChallenge } from '../utils/jwt.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const ADMIN_REFRESH_TTL_MS = 12 * 60 * 60 * 1000;

interface AuthContext {
  ipAddress?: string;
  userAgent?: string;
}

async function issueAdminTokens(
  admin: { id: string; email: string; name: string; role: 'SUPER_ADMIN' | 'MANAGER' | 'SUPPORT' },
  ctx: AuthContext,
  existingFamilyId?: string,
) {
  const accessToken = signAdminAccessToken(admin.id, admin.email, admin.role);
  const rawRefreshToken = generateOpaqueToken(48);
  const familyId = existingFamilyId ?? randomUUID();

  const record = await authRepository.createRefreshToken({
    tokenHash: sha256(rawRefreshToken),
    familyId,
    adminUserId: admin.id,
    expiresAt: new Date(Date.now() + ADMIN_REFRESH_TTL_MS),
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return {
    accessToken,
    rawRefreshToken,
    refreshTokenRecordId: record.id,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
  };
}

export const adminAuthService = {
  async login(input: { email: string; password: string }, ctx: AuthContext) {
    const admin = await authRepository.findAdminByEmail(input.email);
    if (!admin || !admin.isActive) {
      throw new UnauthorizedError('Invalid admin credentials', 'INVALID_CREDENTIALS');
    }
    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      throw new UnauthorizedError('Admin account locked for 15 minutes', 'ACCOUNT_LOCKED');
    }

    const valid = await verifyPassword(admin.passwordHash, input.password);
    if (!valid) {
      const nextAttempts = admin.failedLoginAttempts + 1;
      const lockedUntil =
        nextAttempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null;
      await authRepository.updateAdminLockout(admin.id, nextAttempts, lockedUntil);
      throw new UnauthorizedError('Invalid admin credentials', 'INVALID_CREDENTIALS');
    }

    if (admin.totpEnabled && admin.totpSecretEncrypted) {
      return {
        requires2fa: true as const,
        challengeToken: signAdmin2faChallenge(admin.id),
      };
    }

    await authRepository.updateAdminLastLogin(admin.id);
    const tokens = await issueAdminTokens(admin, ctx);
    return { requires2fa: false as const, ...tokens };
  },

  async verify2fa(input: { challengeToken: string; code: string }, ctx: AuthContext) {
    let adminId: string;
    try {
      adminId = verifyAdmin2faChallenge(input.challengeToken).sub;
    } catch {
      throw new UnauthorizedError('Invalid or expired 2FA challenge', 'INVALID_2FA_CHALLENGE');
    }

    const admin = await authRepository.findAdminById(adminId);
    if (!admin || !admin.isActive || !admin.totpSecretEncrypted) {
      throw new UnauthorizedError('Admin 2FA not available', 'INVALID_2FA');
    }

    const secret = decryptSecret(admin.totpSecretEncrypted);
    const isValid = authenticator.verify({ token: input.code, secret });
    if (!isValid) {
      throw new UnauthorizedError('Invalid 2FA code', 'INVALID_2FA_CODE');
    }

    await authRepository.updateAdminLastLogin(admin.id);
    return issueAdminTokens(admin, ctx);
  },

  async setup2fa(adminId: string) {
    const admin = await authRepository.findAdminById(adminId);
    if (!admin) throw new UnauthorizedError('Admin not found');

    const secret = authenticator.generateSecret();
    await authRepository.setAdminTotpSecret(admin.id, encryptSecret(secret), false);
    const otpauthUrl = authenticator.keyuri(admin.email, `${BRAND_CONFIG.name} Admin`, secret);
    return { secret, otpauthUrl };
  },

  async enable2fa(adminId: string, code: string) {
    const admin = await authRepository.findAdminById(adminId);
    if (!admin || !admin.totpSecretEncrypted) {
      throw new BadRequestError('2FA setup has not been initiated', 'TOTP_NOT_SETUP');
    }
    const secret = decryptSecret(admin.totpSecretEncrypted);
    if (!authenticator.verify({ token: code, secret })) {
      throw new BadRequestError('Invalid 2FA verification code', 'INVALID_2FA_CODE');
    }
    await authRepository.setAdminTotpSecret(admin.id, admin.totpSecretEncrypted, true);
    return { totpEnabled: true };
  },

  async refresh(rawRefreshToken: string, ctx: AuthContext) {
    const existing = await authRepository.findRefreshTokenByHash(sha256(rawRefreshToken));
    if (!existing || !existing.adminUserId) {
      throw new UnauthorizedError('Invalid admin refresh token', 'INVALID_REFRESH_TOKEN');
    }
    if (existing.revokedAt || existing.replacedByTokenId) {
      await authRepository.revokeRefreshTokenFamily(existing.familyId);
      throw new UnauthorizedError('Refresh token reuse detected', 'TOKEN_REUSE_DETECTED');
    }
    if (existing.expiresAt <= new Date()) {
      throw new UnauthorizedError('Admin session expired', 'REFRESH_EXPIRED');
    }

    const admin = await authRepository.findAdminById(existing.adminUserId);
    if (!admin || !admin.isActive) {
      throw new UnauthorizedError('Admin account unavailable');
    }

    const next = await issueAdminTokens(admin, ctx, existing.familyId);
    await authRepository.markRefreshTokenReplaced(existing.id, next.refreshTokenRecordId);
    return next;
  },

  async logout(rawRefreshToken: string | undefined) {
    if (!rawRefreshToken) return;
    const existing = await authRepository.findRefreshTokenByHash(sha256(rawRefreshToken));
    if (existing) {
      await authRepository.revokeRefreshTokenFamily(existing.familyId);
    }
  },
};
