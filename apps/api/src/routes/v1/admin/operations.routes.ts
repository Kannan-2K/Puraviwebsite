import { Router } from 'express';
import { z } from 'zod';
import {
  adminUserCreateSchema,
  couponUpsertSchema,
  paginationQuerySchema,
  refundCreateSchema,
  storeSettingsUpdateSchema,
} from '@puravi/shared';
import { prisma } from '../../../config/prisma.js';
import { requireAdminAuth, requireRole } from '../../../middleware/auth.js';
import { validate } from '../../../middleware/validate.js';
import { auditLogService } from '../../../services/audit-log.service.js';
import { paymentProvider } from '../../../services/payment/razorpay-provider.js';
import { hashPassword } from '../../../utils/crypto.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../../utils/errors.js';
import { buildPaginationMeta } from '../../../utils/pagination.js';

export const adminOperationsRouter = Router();

adminOperationsRouter.use(requireAdminAuth);

// Dashboard Metrics
adminOperationsRouter.get('/dashboard/metrics', async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOf7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOf30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const paidWhere = { paymentStatus: 'PAID' as const };

    const [todayAgg, weekAgg, monthAgg, totalOrders, topProducts, lowStockVariants, recentPaid] =
      await Promise.all([
        prisma.order.aggregate({
          where: { ...paidWhere, createdAt: { gte: startOfToday } },
          _sum: { totalPaise: true },
          _count: true,
        }),
        prisma.order.aggregate({
          where: { ...paidWhere, createdAt: { gte: startOf7Days } },
          _sum: { totalPaise: true },
          _count: true,
        }),
        prisma.order.aggregate({
          where: { ...paidWhere, createdAt: { gte: startOf30Days } },
          _sum: { totalPaise: true },
          _count: true,
        }),
        prisma.order.count(),
        prisma.product.findMany({
          where: { status: 'PUBLISHED' },
          orderBy: { salesCount: 'desc' },
          take: 5,
          select: { id: true, name: true, salesCount: true, basePricePaise: true },
        }),
        prisma.productVariant.findMany({
          where: { stock: { lte: 5 }, isActive: true },
          take: 10,
          include: { product: { select: { name: true } } },
        }),
        prisma.order.findMany({
          where: { ...paidWhere, createdAt: { gte: startOf7Days } },
          select: { createdAt: true, totalPaise: true },
        }),
      ]);

    const monthRevenue = monthAgg._sum.totalPaise ?? 0;
    const monthCount = monthAgg._count;
    const aovPaise = monthCount > 0 ? Math.round(monthRevenue / monthCount) : 0;

    const chartMap = new Map<string, number>();
    for (const ord of recentPaid) {
      const day = ord.createdAt.toISOString().slice(0, 10);
      chartMap.set(day, (chartMap.get(day) ?? 0) + ord.totalPaise);
    }
    const revenueChart = Array.from(chartMap.entries()).map(([date, revenuePaise]) => ({
      date,
      revenueInr: Math.round(revenuePaise / 100),
    }));

    res.json({
      success: true,
      data: {
        todayRevenuePaise: todayAgg._sum.totalPaise ?? 0,
        weekRevenuePaise: weekAgg._sum.totalPaise ?? 0,
        monthRevenuePaise: monthRevenue,
        totalOrders,
        aovPaise,
        topProducts,
        lowStockVariants,
        revenueChart,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Payments & Refunds
adminOperationsRouter.get(
  '/payments',
  validate({
    query: paginationQuerySchema.extend({ q: z.string().trim().max(100).optional() }),
  }),
  async (req, res, next) => {
    try {
      const { page, limit, q } = req.query as unknown as {
        page: number;
        limit: number;
        q?: string;
      };
      const where = q
        ? {
            OR: [
              { gatewayPaymentId: { contains: q, mode: 'insensitive' as const } },
              { gatewayOrderId: { contains: q, mode: 'insensitive' as const } },
              { order: { orderNumber: { contains: q, mode: 'insensitive' as const } } },
            ],
          }
        : {};
      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        prisma.payment.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            order: { select: { orderNumber: true, status: true, paymentStatus: true } },
            refunds: true,
          },
        }),
        prisma.payment.count({ where }),
      ]);
      res.json({ success: true, data: items, meta: buildPaginationMeta(page, limit, total) });
    } catch (err) {
      next(err);
    }
  },
);

