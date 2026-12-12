import type { Request, Response, NextFunction } from 'express';
import type { ProductListFilters } from '../repositories/catalog.repository.js';
import { catalogService } from '../services/catalog.service.js';

export const catalogController = {
  async listCategories(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await catalogService.listCategories();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async listProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = req.query as unknown as ProductListFilters;
      const result = await catalogService.listProducts(filters);
      res.json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  },

  async getFeatured(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await catalogService.getFeaturedSections();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getProductBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = req.params.slug as string;
      const data = await catalogService.getProductBySlug(slug);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async searchProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const { q, page, limit } = req.query as unknown as {
        q: string;
        page: number;
        limit: number;
      };
      const result = await catalogService.searchProducts(q, page, limit);
      res.json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  },

  async getPublicSettings(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await catalogService.getPublicSettings();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async subscribeNewsletter(req: Request, res: Response, next: NextFunction) {
    try {
      await catalogService.subscribeNewsletter(req.body.email);
      res.status(201).json({ success: true, data: { subscribed: true } });
    } catch (err) {
      next(err);
    }
  },

  async validateGuestCart(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await catalogService.validateGuestCart(req.body.items, req.body.couponCode);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
