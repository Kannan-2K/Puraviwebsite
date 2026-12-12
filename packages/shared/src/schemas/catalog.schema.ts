import { z } from 'zod';
import { PAGINATION_DEFAULTS, PRODUCT_STATUSES, TEE_SIZES } from '../constants/index.js';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_LIMIT)
    .default(PAGINATION_DEFAULTS.LIMIT),
});

export const productListQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().max(100).optional(),
  size: z.enum(TEE_SIZES).optional(),
  color: z.string().trim().max(50).optional(),
  minPricePaise: z.coerce.number().int().min(0).optional(),
  maxPricePaise: z.coerce.number().int().min(0).optional(),
  tag: z.string().trim().max(50).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'popular']).default('newest'),
});

export const searchQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().min(1).max(120),
  suggest: z.coerce.boolean().optional(),
});

export const productSlugParamSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export const adminProductCreateSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().trim().min(10).max(5000),
  basePricePaise: z.number().int().positive(),
  compareAtPricePaise: z.number().int().positive().nullable().optional(),
  status: z.enum(PRODUCT_STATUSES).default('DRAFT'),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  images: z
    .array(
      z.object({
        url: z.string().url().max(1000),
        altText: z.string().trim().max(200).optional(),
        sortOrder: z.number().int().min(0).default(0),
      }),
    )
    .min(1)
    .max(10),
  variants: z
    .array(
      z.object({
        sku: z.string().trim().min(2).max(64),
        size: z.enum(TEE_SIZES),
        color: z.string().trim().min(1).max(50),
        colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        pricePaise: z.number().int().positive(),
        stock: z.number().int().min(0),
        lowStockThreshold: z.number().int().min(0).default(5),
        isActive: z.boolean().default(true),
      }),
    )
    .min(1)
    .max(50),
});

export const adminProductUpdateSchema = adminProductCreateSchema.partial();

export const categoryUpsertSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().url().max(1000).nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});
