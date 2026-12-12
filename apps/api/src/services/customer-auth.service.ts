import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { authRepository } from '../repositories/auth.repository.js';
import { sendOtpEmail, sendVerificationEmail } from './email.service.js';
import {
  generateOpaqueToken,
  generateOtpCode,
  hashPassword,
  sha256,
  verifyPassword,
} from '../utils/crypto.js';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { signCustomerAccessToken } from '../utils/jwt.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

interface AuthContext {
  ipAddress?: string;
  userAgent?: string;
}

async function issueCustomerTokens(
  user: { id: string; email: string; name: string },
  ctx: AuthContext,
  existingFamilyId?: string,
) {
  const accessToken = signCustomerAccessToken(user.id, user.email);
  const rawRefreshToken = generateOpaqueToken(48);
  const familyId = existingFamilyId ?? randomUUID();

  const record = await authRepository.createRefreshToken({
    tokenHash: sha256(rawRefreshToken),
    familyId,
    userId: user.id,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return {
    accessToken,
    rawRefreshToken,
    refreshTokenRecordId: record.id,
    user: { id: user.id, email: user.email, name: user.name },
  };
}

export const customerAuthService = {
  async register(
    input: { name: string; email: string; password: string; phone?: string },
  ) {
    const existing = await authRepository.findCustomerByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
    }
    const passwordHash = await hashPassword(input.password);
    const user = await authRepository.createCustomer({
      name: input.name,
      email: input.email,
      passwordHash,
      phone: input.phone,
    });

    const rawToken = generateOpaqueToken(32);
    await authRepository.createEmailVerificationToken({
      userId: user.id,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
    });

    const verifyUrl = `${env.STOREFRONT_ORIGIN}/verify-email?token=${encodeURIComponent(rawToken)}`;
    await sendVerificationEmail({ email: user.email, name: user.name, verifyUrl });

    return {
      requiresEmailVerification: true as const,
      message: 'Account created! Please check your email and click the confirmation link to verify your account.',
    };
  },

  async verifyEmail(rawToken: string, ctx: AuthContext) {
    const record = await authRepository.findEmailVerificationTokenByHash(sha256(rawToken));
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      throw new UnauthorizedError('Confirmation link is invalid or expired', 'INVALID_VERIFICATION_TOKEN');
    }
    if (record.user.isBlocked || record.user.deletedAt) {
      throw new ForbiddenError('Account unavailable', 'ACCOUNT_BLOCKED');
    }

    const verifiedUser = await authRepository.markCustomerEmailVerified(record.userId, record.id);
    return issueCustomerTokens(verifiedUser, ctx);
  },

  async resendVerification(email: string) {
    const user = await authRepository.findCustomerByEmail(email);
    if (user && !user.emailVerifiedAt && !user.isBlocked && !user.deletedAt) {
      const rawToken = generateOpaqueToken(32);
      await authRepository.createEmailVerificationToken({
        userId: user.id,
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
      });
      const verifyUrl = `${env.STOREFRONT_ORIGIN}/verify-email?token=${encodeURIComponent(rawToken)}`;
      await sendVerificationEmail({ email: user.email, name: user.name, verifyUrl });
    }
    return {
      message: 'If your account exists and is unverified, a confirmation link has been sent.',
    };
  },

  async login(input: { email: string; password: string }, ctx: AuthContext) {
    const user = await authRepository.findCustomerByEmail(input.email);
    if (!user || !user.passwordHash || user.deletedAt) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    if (user.isBlocked) {
      throw new ForbiddenError('Account is suspended. Contact support.', 'ACCOUNT_BLOCKED');
    }
    if (!user.emailVerifiedAt) {
      throw new ForbiddenError(
        'Please confirm your email address before signing in. Check your inbox for the confirmation link.',
        'EMAIL_NOT_VERIFIED',
      );
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedError(
        'Too many failed attempts. Please try again in 15 minutes.',
        'ACCOUNT_LOCKED',
      );
    }

    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const lockedUntil =
        nextAttempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null;
      await authRepository.updateCustomerLockout(user.id, nextAttempts, lockedUntil);
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await authRepository.updateCustomerLockout(user.id, 0, null);
    }

    return issueCustomerTokens(user, ctx);
  },

  async requestOtp(email: string) {
    const code = generateOtpCode();
    await authRepository.createOtpCode({
      email,
      codeHash: sha256(code),
      purpose: 'LOGIN',
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });
    await sendOtpEmail(email, code);
    return { message: 'If the email is valid, a 6-digit login code has been sent.' };
  },

  async verifyOtp(input: { email: string; code: string }, ctx: AuthContext) {
    const otp = await authRepository.findLatestValidOtp(input.email, 'LOGIN');
    if (!otp || otp.attempts >= 5) {
      throw new UnauthorizedError('Invalid or expired OTP code', 'INVALID_OTP');
    }

    if (otp.codeHash !== sha256(input.code)) {
      await authRepository.incrementOtpAttempts(otp.id);
      throw new UnauthorizedError('Invalid or expired OTP code', 'INVALID_OTP');
    }

    await authRepository.markOtpUsed(otp.id);

    let user = await authRepository.findCustomerByEmail(input.email);
    if (!user) {
      const fallbackName = input.email.split('@')[0] ?? 'Customer';
      user = await authRepository.createCustomer({
        email: input.email,
        name: fallbackName,
      });
    }
    if (user.isBlocked || user.deletedAt) {
      throw new ForbiddenError('Account unavailable', 'ACCOUNT_BLOCKED');
    }
    if (!user.emailVerifiedAt) {
      user = await authRepository.markCustomerEmailVerified(user.id);
    }

    return issueCustomerTokens(user, ctx);
  },

  async refresh(rawRefreshToken: string, ctx: AuthContext) {
    const tokenHash = sha256(rawRefreshToken);
    const existing = await authRepository.findRefreshTokenByHash(tokenHash);

    if (!existing || !existing.userId) {
      throw new UnauthorizedError('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
    }

    // Reuse detection: if token was already revoked/replaced, revoke entire family
    if (existing.revokedAt || existing.replacedByTokenId) {
      await authRepository.revokeRefreshTokenFamily(existing.familyId);
      throw new UnauthorizedError('Refresh token reuse detected', 'TOKEN_REUSE_DETECTED');
    }

    if (existing.expiresAt <= new Date()) {
      throw new UnauthorizedError('Refresh token expired', 'REFRESH_EXPIRED');
    }

    const user = await authRepository.findCustomerById(existing.userId);
    if (!user || user.isBlocked || user.deletedAt) {
      throw new UnauthorizedError('Account unavailable', 'ACCOUNT_UNAVAILABLE');
    }

    const next = await issueCustomerTokens(user, ctx, existing.familyId);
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
