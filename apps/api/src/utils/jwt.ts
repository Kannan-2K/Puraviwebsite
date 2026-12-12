import jwt from 'jsonwebtoken';
import type { AdminRole } from '@puravi/shared';
import { env } from '../config/env.js';

const ISSUER = 'puravi-api';
const CUSTOMER_AUDIENCE = 'puravi-store';
const ADMIN_AUDIENCE = 'puravi-admin';

export interface CustomerAccessPayload {
  sub: string;
  email: string;
  type: 'customer';
}

export interface AdminAccessPayload {
  sub: string;
  email: string;
  role: AdminRole;
  type: 'admin';
}

export interface AdminChallengePayload {
  sub: string;
  type: 'admin_2fa_challenge';
}

export function signCustomerAccessToken(userId: string, email: string): string {
  const payload: CustomerAccessPayload = { sub: userId, email, type: 'customer' };
  return jwt.sign(payload, env.JWT_CUSTOMER_SECRET, {
    expiresIn: '15m',
    issuer: ISSUER,
    audience: CUSTOMER_AUDIENCE,
  });
}

export function verifyCustomerAccessToken(token: string): CustomerAccessPayload {
  const decoded = jwt.verify(token, env.JWT_CUSTOMER_SECRET, {
    issuer: ISSUER,
    audience: CUSTOMER_AUDIENCE,
  });
  return decoded as CustomerAccessPayload;
}

export function signAdminAccessToken(adminId: string, email: string, role: AdminRole): string {
  const payload: AdminAccessPayload = { sub: adminId, email, role, type: 'admin' };
  return jwt.sign(payload, env.JWT_ADMIN_SECRET, {
    expiresIn: '15m',
    issuer: ISSUER,
    audience: ADMIN_AUDIENCE,
  });
}

export function verifyAdminAccessToken(token: string): AdminAccessPayload {
  const decoded = jwt.verify(token, env.JWT_ADMIN_SECRET, {
    issuer: ISSUER,
    audience: ADMIN_AUDIENCE,
  });
  return decoded as AdminAccessPayload;
}

export function signAdmin2faChallenge(adminId: string): string {
  const payload: AdminChallengePayload = { sub: adminId, type: 'admin_2fa_challenge' };
  return jwt.sign(payload, env.JWT_ADMIN_SECRET, {
    expiresIn: '5m',
    issuer: ISSUER,
    audience: ADMIN_AUDIENCE,
  });
}

export function verifyAdmin2faChallenge(token: string): AdminChallengePayload {
  const decoded = jwt.verify(token, env.JWT_ADMIN_SECRET, {
    issuer: ISSUER,
    audience: ADMIN_AUDIENCE,
  }) as AdminChallengePayload;
  if (decoded.type !== 'admin_2fa_challenge') {
    throw new Error('Invalid challenge token');
  }
  return decoded;
}
