import { Router } from 'express';
import {
  adminTotpEnableSchema,
  adminTotpVerifySchema,
  loginSchema,
} from '@puravi/shared';
import { adminAuthController } from '../../../controllers/admin-auth.controller.js';
import { requireAdminAuth } from '../../../middleware/auth.js';
import { issueCsrfToken, requireCsrf } from '../../../middleware/csrf.js';
import { authRateLimiter } from '../../../middleware/rateLimiter.js';
import { validate } from '../../../middleware/validate.js';

export const adminAuthRouter = Router();

adminAuthRouter.get('/csrf', issueCsrfToken);
adminAuthRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  adminAuthController.login,
);
adminAuthRouter.post(
  '/2fa/verify',
  authRateLimiter,
  validate({ body: adminTotpVerifySchema }),
  adminAuthController.verify2fa,
);
adminAuthRouter.post('/2fa/setup', requireAdminAuth, adminAuthController.setup2fa);
adminAuthRouter.post(
  '/2fa/enable',
  requireAdminAuth,
  validate({ body: adminTotpEnableSchema }),
  adminAuthController.enable2fa,
);
adminAuthRouter.post('/refresh', requireCsrf, adminAuthController.refresh);
adminAuthRouter.post('/logout', requireCsrf, adminAuthController.logout);
adminAuthRouter.get('/me', requireAdminAuth, (req, res) => {
  res.json({ success: true, data: req.admin });
});
