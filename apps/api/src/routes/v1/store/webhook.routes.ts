import express, { Router } from 'express';
import { checkoutController } from '../../../controllers/checkout.controller.js';

export const storeWebhookRouter = Router();

storeWebhookRouter.post(
  '/razorpay',
  express.raw({ type: 'application/json', limit: '256kb' }),
  checkoutController.razorpayWebhook,
);
