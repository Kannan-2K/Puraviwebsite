import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { customerAuthService } from '../services/customer-auth.service.js';
import { UnauthorizedError } from '../utils/errors.js';

export const CUSTOMER_REFRESH_COOKIE = 'puravi_rt';

function setCustomerRefreshCookie(res: Response, token: string): void {
  res.cookie(CUSTOMER_REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/v1/store/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function getAuthContext(req: Request) {
  return {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  };
}

export const customerAuthController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await customerAuthService.register(req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await customerAuthService.verifyEmail(req.body.token, getAuthContext(req));
      setCustomerRefreshCookie(res, result.rawRefreshToken);
      res.json({
        success: true,
        data: { accessToken: result.accessToken, user: result.user },
      });
    } catch (err) {
      next(err);
    }
  },

  async resendVerification(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await customerAuthService.resendVerification(req.body.email);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await customerAuthService.login(req.body, getAuthContext(req));
      setCustomerRefreshCookie(res, result.rawRefreshToken);
      res.json({
        success: true,
        data: { accessToken: result.accessToken, user: result.user },
      });
    } catch (err) {
      next(err);
    }
  },

  async requestOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await customerAuthService.requestOtp(req.body.email);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await customerAuthService.verifyOtp(req.body, getAuthContext(req));
      setCustomerRefreshCookie(res, result.rawRefreshToken);
      res.json({
        success: true,
        data: { accessToken: result.accessToken, user: result.user },
      });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const rawToken = req.cookies?.[CUSTOMER_REFRESH_COOKIE] as string | undefined;
      if (!rawToken) {
        throw new UnauthorizedError('Missing refresh cookie', 'MISSING_REFRESH_COOKIE');
      }
      const result = await customerAuthService.refresh(rawToken, getAuthContext(req));
      setCustomerRefreshCookie(res, result.rawRefreshToken);
      res.json({
        success: true,
        data: { accessToken: result.accessToken, user: result.user },
      });
    } catch (err) {
      res.clearCookie(CUSTOMER_REFRESH_COOKIE, { path: '/api/v1/store/auth' });
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const rawToken = req.cookies?.[CUSTOMER_REFRESH_COOKIE] as string | undefined;
      await customerAuthService.logout(rawToken);
      res.clearCookie(CUSTOMER_REFRESH_COOKIE, { path: '/api/v1/store/auth' });
      res.json({ success: true, data: { loggedOut: true } });
    } catch (err) {
      next(err);
    }
  },
};
