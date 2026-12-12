import type { NextFunction, Request, Response } from 'express';
import type { AdminRole } from '@puravi/shared';
import { prisma } from '../config/prisma.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { verifyAdminAccessToken, verifyCustomerAccessToken } from '../utils/jwt.js';

export interface AuthenticatedCustomer {
  id: string;
  email: string;
}

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: AdminRole;
}

declare module 'express-serve-static-core' {
  interface Request {
    customer?: AuthenticatedCustomer;
    admin?: AuthenticatedAdmin;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

export async function requireCustomerAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new UnauthorizedError('Missing bearer token');
    }
    const payload = verifyCustomerAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, isBlocked: true, deletedAt: true },
    });
    if (!user || user.isBlocked || user.deletedAt) {
      throw new UnauthorizedError('Account unavailable');
    }
    req.customer = { id: user.id, email: user.email };
    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      next(err);
      return;
    }
    next(new UnauthorizedError('Invalid or expired access token'));
  }
}

export async function requireAdminAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new UnauthorizedError('Missing admin bearer token');
    }
    const payload = verifyAdminAccessToken(token);
    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, isActive: true },
    });
    if (!admin || !admin.isActive) {
      throw new UnauthorizedError('Admin account unavailable');
    }
    req.admin = { id: admin.id, email: admin.email, role: admin.role };
    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      next(err);
      return;
    }
    next(new UnauthorizedError('Invalid or expired admin token'));
  }
}

export function requireRole(...allowedRoles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.admin) {
      next(new UnauthorizedError('Admin authentication required'));
      return;
    }
    if (!allowedRoles.includes(req.admin.role)) {
      next(new ForbiddenError('Insufficient permissions for this action'));
      return;
    }
    next();
  };
}
