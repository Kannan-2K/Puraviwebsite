import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  adminUser: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  refreshToken: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  otpCode: {
    create: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  emailVerificationToken: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

import { createApp } from '../src/app.js';
import { hashPassword, sha256 } from '../src/utils/crypto.js';
import { signCustomerAccessToken } from '../src/utils/jwt.js';

const app = createApp();

describe('Auth & Security Controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects weak passwords on registration', async () => {
    const res = await request(app).post('/api/v1/store/auth/register').send({
      name: 'Test User',
      email: 'weak@puravi.in',
      password: 'password',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('locks customer account after 5 failed login attempts', async () => {
    const passwordHash = await hashPassword('ValidPass@123');
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'fan@puravi.in',
      name: 'Fan',
      passwordHash,
      isBlocked: false,
      emailVerifiedAt: new Date(),
      deletedAt: null,
      failedLoginAttempts: 4,
      lockedUntil: null,
    });
    mockPrisma.user.update.mockResolvedValue({});

    const res = await request(app).post('/api/v1/store/auth/login').send({
      email: 'fan@puravi.in',
      password: 'WrongPassword@1',
    });

    expect(res.status).toBe(401);
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({
          failedLoginAttempts: 5,
          lockedUntil: expect.any(Date),
        }),
      }),
    );
  });

  it('detects refresh token reuse and revokes the entire token family', async () => {
    const reusedToken = 'reused-raw-token';
    mockPrisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      tokenHash: sha256(reusedToken),
      familyId: 'fam-99',
      userId: 'user-1',
      revokedAt: new Date(),
      replacedByTokenId: 'rt-2',
      expiresAt: new Date(Date.now() + 60_000),
    });
    mockPrisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });

    const res = await request(app)
      .post('/api/v1/store/auth/refresh')
      .set('x-test-skip-csrf', 'true')
      .set('Cookie', [`puravi_rt=${reusedToken}`]);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_REUSE_DETECTED');
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { familyId: 'fam-99', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('blocks customer JWT from accessing admin routes (RBAC/Audience isolation)', async () => {
    const customerToken = signCustomerAccessToken('user-1', 'fan@puravi.in');
    const res = await request(app)
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('enforces rate limiting on OTP requests', async () => {
    mockPrisma.otpCode.create.mockResolvedValue({ id: 'otp-1' });
    const statuses: number[] = [];

    for (let i = 0; i < 6; i++) {
      const res = await request(app)
        .post('/api/v1/store/auth/otp/request')
        .send({ email: 'ratelimit@puravi.in' });
      statuses.push(res.status);
    }

    expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(statuses[5]).toBe(429);
  });

  it('requires email confirmation on registration and blocks unverified login until confirmed', async () => {
    const passwordHash = await hashPassword('ValidPass@123');
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    mockPrisma.user.create.mockResolvedValueOnce({
      id: 'user-new',
      email: 'new@puravi.in',
      name: 'New Fan',
      emailVerifiedAt: null,
    });
    mockPrisma.emailVerificationToken.create.mockResolvedValueOnce({ id: 'evt-1' });

    const regRes = await request(app).post('/api/v1/store/auth/register').send({
      name: 'New Fan',
      email: 'new@puravi.in',
      password: 'ValidPass@123',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.requiresEmailVerification).toBe(true);
    expect(regRes.body.data.accessToken).toBeUndefined();

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'user-new',
      email: 'new@puravi.in',
      name: 'New Fan',
      passwordHash,
      isBlocked: false,
      emailVerifiedAt: null,
      deletedAt: null,
      failedLoginAttempts: 0,
      lockedUntil: null,
    });

    const loginRes = await request(app).post('/api/v1/store/auth/login').send({
      email: 'new@puravi.in',
      password: 'ValidPass@123',
    });

    expect(loginRes.status).toBe(403);
    expect(loginRes.body.error.code).toBe('EMAIL_NOT_VERIFIED');
  });
});
