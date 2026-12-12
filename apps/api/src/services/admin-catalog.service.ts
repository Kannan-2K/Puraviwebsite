import crypto from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Request } from 'express';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { ConflictError, NotFoundError } from '../utils/errors.js';
import { buildPaginationMeta } from '../utils/pagination.js';
import { auditLogService } from './audit-log.service.js';

export const adminCatalogService = {
  async listProducts(page: number, limit: number, status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') {
    const where = status ? { status } : {};
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { orderBy: { size: 'asc' } },
        },
      }),
      prisma.product.count({ where }),
    ]);
    return { items, meta: buildPaginationMeta(page, limit, total) };
  },

  async createProduct(
    adminId: string,
    input: {
      categoryId: string;
      name: string;
      slug: string;
      description: string;
      basePricePaise: number;
      compareAtPricePaise?: number | null;
      status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
      tags: string[];
      seoTitle?: string | null;
      seoDescription?: string | null;
      isFeatured: boolean;
      isBestseller: boolean;
      images: Array<{ url: string; altText?: string; sortOrder: number }>;
      variants: Array<{
        sku: string;
        size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
        color: string;
        colorHex: string;
        pricePaise: number;
        stock: number;
        lowStockThreshold: number;
        isActive: boolean;
      }>;
    },
    req?: Request,
  ) {
    const existingSlug = await prisma.product.findUnique({ where: { slug: input.slug } });
    if (existingSlug) throw new ConflictError('Product slug already exists', 'SLUG_EXISTS');

    const created = await prisma.product.create({
      data: {
        categoryId: input.categoryId,
        name: input.name,
        slug: input.slug,
        description: input.description,
        basePricePaise: input.basePricePaise,
        compareAtPricePaise: input.compareAtPricePaise ?? null,
        status: input.status,
        tags: input.tags,
        seoTitle: input.seoTitle ?? null,
        seoDescription: input.seoDescription ?? null,
        isFeatured: input.isFeatured,
        isBestseller: input.isBestseller,
        images: { create: input.images },
        variants: { create: input.variants },
      },
      include: { images: true, variants: true },
    });

    await auditLogService.record({
      adminUserId: adminId,
      action: 'PRODUCT_CREATE',
      entityType: 'Product',
      entityId: created.id,
      afterJson: { name: created.name, slug: created.slug, status: created.status },
      req,
    });

    return created;
  },

  async updateProduct(
    adminId: string,
    id: string,
    input: Record<string, unknown>,
    req?: Request,
  ) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Product not found');

    const { images, variants, ...scalarFields } = input as {
      images?: Array<{ url: string; altText?: string; sortOrder: number }>;
      variants?: Array<{
        sku: string;
        size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
        color: string;
        colorHex: string;
        pricePaise: number;
        stock: number;
        lowStockThreshold: number;
        isActive: boolean;
      }>;
      [key: string]: unknown;
    };

    const updated = await prisma.$transaction(async (tx) => {
      if (images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
      }
      return tx.product.update({
        where: { id },
        data: {
          ...scalarFields,
          ...(images ? { images: { create: images } } : {}),
          ...(variants
            ? {
                variants: {
                  upsert: variants.map((v) => ({
                    where: { sku: v.sku },
                    update: v,
                    create: v,
                  })),
                },
              }
            : {}),
        },
        include: { images: { orderBy: { sortOrder: 'asc' } }, variants: true },
      });
    });

    await auditLogService.record({
      adminUserId: adminId,
      action: 'PRODUCT_UPDATE',
      entityType: 'Product',
      entityId: id,
      beforeJson: { name: existing.name, status: existing.status },
      afterJson: { name: updated.name, status: updated.status },
      req,
    });

    return updated;
  },

  async archiveProduct(adminId: string, id: string, req?: Request) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Product not found');

    const archived = await prisma.product.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });

    await auditLogService.record({
      adminUserId: adminId,
      action: 'PRODUCT_ARCHIVE',
      entityType: 'Product',
      entityId: id,
      beforeJson: { status: existing.status },
      afterJson: { status: 'ARCHIVED' },
      req,
    });

    return archived;
  },

  async exportProductsCsv() {
    const products = await prisma.product.findMany({
      include: { category: true, variants: true },
      orderBy: { createdAt: 'desc' },
    });
    const header = 'slug,name,category,status,sku,size,color,price_paise,stock';
    const rows = products.flatMap((p) =>
      p.variants.map(
        (v) =>
          `"${p.slug}","${p.name.replace(/"/g, '""')}","${p.category.slug}","${p.status}","${v.sku}","${v.size}","${v.color}",${v.pricePaise},${v.stock}`,
      ),
    );
    return [header, ...rows].join('\n');
  },

  listCategories() {
    return prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
  },

  async createCategory(
    adminId: string,
    input: {
      name: string;
      slug: string;
      description?: string | null;
      imageUrl?: string | null;
      sortOrder: number;
      isActive: boolean;
    },
    req?: Request,
  ) {
    const cat = await prisma.category.create({ data: input });
    await auditLogService.record({
      adminUserId: adminId,
      action: 'CATEGORY_CREATE',
      entityType: 'Category',
      entityId: cat.id,
      afterJson: input,
      req,
    });
    return cat;
  },

  async signUpload(input: { mimeType: string; fileSizeBytes: number; folder: string }) {
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const ext = extMap[input.mimeType] ?? 'jpg';
    const objectPath = `${input.folder}/${crypto.randomUUID()}.${ext}`;

    if (
      env.SUPABASE_URL &&
      env.SUPABASE_S3_ENDPOINT &&
      env.SUPABASE_S3_ACCESS_KEY_ID &&
      env.SUPABASE_S3_SECRET_ACCESS_KEY
    ) {
      const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');
      const bucket = env.SUPABASE_STORAGE_BUCKET;

      const s3 = new S3Client({
        region: env.SUPABASE_S3_REGION,
        endpoint: env.SUPABASE_S3_ENDPOINT,
        forcePathStyle: true,
        credentials: {
          accessKeyId: env.SUPABASE_S3_ACCESS_KEY_ID,
          secretAccessKey: env.SUPABASE_S3_SECRET_ACCESS_KEY,
        },
      });

      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: objectPath,
        ContentType: input.mimeType,
      });

      const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
      const publicUrl = `${baseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;

      return {
        mode: 'supabase_s3' as const,
        uploadUrl,
        publicUrl,
        path: objectPath,
      };
    }

    const publicId = `${input.folder}/${crypto.randomUUID()}`;
    const timestamp = Math.floor(Date.now() / 1000);

    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      return {
        mode: 'local_placeholder' as const,
        publicId,
        timestamp,
        uploadUrl: null,
        publicUrl: null,
      };
    }

    const paramsToSign = `folder=puravi/${input.folder}&public_id=${publicId}&timestamp=${timestamp}`;
    const signature = crypto
      .createHash('sha1')
      .update(`${paramsToSign}${env.CLOUDINARY_API_SECRET}`)
      .digest('hex');

    return {
      mode: 'cloudinary' as const,
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      timestamp,
      signature,
      publicId,
      folder: `puravi/${input.folder}`,
      uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      publicUrl: null,
    };
  },
};
