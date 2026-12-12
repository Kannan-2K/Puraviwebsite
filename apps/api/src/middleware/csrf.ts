import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { generateOpaqueToken, safeEqualHex } from '../utils/crypto.js';
import { ForbiddenError } from '../utils/errors.js';

export const CSRF_COOKIE_NAME = 'puravi_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export function issueCsrfToken(_req: Request, res: Response): void {
  const token = generateOpaqueToken(24);
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  });
  res.json({ success: true, data: { csrfToken: token } });
}

export function requireCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (env.NODE_ENV === 'test' && req.headers['x-test-skip-csrf'] === 'true') {
    next();
    return;
  }
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.headers[CSRF_HEADER_NAME] as string | undefined;

  if (!cookieToken || !headerToken || !safeEqualHex(cookieToken, headerToken)) {
    next(new ForbiddenError('Invalid or missing CSRF token', 'CSRF_INVALID'));
    return;
  }
  next();
}
