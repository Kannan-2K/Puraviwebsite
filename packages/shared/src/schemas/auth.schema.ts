import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character');

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: passwordSchema,
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const otpRequestSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export const otpVerifySchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  code: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const adminTotpVerifySchema = z.object({
  challengeToken: z.string().min(10),
  code: z.string().trim().regex(/^\d{6}$/, '2FA code must be 6 digits'),
});

export const adminTotpEnableSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, '2FA code must be 6 digits'),
});

export const verifyEmailTokenSchema = z.object({
  token: z.string().trim().min(20).max(256),
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});
