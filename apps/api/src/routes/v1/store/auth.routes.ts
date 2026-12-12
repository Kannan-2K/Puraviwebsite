import { Router } from 'express';
import {
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  registerSchema,
  resendVerificationSchema,
  verifyEmailTokenSchema,
} from '@puravi/shared';
import { customerAuthController } from '../../../controllers/customer-auth.controller.js';
import { issueCsrfToken, requireCsrf } from '../../../middleware/csrf.js';
import { authRateLimiter, otpRateLimiter } from '../../../middleware/rateLimiter.js';
import { validate } from '../../../middleware/validate.js';

export const storeAuthRouter = Router();

storeAuthRouter.get('/csrf', issueCsrfToken);
storeAuthRouter.post(
  '/register',
  authRateLimiter,
  validate({ body: registerSchema }),
  customerAuthController.register,
);
storeAuthRouter.post(
  '/verify-email',
  authRateLimiter,
  validate({ body: verifyEmailTokenSchema }),
  customerAuthController.verifyEmail,
);
storeAuthRouter.post(
  '/resend-verification',
  otpRateLimiter,
  validate({ body: resendVerificationSchema }),
  customerAuthController.resendVerification,
);
storeAuthRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  customerAuthController.login,
);
storeAuthRouter.post(
  '/otp/request',
  otpRateLimiter,
  validate({ body: otpRequestSchema }),
  customerAuthController.requestOtp,
);
storeAuthRouter.post(
  '/otp/verify',
  authRateLimiter,
  validate({ body: otpVerifySchema }),
  customerAuthController.verifyOtp,
);
storeAuthRouter.post('/refresh', requireCsrf, customerAuthController.refresh);
storeAuthRouter.post('/logout', requireCsrf, customerAuthController.logout);