adminOperationsRouter.get('/payments/reconcile', async (_req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      include: { order: { select: { orderNumber: true, totalPaise: true, paymentStatus: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const mismatches = payments.filter(
      (p) =>
        p.amountPaise !== p.order.totalPaise ||
        (p.status === 'CAPTURED' && p.order.paymentStatus !== 'PAID'),
    );
    res.json({
      success: true,
      data: { checkedCount: payments.length, mismatchCount: mismatches.length, mismatches },
    });
  } catch (err) {
    next(err);
  }
});

adminOperationsRouter.post(
  '/payments/:id/refund',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ params: z.object({ id: z.string().uuid() }), body: refundCreateSchema }),
  async (req, res, next) => {
    try {
      const payment = await prisma.payment.findUnique({
        where: { id: req.params.id as string },
        include: { refunds: true },
      });
      if (!payment) throw new NotFoundError('Payment not found');
      if (payment.status !== 'CAPTURED' || !payment.gatewayPaymentId) {
        throw new BadRequestError('Only captured gateway payments can be refunded');
      }

      const alreadyRefunded = payment.refunds.reduce((sum, r) => sum + r.amountPaise, 0);
      const refundAmount = req.body.amountPaise ?? payment.amountPaise - alreadyRefunded;
      if (refundAmount <= 0 || alreadyRefunded + refundAmount > payment.amountPaise) {
        throw new BadRequestError('Invalid refund amount');
      }

      const gwRefund = await paymentProvider.refundPayment({
        gatewayPaymentId: payment.gatewayPaymentId,
        amountPaise: refundAmount,
        reason: req.body.reason,
      });

      const isFull = alreadyRefunded + refundAmount === payment.amountPaise;

      const refund = await prisma.$transaction(async (tx) => {
        const created = await tx.refund.create({
          data: {
            paymentId: payment.id,
            orderId: payment.orderId,
            gatewayRefundId: gwRefund.gatewayRefundId,
            amountPaise: refundAmount,
            reason: req.body.reason,
            status: gwRefund.status,
            initiatedByAdminId: req.admin!.id,
          },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: isFull ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
            ...(isFull ? { status: 'REFUNDED' } : {}),
          },
        });
        return created;
      });

      await auditLogService.record({
        adminUserId: req.admin!.id,
        action: 'PAYMENT_REFUND',
        entityType: 'Payment',
        entityId: payment.id,
        afterJson: { refundAmount, reason: req.body.reason },
        req,
      });

      res.status(201).json({ success: true, data: refund });
    } catch (err) {
      next(err);
    }
  },
);

// Customers
adminOperationsRouter.get(
  '/customers',
  validate({ query: paginationQuerySchema }),
  async (req, res, next) => {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        prisma.user.findMany({
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            isBlocked: true,
            createdAt: true,
            _count: { select: { orders: true } },
          },
        }),
        prisma.user.count({ where: { deletedAt: null } }),
      ]);
      res.json({ success: true, data: items, meta: buildPaginationMeta(page, limit, total) });
    } catch (err) {
      next(err);
    }
  },
);

