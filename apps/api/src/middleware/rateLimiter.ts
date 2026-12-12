import rateLimit from 'express-rate-limit';
import type { RequestHandler } from 'express';

function createLimiter(windowMs: number, max: number, message: string): RequestHandler {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message,
        },
      });
    },
  });
}

export const globalRateLimiter = createLimiter(
  15 * 60 * 1000,
  300,
  'Too many requests. Please try again later.',
);

export const authRateLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  'Too many authentication attempts. Please try again later.',
);

export const otpRateLimiter = createLimiter(
  10 * 60 * 1000,
  5,
  'Too many OTP requests. Please wait before requesting another code.',
);

export const checkoutRateLimiter = createLimiter(
  10 * 60 * 1000,
  20,
  'Too many checkout attempts. Please wait a moment.',
);

export const searchRateLimiter = createLimiter(
  1 * 60 * 1000,
  60,
  'Too many search requests. Please slow down.',
);
