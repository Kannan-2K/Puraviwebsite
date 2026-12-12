import { Router } from 'express';
import { z } from 'zod';
import {
  adminProductCreateSchema,
  adminProductUpdateSchema,
  categoryUpsertSchema,
  paginationQuerySchema,
  PRODUCT_STATUSES,
  uploadSignSchema,
} from '@puravi/shared';
import { requireAdminAuth, requireRole } from '../../../middleware/auth.js';
import { validate } from '../../../middleware/validate.js';
import { adminCatalogService } from '../../../services/admin-catalog.service.js';

export const adminProductsRouter = Router();

adminProductsRouter.use(requireAdminAuth);

adminProductsRouter.get(
  '/products',
  validate({
    query: paginationQuerySchema.extend({
      status: z.enum(PRODUCT_STATUSES).optional(),
    }),
  }),
  async (req, res, next) => {
    try {
      const { page, limit, status } = req.query as unknown as {
        page: number;
        limit: number;
        status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
      };
      const result = await adminCatalogService.listProducts(page, limit, status);
      res.json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  },
);

adminProductsRouter.get(
  '/products/export-csv',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  async (_req, res, next) => {
    try {
      const csv = await adminCatalogService.exportProductsCsv();
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="puravi-products.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  },
);

adminProductsRouter.post(
  '/products',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ body: adminProductCreateSchema }),
  async (req, res, next) => {
    try {
      const data = await adminCatalogService.createProduct(req.admin!.id, req.body, req);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminProductsRouter.patch(
  '/products/:id',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ params: z.object({ id: z.string().uuid() }), body: adminProductUpdateSchema }),
  async (req, res, next) => {
    try {
      const data = await adminCatalogService.updateProduct(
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

adminProductsRouter.delete(
  '/products/:id',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ params: z.object({ id: z.string().uuid() }) }),
  async (req, res, next) => {
    try {
      const data = await adminCatalogService.archiveProduct(
        req.admin!.id,
        req.params.id as string,
        req,
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminProductsRouter.get('/categories', async (_req, res, next) => {
  try {
    const data = await adminCatalogService.listCategories();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminProductsRouter.post(
  '/categories',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ body: categoryUpsertSchema }),
  async (req, res, next) => {
    try {
      const data = await adminCatalogService.createCategory(req.admin!.id, req.body, req);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

adminProductsRouter.post(
  '/uploads/sign',
  requireRole('SUPER_ADMIN', 'MANAGER'),
  validate({ body: uploadSignSchema }),
  async (req, res, next) => {
    try {
      const data = await adminCatalogService.signUpload(req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);
