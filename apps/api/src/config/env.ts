import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    STOREFRONT_ORIGIN: z.string().url('STOREFRONT_ORIGIN must be a valid URL'),
    ADMIN_ORIGIN: z.string().url('ADMIN_ORIGIN must be a valid URL'),
    JWT_CUSTOMER_SECRET: z.string().min(32, 'JWT_CUSTOMER_SECRET must be at least 32 characters'),
    JWT_CUSTOMER_REFRESH_SECRET: z
      .string()
      .min(32, 'JWT_CUSTOMER_REFRESH_SECRET must be at least 32 characters'),
    JWT_ADMIN_SECRET: z.string().min(32, 'JWT_ADMIN_SECRET must be at least 32 characters'),
    JWT_ADMIN_REFRESH_SECRET: z
      .string()
      .min(32, 'JWT_ADMIN_REFRESH_SECRET must be at least 32 characters'),
    TOTP_ENCRYPTION_KEY: z
      .string()
      .regex(/^[0-9a-fA-F]{64}$/, 'TOTP_ENCRYPTION_KEY must be a 64-char hex string'),
    RAZORPAY_KEY_ID: z.string().min(1, 'RAZORPAY_KEY_ID is required'),
    RAZORPAY_KEY_SECRET: z.string().min(1, 'RAZORPAY_KEY_SECRET is required'),
    RAZORPAY_WEBHOOK_SECRET: z.string().min(1, 'RAZORPAY_WEBHOOK_SECRET is required'),
    SMTP_HOST: z.string().min(1).default('localhost'),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
    SMTP_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    SMTP_USER: z.string().optional().default(''),
    SMTP_PASS: z.string().optional().default(''),
    EMAIL_FROM: z.string().min(1).default('PURAVI <no-reply@puravi.local>'),
    SUPABASE_URL: z.string().optional().default(''),
    SUPABASE_STORAGE_BUCKET: z.string().min(1).default('product-images'),
    SUPABASE_S3_REGION: z.string().min(1).default('ap-south-1'),
    SUPABASE_S3_ENDPOINT: z.string().optional().default(''),
    SUPABASE_S3_ACCESS_KEY_ID: z.string().optional().default(''),
    SUPABASE_S3_SECRET_ACCESS_KEY: z.string().optional().default(''),
    CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
    CLOUDINARY_API_KEY: z.string().optional().default(''),
    CLOUDINARY_API_SECRET: z.string().optional().default(''),
  })
  .refine((data) => data.JWT_CUSTOMER_SECRET !== data.JWT_ADMIN_SECRET, {
    message: 'JWT_CUSTOMER_SECRET and JWT_ADMIN_SECRET must be different',
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('❌ Invalid environment configuration:', parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  return parsed.data;
}

export const env = loadEnv();
