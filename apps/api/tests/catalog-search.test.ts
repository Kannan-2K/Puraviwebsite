import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = vi.hoisted(() => ({
  product: {
    findMany: vi.fn(),
    count: vi.fn(),
    findFirst: vi.fn(),
  },
  productVariant: {
    findMany: vi.fn(),
  },
  coupon: {
    findUnique: vi.fn(),
  },
  storeSettings: {
    findUnique: vi.fn(),
  },
  $queryRaw: vi.fn(),
}));

vi.mock('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

import { createApp } from '../src/app.js';

const app = createApp();

describe('Catalog, Search & Cart Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('handles SQL injection attempts in search safely via parameterized queries', async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([{ count: 0n }]);

    const res = await request(app)
      .get('/api/v1/store/search')
      .query({ q: "'; DROP TABLE products; --" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it('validates guest cart against live DB prices and stock', async () => {
    const variantId = '11111111-1111-4111-8111-111111111111';
    mockPrisma.productVariant.findMany.mockResolvedValue([
      {
        id: variantId,
        productId: 'prod-1',
        sku: 'MT-01-BLK-M',
        size: 'M',
        color: 'Pitch Black',
        pricePaise: 149900,
        stock: 3,
        isActive: true,
        product: {
          name: 'ACID PROTOCOL TEE',
          slug: 'acid-protocol-tee',
          status: 'PUBLISHED',
          images: [{ url: 'https://example.com/tee.png' }],
        },
      },
    ]);
    mockPrisma.storeSettings.findUnique.mockResolvedValue({
      storeName: 'PURAVI',
      supportEmail: 'support@puravi.in',
      flatShippingPaise: 9900,
      freeShippingThresholdPaise: 199900,
      gstPercent: 12,
    });

    const res = await request(app)
      .post('/api/v1/store/cart/validate')
      .send({
        items: [{ variantId, quantity: 5 }],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.lines[0].acceptedQty).toBe(3);
    expect(res.body.data.subtotalPaise).toBe(149900 * 3);
    expect(res.body.data.shippingPaise).toBe(0); // > 199900 threshold
  });
});
