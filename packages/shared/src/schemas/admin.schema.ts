import { z } from 'zod';
import {
  ADMIN_ROLES,
  COUPON_TYPES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from '../constants/index.js';
import { passwordSchema } from './auth.schema.js';
import { paginationQuerySchema } from './catalog.schema.js';

export const adminOrderListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
  q: z.string().trim().max(100).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const updateOrderTrackingSchema = z.object({
  trackingNumber: z.string().trim().min(2).max(100),
  courierName: z.string().trim().min(2).max(100),
});

export const updateOrderNotesSchema = z.object({
  internalNotes: z.string().trim().max(2000),
});

export const inventoryAdjustSchema = z.object({
  variantId: z.string().uuid(),
  delta: z.number().int().refine((v) => v !== 0, 'Delta cannot be zero'),
  note: z.string().trim().min(3).max(300),
});

export const couponUpsertSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  type: z.enum(COUPON_TYPES),
  value: z.number().int().positive(),
  minCartPaise: z.number().int().min(0).default(0),
  maxDiscountPaise: z.number().int().positive().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  perUserLimit: z.number().int().positive().default(1),
  startsAt: z.string().datetime().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const refundCreateSchema = z.object({
  amountPaise: z.number().int().positive().optional(),
  reason: z.string().trim().min(3).max(300),
});

export const storeSettingsUpdateSchema = z.object({
  storeName: z.string().trim().min(2).max(100).optional(),
  supportEmail: z.string().trim().email().optional(),
  flatShippingPaise: z.number().int().min(0).optional(),
  freeShippingThresholdPaise: z.number().int().min(0).optional(),
  gstPercent: z.number().int().min(0).max(28).optional(),
});

export const adminUserCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: passwordSchema,
  role: z.enum(ADMIN_ROLES),
});

export const uploadSignSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  fileSizeBytes: z.number().int().positive().max(5 * 1024 * 1024),
  folder: z.enum(['products', 'categories']).default('products'),
});
