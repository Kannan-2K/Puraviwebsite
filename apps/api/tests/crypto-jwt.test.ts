import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret, hashPassword, verifyPassword } from '../src/utils/crypto.js';
import {
  signAdminAccessToken,
  signCustomerAccessToken,
  verifyAdminAccessToken,
  verifyCustomerAccessToken,
} from '../src/utils/jwt.js';

describe('Crypto & JWT Isolation', () => {
  it('hashes and verifies passwords with argon2id', async () => {
    const hash = await hashPassword('StreetWear@2026');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(hash, 'StreetWear@2026')).toBe(true);
    expect(await verifyPassword(hash, 'WrongPassword1!')).toBe(false);
  });

  it('encrypts and decrypts TOTP secrets using AES-256-GCM', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it('enforces strict audience/secret isolation between customer and admin JWTs', () => {
    const customerToken = signCustomerAccessToken('cust-1', 'c@puravi.in');
    const adminToken = signAdminAccessToken('adm-1', 'a@puravi.in', 'SUPER_ADMIN');

    expect(verifyCustomerAccessToken(customerToken).sub).toBe('cust-1');
    expect(verifyAdminAccessToken(adminToken).role).toBe('SUPER_ADMIN');

    expect(() => verifyAdminAccessToken(customerToken)).toThrow();
    expect(() => verifyCustomerAccessToken(adminToken)).toThrow();
  });
});
