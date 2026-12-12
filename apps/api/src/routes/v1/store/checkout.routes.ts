import { Router } from 'express';
import { createOrderSchema, verifyPaymentSchema } from '@puravi/shared';
import { checkoutController } from '../../../controllers/checkout.controller.js';
import { requireCustomerAuth } from '../../../middleware/auth.js';
import { checkoutRateLimiter } from '../../../middleware/rateLimiter.js';
import { validate } from '../../../middleware/validate.js';

export const storeCheckoutRouter = Router();

storeCheckoutRouter.use(requireCustomerAuth);

storeCheckoutRouter.post(
  '/orders',
  checkoutRateLimiter,
  validate({ body: createOrderSchema }),
  checkoutController.createOrder,
);
storeCheckoutRouter.post(
  '/verify',
  checkoutRateLimiter,
  validate({ body: verifyPaymentSchema }),
  checkoutController.verifyPayment,
);
