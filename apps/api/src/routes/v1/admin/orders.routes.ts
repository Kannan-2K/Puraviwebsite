import { Router } from 'express';
import { z } from 'zod';
import {
  adminOrderListQuerySchema,
  updateOrderNotesSchema,
  updateOrderStatusSchema,
  updateOrderTrackingSchema,
} from '@puravi/shared';
import { requireAdminAuth, requireRole } from '../../../middleware/auth.js';
import { validate } from '../../../middleware/validate.js';
import { adminOrdersService } from '../../../services/admin-orders.service.js';

export const adminOrdersRouter = Router();

adminOrdersRouter.use(requireAdminAuth);

adminOrdersRouter.get(
  '/',
  validate({ query: adminOrderListQuerySchema }),
  async (req, res, next) => {
    try {
      const result = await adminOrdersService.listOrders(
        req.query as unknown as Parameters<typeof adminOrdersService.listOrders>[0],
      );
      res.json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  },
);

adminOrdersRouter.get('/export-csv', async (_req, res, next) => {
  try {
    const csv = await adminOrdersService.exportOrdersCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="puravi-orders.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.get(
  '/:id',
  validate({ params: z.object({ id: z.string().uuid() }) }),
  async (req, res, next) => {
    try {
      const data = await adminOrdersService.getOrder(req.params.id as string);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminOrdersRouter.patch(
  '/:id/status',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ params: z.object({ id: z.string().uuid() }), body: updateOrderStatusSchema }),
  async (req, res, next) => {
    try {
      const data = await adminOrdersService.updateStatus(
        req.admin!.id,
        req.params.id as string,
        req.body.status,
        req,
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminOrdersRouter.patch(
  '/:id/tracking',
  requireRole('SUPER_ADMIN', 'MANAGER', 'SUPPORT'),
  validate({ params: z.object({ id: z.string().uuid() }), body: updateOrderTrackingSchema }),
  async (req, res, next) => {
    try {
      const data = await adminOrdersService.updateTracking(
        req.admin!.id,
        req.params.id as string,
        req.body,
        req,
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminOrdersRouter.patch(
  '/:id/notes',
  validate({ params: z.object({ id: z.string().uuid() }), body: updateOrderNotesSchema }),
  async (req, res, next) => {
    try {
      const data = await adminOrdersService.updateNotes(
        req.admin!.id,
        req.params.id as string,
        req.body.internalNotes,
        req,
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminOrdersRouter.get(
  '/:id/invoice',
  validate({ params: z.object({ id: z.string().uuid() }) }),
  async (req, res, next) => {
    try {
      const { orderNumber, buffer } = await adminOrdersService.generateInvoicePdf(
        req.params.id as string,
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="invoice-${orderNumber}.pdf"`);
      res.send(buffer);
    } catch (err) {
      next(err);
    }
  },
);
