import { Router } from 'express';
import { z } from 'zod';
import { inventoryAdjustSchema, paginationQuerySchema } from '@puravi/shared';
import { requireAdminAuth, requireRole } from '../../../middleware/auth.js';
import { validate } from '../../../middleware/validate.js';
import { adminInventoryService } from '../../../services/admin-inventory.service.js';

export const adminInventoryRouter = Router();

adminInventoryRouter.use(requireAdminAuth);

adminInventoryRouter.get(
  '/',
  validate({
    query: paginationQuerySchema.extend({
      lowStockOnly: z.coerce.boolean().optional(),
    }),
  }),
  async (req, res, next) => {
    try {
      const { page, limit, lowStockOnly } = req.query as unknown as {
        page: number;
        limit: number;
        lowStockOnly?: boolean;
      };
      const result = await adminInventoryService.listInventory(page, limit, Boolean(lowStockOnly));
      res.json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  },
);

adminInventoryRouter.post(
  '/adjust',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ body: inventoryAdjustSchema }),
  async (req, res, next) => {
    try {
      const data = await adminInventoryService.adjustStock(req.admin!.id, req.body, req);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminInventoryRouter.get(
  '/movements',
  validate({ query: paginationQuerySchema }),
  async (req, res, next) => {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await adminInventoryService.listMovements(page, limit);
      res.json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  },
);