adminOperationsRouter.patch(
  '/customers/:id/block',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({
    params: z.object({ id: z.string().uuid() }),
    body: z.object({ isBlocked: z.boolean() }),
  }),
  async (req, res, next) => {
    try {
      const updated = await prisma.user.update({
        where: { id: req.params.id as string },
        data: { isBlocked: req.body.isBlocked },
        select: { id: true, email: true, isBlocked: true },
      });
      await auditLogService.record({
        adminUserId: req.admin!.id,
        action: req.body.isBlocked ? 'CUSTOMER_BLOCK' : 'CUSTOMER_UNBLOCK',
        entityType: 'User',
        entityId: updated.id,
        afterJson: { isBlocked: updated.isBlocked },
        req,
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  },
);

// Coupons
adminOperationsRouter.get('/coupons', async (_req, res, next) => {
  try {
    const data = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminOperationsRouter.post(
  '/coupons',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ body: couponUpsertSchema }),
  async (req, res, next) => {
    try {
      const coupon = await prisma.coupon.create({
        data: {
          ...req.body,
          startsAt: req.body.startsAt ? new Date(req.body.startsAt) : null,
          expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
        },
      });
      await auditLogService.record({
        adminUserId: req.admin!.id,
        action: 'COUPON_CREATE',
        entityType: 'Coupon',
        entityId: coupon.id,
        afterJson: { code: coupon.code, type: coupon.type, value: coupon.value },
        req,
      });
      res.status(201).json({ success: true, data: coupon });
    } catch (err) {
      next(err);
    }
  },
);

adminOperationsRouter.delete(
  '/coupons/:id',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ params: z.object({ id: z.string().uuid() }) }),
  async (req, res, next) => {
    try {
      await prisma.coupon.delete({ where: { id: req.params.id as string } });
      await auditLogService.record({
        adminUserId: req.admin!.id,
        action: 'COUPON_DELETE',
        entityType: 'Coupon',
        entityId: req.params.id as string,
        req,
      });
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  },
);

// Settings, Admin Users & Audit Logs
adminOperationsRouter.get('/settings', async (_req, res, next) => {
  try {
    const data = await prisma.storeSettings.findUnique({ where: { id: 'singleton' } });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminOperationsRouter.patch(
  '/settings',
  requireRole('SUPER_ADMIN'),
  validate({ body: storeSettingsUpdateSchema }),
  async (req, res, next) => {
    try {
      const updated = await prisma.storeSettings.upsert({
        where: { id: 'singleton' },
        update: req.body,
        create: { id: 'singleton', ...req.body },
      });
      await auditLogService.record({
        adminUserId: req.admin!.id,
        action: 'SETTINGS_UPDATE',
        entityType: 'StoreSettings',
        entityId: 'singleton',
        afterJson: req.body,
        req,
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  },
);

adminOperationsRouter.get('/admin-users', requireRole('SUPER_ADMIN'), async (_req, res, next) => {
  try {
    const data = await prisma.adminUser.findMany({
      select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminOperationsRouter.post(
  '/admin-users',
  requireRole('SUPER_ADMIN'),
  validate({ body: adminUserCreateSchema }),
  async (req, res, next) => {
    try {
      const existing = await prisma.adminUser.findUnique({ where: { email: req.body.email } });
      if (existing) throw new ConflictError('Admin email already exists');

      const passwordHash = await hashPassword(req.body.password);
      const created = await prisma.adminUser.create({
        data: {
          name: req.body.name,
          email: req.body.email,
          passwordHash,
          role: req.body.role,
        },
        select: { id: true, name: true, email: true, role: true, isActive: true },
      });
      await auditLogService.record({
        adminUserId: req.admin!.id,
        action: 'ADMIN_USER_CREATE',
        entityType: 'AdminUser',
        entityId: created.id,
        afterJson: { email: created.email, role: created.role },
        req,
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  },
);

adminOperationsRouter.get(
  '/audit-logs',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ query: paginationQuerySchema }),
  async (req, res, next) => {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        prisma.auditLog.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: { adminUser: { select: { email: true, role: true } } },
        }),
        prisma.auditLog.count(),
      ]);
      res.json({ success: true, data: items, meta: buildPaginationMeta(page, limit, total) });
    } catch (err) {
      next(err);
    }
  },
);
