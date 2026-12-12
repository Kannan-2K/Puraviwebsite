import { z } from 'zod';
import { PAYMENT_METHODS } from '../constants/index.js';

export const addressInputSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  line1: z.string().trim().min(4).max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pinCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian PIN code'),
  country: z.string().trim().min(2).max(80).default('India'),
  isDefault: z.boolean().default(false),
});

export const cartItemInputSchema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
});

export const cartValidateSchema = z.object({
  items: z.array(cartItemInputSchema).max(50),
  couponCode: z.string().trim().max(40).optional(),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
});

export const createOrderSchema = z
  .object({
    items: z.array(cartItemInputSchema).min(1).max(50),
    shippingAddressId: z.string().uuid().optional(),
    shippingAddress: addressInputSchema.optional(),
    billingAddress: addressInputSchema.optional(),
    couponCode: z.string().trim().max(40).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS),
    notes: z.string().trim().max(500).optional(),
  })
  .refine((data) => Boolean(data.shippingAddressId || data.shippingAddress), {
    message: 'Either shippingAddressId or shippingAddress is required',
  });

export const verifyPaymentSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  razorpayOrderId: z.string().trim().min(4).max(100),
  razorpayPaymentId: z.string().trim().min(4).max(100),
  razorpaySignature: z.string().trim().min(10).max(256),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});
