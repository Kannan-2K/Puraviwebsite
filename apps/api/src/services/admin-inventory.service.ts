import type { Request } from 'express';
import { prisma } from '../config/prisma.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { buildPaginationMeta } from '../utils/pagination.js';
import { auditLogService } from './audit-log.service.js';

export const adminInventoryService = {
  async listInventory(page: number, limit: number, lowStockOnly = false) {
    const skip = (page - 1) * limit;
    const all = await prisma.productVariant.findMany({
      orderBy: [{ stock: 'asc' }, { sku: 'asc' }],
      include: { product: { select: { id: true, name: true, slug: true, status: true } } },
    });

    const filtered = lowStockOnly ? all.filter((v) => v.stock <= v.lowStockThreshold) : all;
    const total = filtered.length;
    const items = filtered.slice(skip, skip + limit);
    return { items, meta: buildPaginationMeta(page, limit, total) };
  },

  async adjustStock(
    adminId: string,
    input: { variantId: string; delta: number; note: string },
    req?: Request,
  ) {
    const result = await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({ where: { id: input.variantId } });
      if (!variant) throw new NotFoundError('Variant not found');

      const nextStock = variant.stock + input.delta;
      if (nextStock < 0) {
        throw new BadRequestError('Stock cannot be reduced below zero', 'NEGATIVE_STOCK');
      }

      const updated = await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: nextStock },
      });

      await tx.inventoryMovement.create({
        data: {
          variantId: variant.id,
          delta: input.delta,
          reason: 'ADMIN_ADJUST',
          adminUserId: adminId,
          note: input.note,
        },
      });

      return { beforeStock: variant.stock, updated };
    });

    await auditLogService.record({
      adminUserId: adminId,
      action: 'INVENTORY_ADJUST',
      entityType: 'ProductVariant',
      entityId: input.variantId,
      beforeJson: { stock: result.beforeStock },
      afterJson: { stock: result.updated.stock, delta: input.delta, note: input.note },
      req,
    });

    return result.updated;
  },

  async listMovements(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.inventoryMovement.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          variant: { select: { sku: true, size: true, color: true } },
          adminUser: { select: { email: true, name: true } },
        },
      }),
      prisma.inventoryMovement.count(),
    ]);
    return { items, meta: buildPaginationMeta(page, limit, total) };
  },
};
