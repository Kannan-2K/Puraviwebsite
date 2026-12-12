import type { Request, Response, NextFunction } from 'express';
import { checkoutService } from '../services/checkout.service.js';

export const checkoutController = {
  async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await checkoutService.createOrder(req.customer!.id, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await checkoutService.verifyPayment(req.customer!.id, req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async razorpayWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const signature = req.get('x-razorpay-signature');
      const eventId = req.get('x-razorpay-event-id');
      const rawBody = req.body as Buffer;
      const data = await checkoutService.handleRazorpayWebhook(rawBody, signature, eventId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
