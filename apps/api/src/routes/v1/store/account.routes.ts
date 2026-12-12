import { Router } from 'express';
import { z } from 'zod';
import {
  addressInputSchema,
  cartValidateSchema,
  changePasswordSchema,
  paginationQuerySchema,
} from '@puravi/shared';
import { accountController } from '../../../controllers/account.controller.js';
import { requireCustomerAuth } from '../../../middleware/auth.js';
import { validate } from '../../../middleware/validate.js';

export const storeAccountRouter = Router();

storeAccountRouter.use(requireCustomerAuth);

storeAccountRouter.get('/profile', accountController.getProfile);
storeAccountRouter.patch(
  '/profile',
  validate({
    body: z.object({
      name: z.string().trim().min(2).max(100).optional(),
      phone: z
        .string()
        .trim()
        .regex(/^[6-9]\d{9}$/)
        .nullable()
        .optional(),
    }),
  }),
  accountController.updateProfile,
);
storeAccountRouter.post(
  '/change-password',
  validate({ body: changePasswordSchema }),
  accountController.changePassword,
);
storeAccountRouter.get('/export', accountController.exportData);
storeAccountRouter.delete('/', accountController.deleteAccount);

storeAccountRouter.get('/addresses', accountController.listAddresses);
storeAccountRouter.post(
  '/addresses',
  validate({ body: addressInputSchema }),
  accountController.createAddress,
);
storeAccountRouter.delete(
  '/addresses/:id',
  validate({ params: z.object({ id: z.string().uuid() }) }),
  accountController.deleteAddress,
);

storeAccountRouter.get(
  '/orders',
  validate({ query: paginationQuerySchema }),
  accountController.listOrders,
);
storeAccountRouter.get(
  '/orders/:orderNumber',
  validate({ params: z.object({ orderNumber: z.string().min(4).max(40) }) }),
  accountController.getOrderDetail,
);

storeAccountRouter.post(
  '/cart/merge',
  validate({ body: z.object({ items: cartValidateSchema.shape.items }) }),
  accountController.mergeCart,
);
