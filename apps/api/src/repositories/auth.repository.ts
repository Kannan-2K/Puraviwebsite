import { prisma } from '../config/prisma.js';
import type { OtpPurpose } from '@prisma/client';

export const authRepository = {
  findCustomerByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findCustomerById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  createCustomer(data: { email: string; name: string; passwordHash?: string; phone?: string }) {
    return prisma.user.create({ data });
  },

  updateCustomerLockout(id: string, failedLoginAttempts: number, lockedUntil: Date | null) {
    return prisma.user.update({
      where: { id },
      data: { failedLoginAttempts, lockedUntil },
    });
  },

  findAdminByEmail(email: string) {
    return prisma.adminUser.findUnique({ where: { email } });
  },

  findAdminById(id: string) {
    return prisma.adminUser.findUnique({ where: { id } });
  },

  updateAdminLockout(id: string, failedLoginAttempts: number, lockedUntil: Date | null) {
    return prisma.adminUser.update({
      where: { id },
      data: { failedLoginAttempts, lockedUntil },
    });
  },

  updateAdminLastLogin(id: string) {
    return prisma.adminUser.update({
      where: { id },
      data: { lastLoginAt: new Date(), failedLoginAttempts: 0, lockedUntil: null },
    });
  },

  setAdminTotpSecret(id: string, totpSecretEncrypted: string, totpEnabled: boolean) {
    return prisma.adminUser.update({
      where: { id },
      data: { totpSecretEncrypted, totpEnabled },
    });
  },

  createRefreshToken(data: {
    tokenHash: string;
    familyId: string;
    userId?: string;
    adminUserId?: string;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return prisma.refreshToken.create({ data });
  },

  findRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  },

  markRefreshTokenReplaced(id: string, replacedByTokenId: string) {
    return prisma.refreshToken.update({
      where: { id },
      data: { replacedByTokenId, revokedAt: new Date() },
    });
  },

  revokeRefreshTokenFamily(familyId: string) {
    return prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  createOtpCode(data: { email: string; codeHash: string; purpose: OtpPurpose; expiresAt: Date }) {
    return prisma.otpCode.create({ data });
  },

  findLatestValidOtp(email: string, purpose: OtpPurpose) {
    return prisma.otpCode.findFirst({
      where: {
        email,
        purpose,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  incrementOtpAttempts(id: string) {
    return prisma.otpCode.update({
      where: { id },
      data: { attempts: { increment: 1 } },
    });
  },

  markOtpUsed(id: string) {
    return prisma.otpCode.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  },

  createEmailVerificationToken(data: { userId: string; tokenHash: string; expiresAt: Date }) {
    return prisma.emailVerificationToken.create({ data });
  },

  findEmailVerificationTokenByHash(tokenHash: string) {
    return prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  },

  markCustomerEmailVerified(userId: string, tokenId?: string) {
    return prisma.$transaction(async (tx) => {
      if (tokenId) {
        await tx.emailVerificationToken.update({
          where: { id: tokenId },
          data: { usedAt: new Date() },
        });
      }
      return tx.user.update({
        where: { id: userId },
        data: { emailVerifiedAt: new Date() },
      });
    });
  },
};
