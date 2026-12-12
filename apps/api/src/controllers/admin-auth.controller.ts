import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { adminAuthService } from '../services/admin-auth.service.js';
import { UnauthorizedError } from '../utils/errors.js';

export const ADMIN_REFRESH_COOKIE = 'puravi_admin_rt';

function setAdminRefreshCookie(res: Response, token: string): void {
  res.cookie(ADMIN_REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/v1/admin/auth',
    maxAge: 12 * 60 * 60 * 1000,
  });
}

function getAuthContext(req: Request) {
  return {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  };
}

export const adminAuthController = {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await adminAuthService.login(req.body, getAuthContext(req));
      if (result.requires2fa) {
        res.json({
          success: true,
          data: { requires2fa: true, challengeToken: result.challengeToken },
        });
        return;
      }
      setAdminRefreshCookie(res, result.rawRefreshToken);
      res.json({
        success: true,
        data: {
          requires2fa: false,
          accessToken: result.accessToken,
          admin: result.admin,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async verify2fa(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await adminAuthService.verify2fa(req.body, getAuthContext(req));
      setAdminRefreshCookie(res, result.rawRefreshToken);
      res.json({
        success: true,
        data: { accessToken: result.accessToken, admin: result.admin },
      });
    } catch (err) {
      next(err);
    }
  },

  async setup2fa(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminAuthService.setup2fa(req.admin!.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async enable2fa(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminAuthService.enable2fa(req.admin!.id, req.body.code);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const rawToken = req.cookies?.[ADMIN_REFRESH_COOKIE] as string | undefined;
      if (!rawToken) {
        throw new UnauthorizedError('Missing admin refresh cookie', 'MISSING_REFRESH_COOKIE');
      }
      const result = await adminAuthService.refresh(rawToken, getAuthContext(req));
      setAdminRefreshCookie(res, result.rawRefreshToken);
      res.json({
        success: true,
        data: { accessToken: result.accessToken, admin: result.admin },
      });
    } catch (err) {
      res.clearCookie(ADMIN_REFRESH_COOKIE, { path: '/api/v1/admin/auth' });
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const rawToken = req.cookies?.[ADMIN_REFRESH_COOKIE] as string | undefined;
      await adminAuthService.logout(rawToken);
      res.clearCookie(ADMIN_REFRESH_COOKIE, { path: '/api/v1/admin/auth' });
      res.json({ success: true, data: { loggedOut: true } });
    } catch (err) {
      next(err);
    }
  },
};
