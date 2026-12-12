import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = vi.hoisted(() => ({
  adminUser: {
    findUnique: vi.fn(),
  },
}));

vi.mock('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { signAdminAccessToken } from '../src/utils/jwt.js';

const app = createApp();

describe('Admin Supabase S3 Presigned Upload', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.adminUser.findUnique.mockResolvedValue({
      id: 'adm-1',
      email: 'admin@puravi.in',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
  });

  it('rejects unsupported MIME types and oversized files', async () => {
    const token = signAdminAccessToken('adm-1', 'admin@puravi.in', 'SUPER_ADMIN');

    const badMime = await request(app)
      .post('/api/v1/admin/uploads/sign')
      .set('Authorization', `Bearer ${token}`)
      .send({ mimeType: 'image/svg+xml', fileSizeBytes: 1024, folder: 'products' });
    expect(badMime.status).toBe(400);

    const tooBig = await request(app)
      .post('/api/v1/admin/uploads/sign')
      .set('Authorization', `Bearer ${token}`)
      .send({ mimeType: 'image/png', fileSizeBytes: 10 * 1024 * 1024, folder: 'products' });
    expect(tooBig.status).toBe(400);
  });

  it('generates S3 presigned uploadUrl and publicUrl without legacy JWT keys', async () => {
    env.SUPABASE_URL = 'https://example.supabase.co';
    env.SUPABASE_STORAGE_BUCKET = 'product-images';
    env.SUPABASE_S3_REGION = 'ap-south-1';
    env.SUPABASE_S3_ENDPOINT = 'https://example.storage.supabase.co/storage/v1/s3';
    env.SUPABASE_S3_ACCESS_KEY_ID = 's3-access-key-test';
    env.SUPABASE_S3_SECRET_ACCESS_KEY = 's3-secret-key-test';

    const token = signAdminAccessToken('adm-1', 'admin@puravi.in', 'SUPER_ADMIN');
    const res = await request(app)
      .post('/api/v1/admin/uploads/sign')
      .set('Authorization', `Bearer ${token}`)
      .send({ mimeType: 'image/webp', fileSizeBytes: 204800, folder: 'products' });

    expect(res.status).toBe(200);
    expect(res.body.data.mode).toBe('supabase_s3');
    expect(res.body.data.uploadUrl).toContain(
      'https://example.storage.supabase.co/storage/v1/s3/product-images/products/',
    );
    expect(res.body.data.uploadUrl).toContain('X-Amz-Signature=');
    expect(res.body.data.publicUrl).toContain(
      'https://example.supabase.co/storage/v1/object/public/product-images/products/',
    );
    expect(res.body.data.publicUrl).toMatch(/\.webp$/);
  });
});
