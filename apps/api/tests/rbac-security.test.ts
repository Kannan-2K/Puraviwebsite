import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = vi.hoisted(() => ({
  adminUser: {
    findUnique: vi.fn(),
  },
  storeSettings: {
    upsert: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
}));

vi.mock('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

import { createApp } from '../src/app.js';
import { signAdminAccessToken } from '../src/utils/jwt.js';

const app = createApp();

describe('Admin RBAC Enforcement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects SUPPORT role on SUPER_ADMIN-only settings route with 403', async () => {
    mockPrisma.adminUser.findUnique.mockResolvedValue({
      id: 'adm-support',
      email: 'support@puravi.in',
      role: 'SUPPORT',
      isActive: true,
    });
    const token = signAdminAccessToken('adm-support', 'support@puravi.in', 'SUPPORT');

    const res = await request(app)
      .patch('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ gstPercent: 18 });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows SUPER_ADMIN to update settings and records an audit log', async () => {
    mockPrisma.adminUser.findUnique.mockResolvedValue({
      id: 'adm-super',
      email: 'admin@puravi.in',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    mockPrisma.storeSettings.upsert.mockResolvedValue({ id: 'singleton', codEnabled: false });
    mockPrisma.auditLog.create.mockResolvedValue({ id: 'log-1' });

    const token = signAdminAccessToken('adm-super', 'admin@puravi.in', 'SUPER_ADMIN');

    const res = await request(app)
      .patch('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ gstPercent: 18 });

    expect(res.status).toBe(200);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
