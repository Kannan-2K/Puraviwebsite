import { Prisma } from '@prisma/client';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { prisma } from '../config/prisma.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors.js';
import { sendOrderConfirmationEmail } from './email.service.js';
import { paymentProvider } from './payment/razorpay-provider.js';

const RESERVATION_TTL_MS = 15 * 60 * 1000;

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MT-${datePart}-${randPart}`;
}

export interface CreateOrderInput {
  items: Array<{ variantId: string; quantity: number }>;
  shippingAddressId?: string;
  shippingAddress?: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pinCode: string;
    country: string;
  };
  billingAddress?: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pinCode: string;
    country: string;
  };
  couponCode?: string;
  paymentMethod: 'RAZORPAY';
  notes?: string;
}

export const checkoutService = {
  async createOrder(userId: string, input: CreateOrderInput) {
    const orderNumber = generateOrderNumber();

    const txResult = await prisma.$transaction(async (tx) => {
      const settings = await tx.storeSettings.findUnique({ where: { id: 'singleton' } });
      const flatShippingPaise = settings?.flatShippingPaise ?? 9900;
      const freeShippingThresholdPaise = settings?.freeShippingThresholdPaise ?? 199900;
      const gstPercent = settings?.gstPercent ?? 12;

      let shippingSnapshot: Prisma.InputJsonValue;
      if (input.shippingAddressId) {
        const addr = await tx.address.findUnique({ where: { id: input.shippingAddressId } });
        if (!addr) throw new NotFoundError('Shipping address not found');
        if (addr.userId !== userId) throw new ForbiddenError('Address access denied');
        shippingSnapshot = {
          fullName: addr.fullName,
          phone: addr.phone,
          line1: addr.line1,
          line2: addr.line2,
          city: addr.city,
          state: addr.state,
          pinCode: addr.pinCode,
          country: addr.country,
        };
      } else if (input.shippingAddress) {
        shippingSnapshot = input.shippingAddress;
      } else {
        throw new BadRequestError('Shipping address is required');
      }

      let subtotalPaise = 0;
      const orderItemsData: Array<{
        variantId: string;
        productNameSnapshot: string;
        skuSnapshot: string;
        sizeSnapshot: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
        colorSnapshot: string;
        imageUrlSnapshot: string | null;
        unitPricePaise: number;
        quantity: number;
        totalPaise: number;
      }> = [];

      for (const item of input.items) {
        // Atomic conditional stock decrement prevents overselling under concurrency
        const updated = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            isActive: true,
            stock: { gte: item.quantity },
            product: { status: 'PUBLISHED' },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          throw new ConflictError(
            'One or more items are out of stock or unavailable',
            'INSUFFICIENT_STOCK',
          );
        }

        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          include: {
            product: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } },
          },
        });
        if (!variant) throw new NotFoundError('Variant not found');

        const lineTotalPaise = variant.pricePaise * item.quantity;
        subtotalPaise += lineTotalPaise;

        orderItemsData.push({
          variantId: variant.id,
          productNameSnapshot: variant.product.name,
          skuSnapshot: variant.sku,
          sizeSnapshot: variant.size,
          colorSnapshot: variant.color,
          imageUrlSnapshot: variant.product.images[0]?.url ?? null,
          unitPricePaise: variant.pricePaise,
          quantity: item.quantity,
          totalPaise: lineTotalPaise,
        });
      }

      let discountPaise = 0;
      let appliedCouponCode: string | null = null;
      if (input.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: input.couponCode.toUpperCase() },
        });
        const now = new Date();
        if (
          !coupon ||
          !coupon.isActive ||
          (coupon.startsAt && coupon.startsAt > now) ||
          (coupon.expiresAt && coupon.expiresAt < now) ||
          (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) ||
          subtotalPaise < coupon.minCartPaise
        ) {
          throw new BadRequestError('Coupon is invalid or does not meet requirements', 'INVALID_COUPON');
        }

        appliedCouponCode = coupon.code;
        if (coupon.type === 'PERCENT') {
          discountPaise = Math.floor((subtotalPaise * coupon.value) / 100);
          if (coupon.maxDiscountPaise !== null) {
            discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
          }
        } else {
          discountPaise = Math.min(coupon.value, subtotalPaise);
        }

        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const afterDiscount = Math.max(0, subtotalPaise - discountPaise);
      const shippingPaise = afterDiscount >= freeShippingThresholdPaise ? 0 : flatShippingPaise;
      const taxPaise = Math.round((afterDiscount * gstPercent) / 100);
      const totalPaise = afterDiscount + shippingPaise + taxPaise;

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: 'PENDING',
          paymentMethod: input.paymentMethod,
          paymentStatus: 'PENDING',
          subtotalPaise,
          discountPaise,
          shippingPaise,
          taxPaise,
          totalPaise,
          couponCode: appliedCouponCode,
          shippingAddressSnapshot: shippingSnapshot,
          billingAddressSnapshot: input.billingAddress ?? Prisma.JsonNull,
          notes: input.notes,
          reservedUntil: new Date(Date.now() + RESERVATION_TTL_MS),
          items: {
            create: orderItemsData,
          },
        },
      });

      for (const item of orderItemsData) {
        await tx.inventoryMovement.create({
          data: {
            variantId: item.variantId,
            delta: -item.quantity,
            reason: 'ORDER_RESERVED',
            referenceId: order.id,
            note: `Order ${orderNumber}`,
          },
        });
      }

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      });

      return { order, user };
    });

    const gatewayOrder = await paymentProvider.createOrder({
      amountPaise: txResult.order.totalPaise,
      currency: 'INR',
      receipt: txResult.order.orderNumber,
    });

    await prisma.payment.create({
      data: {
        orderId: txResult.order.id,
        provider: 'RAZORPAY',
        gatewayOrderId: gatewayOrder.gatewayOrderId,
        amountPaise: txResult.order.totalPaise,
        currency: 'INR',
        status: 'CREATED',
      },
    });

    return {
      orderNumber: txResult.order.orderNumber,
      paymentMethod: 'RAZORPAY' as const,
      gatewayOrderId: gatewayOrder.gatewayOrderId,
      amountPaise: txResult.order.totalPaise,
      currency: 'INR',
      keyId: env.RAZORPAY_KEY_ID,
    };
  },

  async verifyPayment(
    userId: string,
    input: {
      orderNumber: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    },
  ) {
    const order = await prisma.order.findUnique({
      where: { orderNumber: input.orderNumber },
      include: { payments: true, user: { select: { email: true, name: true } } },
    });
    if (!order) throw new NotFoundError('Order not found');
    if (order.userId !== userId) throw new ForbiddenError('Order access denied');

    const valid = paymentProvider.verifyPaymentSignature({
      gatewayOrderId: input.razorpayOrderId,
      gatewayPaymentId: input.razorpayPaymentId,
      gatewaySignature: input.razorpaySignature,
    });
    if (!valid) {
      throw new BadRequestError('Invalid payment signature', 'INVALID_PAYMENT_SIGNATURE');
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { orderId: order.id, gatewayOrderId: input.razorpayOrderId },
        data: {
          gatewayPaymentId: input.razorpayPaymentId,
          gatewaySignature: input.razorpaySignature,
          status: 'CAPTURED',
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          paymentStatus: 'PAID',
          reservedUntil: null,
        },
      });
    });

    await sendOrderConfirmationEmail({
      email: order.user.email,
      orderNumber: order.orderNumber,
      totalPaise: order.totalPaise,
      customerName: order.user.name,
    });

    return { orderNumber: order.orderNumber, status: 'PAID' };
  },

  async handleRazorpayWebhook(rawBody: Buffer, signature: string | undefined, eventId: string | undefined) {
    if (!signature || !paymentProvider.verifyWebhookSignature(rawBody, signature)) {
      throw new UnauthorizedError('Invalid webhook signature', 'INVALID_WEBHOOK_SIGNATURE');
    }

    const payload = JSON.parse(rawBody.toString('utf8')) as {
      event: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
          };
        };
      };
    };

    const resolvedEventId =
      eventId ??
      `${payload.event}:${payload.payload?.payment?.entity?.id ?? crypto.randomUUID()}`;

    // Idempotency guard via unique webhook_events.event_id
    try {
      await prisma.webhookEvent.create({
        data: {
          provider: 'RAZORPAY',
          eventId: resolvedEventId,
          eventType: payload.event,
        },
      });
    } catch {
      return { processed: false, duplicate: true };
    }

    const gatewayOrderId = payload.payload?.payment?.entity?.order_id;
    const gatewayPaymentId = payload.payload?.payment?.entity?.id;
    if (!gatewayOrderId) return { processed: true, duplicate: false };

    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId },
      include: { order: { include: { items: true, user: { select: { email: true, name: true } } } } },
    });
    if (!payment) return { processed: true, duplicate: false };

    if (payload.event === 'payment.captured' && payment.order.status === 'PENDING') {
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: 'CAPTURED', gatewayPaymentId },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: 'PAID', paymentStatus: 'PAID', reservedUntil: null },
        });
      });

      await sendOrderConfirmationEmail({
        email: payment.order.user.email,
        orderNumber: payment.order.orderNumber,
        totalPaise: payment.order.totalPaise,
        customerName: payment.order.user.name,
      });
    } else if (payload.event === 'payment.failed' && payment.order.status === 'PENDING') {
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED', gatewayPaymentId },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: 'CANCELLED', paymentStatus: 'FAILED', reservedUntil: null },
        });
        for (const item of payment.order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              delta: item.quantity,
              reason: 'ORDER_RELEASED',
              referenceId: payment.orderId,
              note: 'Payment failed webhook release',
            },
          });
        }
      });
    }

    return { processed: true, duplicate: false };
  },

  async releaseExpiredReservations() {
    const expiredOrders = await prisma.order.findMany({
      where: {
        status: 'PENDING',
        paymentMethod: 'RAZORPAY',
        reservedUntil: { lt: new Date() },
      },
      include: { items: true },
      take: 25,
    });

    for (const order of expiredOrders) {
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'CANCELLED', paymentStatus: 'FAILED', reservedUntil: null },
        });
        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              delta: item.quantity,
              reason: 'ORDER_RELEASED',
              referenceId: order.id,
              note: `Expired reservation for ${order.orderNumber}`,
            },
          });
        }
      });
      logger.info({ orderNumber: order.orderNumber }, 'Released expired order reservation');
    }

    return expiredOrders.length;
  },
};
