import crypto from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = vi.hoisted(() => {
  const tx = {
    storeSettings: { findUnique: vi.fn() },
    address: { findUnique: vi.fn() },
    productVariant: { updateMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    coupon: { findUnique: vi.fn(), update: vi.fn() },
    order: { create: vi.fn(), update: vi.fn() },
    inventoryMovement: { create: vi.fn() },
    user: { findUnique: vi.fn() },
    payment: { updateMany: vi.fn(), update: vi.fn() },
  };
  return {
    ...tx,
    user: {
      findUnique: vi.fn(),
    },
    address: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    payment: {
      create: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    webhookEvent: {
      create: vi.fn(),
    },
    $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    _tx: tx,
  };
});

vi.mock('../src/config/prisma.js', () => ({ prisma: mockPrisma }));

import { createApp } from '../src/app.js';
import { signCustomerAccessToken } from '../src/utils/jwt.js';

const app = createApp();

describe('Checkout, Payment & IDOR Security', () => {
  const customerAToken = signCustomerAccessToken('cust-a', 'a@puravi.in');

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'cust-a',
      email: 'a@puravi.in',
      isBlocked: false,
      deletedAt: null,
    });
  });

  it('ignores client-supplied price/total tampering and computes totals from DB', async () => {
    const variantId = '11111111-1111-4111-8111-111111111111';
    mockPrisma._tx.storeSettings.findUnique.mockResolvedValue({
      flatShippingPaise: 9900,
      freeShippingThresholdPaise: 199900,
      gstPercent: 12,
    });
    mockPrisma._tx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma._tx.productVariant.findUnique.mockResolvedValue({
      id: variantId,
      sku: 'MT-01-BLK-M',
      size: 'M',
      color: 'Pitch Black',
      pricePaise: 149900,
      product: { name: 'ACID TEE', images: [{ url: 'https://img.test/1.png' }] },
    });
    mockPrisma._tx.order.create.mockImplementation(async ({ data }: { data: { totalPaise: number; orderNumber: string } }) => ({
      id: 'ord-1',
      orderNumber: data.orderNumber,
      totalPaise: data.totalPaise,
    }));
    mockPrisma._tx.user.findUnique.mockResolvedValue({ email: 'a@puravi.in', name: 'Cust A' });
    mockPrisma.payment.create.mockResolvedValue({ id: 'pay-1' });

    const res = await request(app)
      .post('/api/v1/store/checkout/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        items: [{ variantId, quantity: 1 }],
        paymentMethod: 'RAZORPAY',
        // Attacker attempts to inject tampered price/total fields
        totalPaise: 100,
        subtotalPaise: 100,
        shippingAddress: {
          fullName: 'Cust A',
          phone: '9876543210',
          line1: '123 Street',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400001',
          country: 'India',
        },
      });

    expect(res.status).toBe(201);
    // 149900 + 9900 shipping + 12% GST (17988) = 177788 paise
    expect(res.body.data.amountPaise).toBe(177788);
  });

  it('prevents IDOR: customer A cannot view customer B order or delete customer B address', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-b',
      orderNumber: 'MT-2026-B',
      userId: 'cust-b',
      items: [],
      payments: [],
    });

    const orderRes = await request(app)
      .get('/api/v1/store/account/orders/MT-2026-B')
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(orderRes.status).toBe(403);

    const addressId = '22222222-2222-4222-8222-222222222222';
    mockPrisma.address.findUnique.mockResolvedValue({
      id: addressId,
      userId: 'cust-b',
    });

    const addrRes = await request(app)
      .delete(`/api/v1/store/account/addresses/${addressId}`)
      .set('Authorization', `Bearer ${customerAToken}`);
    expect(addrRes.status).toBe(403);
    expect(mockPrisma.address.delete).not.toHaveBeenCalled();
  });

  it('rejects invalid Razorpay payment verification signatures', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-1',
      orderNumber: 'MT-2026-1',
      userId: 'cust-a',
      totalPaise: 177788,
      payments: [],
      user: { email: 'a@puravi.in', name: 'Cust A' },
    });

    const res = await request(app)
      .post('/api/v1/store/checkout/verify')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        orderNumber: 'MT-2026-1',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_123',
        razorpaySignature: '0'.repeat(64),
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_PAYMENT_SIGNATURE');
  });

  it('rejects invalid webhook signatures and handles replayed webhooks idempotently', async () => {
    const rawBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1' } } },
    });

    const badRes = await request(app)
      .post('/api/v1/store/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', '0'.repeat(64))
      .send(rawBody);
    expect(badRes.status).toBe(401);

    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(rawBody)
      .digest('hex');

    // First delivery succeeds
    mockPrisma.webhookEvent.create.mockResolvedValueOnce({ id: 'ev-1' });
    mockPrisma.payment.findUnique.mockResolvedValueOnce(null);

    const firstRes = await request(app)
      .post('/api/v1/store/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .set('x-razorpay-event-id', 'evt_123')
      .send(rawBody);
    expect(firstRes.status).toBe(200);
    expect(firstRes.body.data.duplicate).toBe(false);

    // Replayed delivery hits unique constraint -> idempotent no-op
    mockPrisma.webhookEvent.create.mockRejectedValueOnce(new Error('Unique constraint'));

    const replayRes = await request(app)
      .post('/api/v1/store/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .set('x-razorpay-event-id', 'evt_123')
      .send(rawBody);
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.data.duplicate).toBe(true);
  });

  it('rejects COD payment method now that Cash on Delivery is removed', async () => {
    const res = await request(app)
      .post('/api/v1/store/checkout/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        items: [{ variantId: '11111111-1111-4111-8111-111111111111', quantity: 1 }],
        paymentMethod: 'COD',
        shippingAddress: {
          fullName: 'Cust A',
          phone: '9876543210',
          line1: '123 Street',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400001',
          country: 'India',
        },
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
