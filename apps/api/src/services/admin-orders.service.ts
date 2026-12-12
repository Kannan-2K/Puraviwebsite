import { ALLOWED_ORDER_TRANSITIONS, BRAND_CONFIG, type OrderStatus } from '@puravi/shared';
import type { Prisma } from '@prisma/client';
import type { Request } from 'express';
import PDFDocument from 'pdfkit';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { buildPaginationMeta } from '../utils/pagination.js';
import { auditLogService } from './audit-log.service.js';

export const adminOrdersService = {
  async listOrders(filters: {
    page: number;
    limit: number;
    status?: OrderStatus;
    paymentStatus?: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
    q?: string;
  }) {
    const where: Prisma.OrderWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.paymentStatus ? { paymentStatus: filters.paymentStatus } : {}),
      ...(filters.q
        ? {
            OR: [
              { orderNumber: { contains: filters.q, mode: 'insensitive' } },
              { user: { email: { contains: filters.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const skip = (filters.page - 1) * filters.limit;
    const [items, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: filters.limit,
        include: {
          user: { select: { id: true, email: true, name: true } },
          items: true,
          payments: true,
        },
      }),
      prisma.order.count({ where }),
    ]);

    return { items, meta: buildPaginationMeta(filters.page, filters.limit, total) };
  },

  async getOrder(id: string) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, name: true, phone: true } },
        items: true,
        payments: true,
        refunds: true,
      },
    });
    if (!order) throw new NotFoundError('Order not found');
    return order;
  },

  async updateStatus(adminId: string, id: string, nextStatus: OrderStatus, req?: Request) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundError('Order not found');

    const allowed = ALLOWED_ORDER_TRANSITIONS[order.status];
    if (!allowed.includes(nextStatus)) {
      throw new BadRequestError(
        `Cannot transition order from ${order.status} to ${nextStatus}`,
        'INVALID_STATUS_TRANSITION',
      );
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status: nextStatus },
    });

    await auditLogService.record({
      adminUserId: adminId,
      action: 'ORDER_STATUS_UPDATE',
      entityType: 'Order',
      entityId: id,
      beforeJson: { status: order.status },
      afterJson: { status: nextStatus },
      req,
    });

    return updated;
  },

  async updateTracking(
    adminId: string,
    id: string,
    input: { trackingNumber: string; courierName: string },
    req?: Request,
  ) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundError('Order not found');

    const updated = await prisma.order.update({
      where: { id },
      data: { trackingNumber: input.trackingNumber, courierName: input.courierName },
    });

    await auditLogService.record({
      adminUserId: adminId,
      action: 'ORDER_TRACKING_UPDATE',
      entityType: 'Order',
      entityId: id,
      afterJson: input,
      req,
    });

    return updated;
  },

  async updateNotes(adminId: string, id: string, internalNotes: string, req?: Request) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundError('Order not found');

    const updated = await prisma.order.update({
      where: { id },
      data: { internalNotes },
    });

    await auditLogService.record({
      adminUserId: adminId,
      action: 'ORDER_NOTES_UPDATE',
      entityType: 'Order',
      entityId: id,
      afterJson: { internalNotes },
      req,
    });

    return updated;
  },

  async generateInvoicePdf(id: string): Promise<{ orderNumber: string; buffer: Buffer }> {
    const order = await this.getOrder(id);
    const doc = new PDFDocument({ margin: 40 });
    const chunks: Buffer[] = [];

    doc.on('data', (c: Buffer) => chunks.push(c));

    const pdfPromise = new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });

    doc.fontSize(20).text(`${BRAND_CONFIG.name} — TAX INVOICE / PACKING SLIP`);
    doc.moveDown(0.5);
    doc.fontSize(10).text(`Order Number: ${order.orderNumber}`);
    doc.text(`Date: ${order.createdAt.toISOString().slice(0, 10)}`);
    doc.text(`Status: ${order.status} | Payment: ${order.paymentMethod} (${order.paymentStatus})`);
    doc.text(`Customer: ${order.user.name} (${order.user.email})`);
    doc.moveDown();

    doc.fontSize(12).text('Items:');
    doc.moveDown(0.3);
    for (const item of order.items) {
      doc
        .fontSize(10)
        .text(
          `${item.productNameSnapshot} (${item.sizeSnapshot} / ${item.colorSnapshot}) x${item.quantity} — INR ${(item.totalPaise / 100).toFixed(2)}`,
        );
    }

    doc.moveDown();
    doc.fontSize(10).text(`Subtotal: INR ${(order.subtotalPaise / 100).toFixed(2)}`);
    doc.text(`Discount: -INR ${(order.discountPaise / 100).toFixed(2)}`);
    doc.text(`Shipping: INR ${(order.shippingPaise / 100).toFixed(2)}`);
    doc.text(`GST: INR ${(order.taxPaise / 100).toFixed(2)}`);
    doc.fontSize(12).text(`Total: INR ${(order.totalPaise / 100).toFixed(2)}`);
    doc.end();

    const buffer = await pdfPromise;
    return { orderNumber: order.orderNumber, buffer };
  },

  async exportOrdersCsv() {
    const orders = await prisma.order.findMany({
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const header = 'order_number,customer_email,status,payment_method,payment_status,total_paise,created_at';
    const rows = orders.map(
      (o) =>
        `"${o.orderNumber}","${o.user.email}","${o.status}","${o.paymentMethod}","${o.paymentStatus}",${o.totalPaise},"${o.createdAt.toISOString()}"`,
    );
    return [header, ...rows].join('\n');
  },
};
