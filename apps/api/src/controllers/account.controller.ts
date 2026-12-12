import type { Request, Response, NextFunction } from 'express';
import { accountService } from '../services/account.service.js';

export const accountController = {
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.getProfile(req.customer!.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.updateProfile(req.customer!.id, req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.changePassword(
        req.customer!.id,
        req.body.currentPassword,
        req.body.newPassword,
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async listAddresses(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.listAddresses(req.customer!.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async createAddress(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.createAddress(req.customer!.id, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async deleteAddress(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.deleteAddress(req.customer!.id, req.params.id as string);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async listOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await accountService.listOrders(req.customer!.id, page, limit);
      res.json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  },

  async getOrderDetail(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.getOrderDetail(
        req.customer!.id,
        req.params.orderNumber as string,
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async mergeCart(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.mergeGuestCart(req.customer!.id, req.body.items);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async exportData(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.exportData(req.customer!.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async deleteAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await accountService.deleteAccount(req.customer!.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
