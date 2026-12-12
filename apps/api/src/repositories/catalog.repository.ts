import { Prisma, type TeeSize } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export interface ProductListFilters {
  page: number;
  limit: number;
  category?: string;
  size?: TeeSize;
  color?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  tag?: string;
  sort: 'newest' | 'price_asc' | 'price_desc' | 'popular';
}

export const catalogRepository = {
  listActiveCategories() {
    return prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  },

  async listPublishedProducts(filters: ProductListFilters) {
    const where: Prisma.ProductWhereInput = {
      status: 'PUBLISHED',
      ...(filters.category ? { category: { slug: filters.category } } : {}),
      ...(filters.tag ? { tags: { has: filters.tag } } : {}),
      ...(filters.minPricePaise !== undefined || filters.maxPricePaise !== undefined
        ? {
            basePricePaise: {
              ...(filters.minPricePaise !== undefined ? { gte: filters.minPricePaise } : {}),
              ...(filters.maxPricePaise !== undefined ? { lte: filters.maxPricePaise } : {}),
            },
          }
        : {}),
      ...(filters.size || filters.color
        ? {
            variants: {
              some: {
                isActive: true,
                ...(filters.size ? { size: filters.size } : {}),
                ...(filters.color
                  ? { color: { equals: filters.color, mode: 'insensitive' } }
                  : {}),
              },
            },
          }
        : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      filters.sort === 'price_asc'
        ? { basePricePaise: 'asc' }
        : filters.sort === 'price_desc'
          ? { basePricePaise: 'desc' }
          : filters.sort === 'popular'
            ? { salesCount: 'desc' }
            : { createdAt: 'desc' };

    const skip = (filters.page - 1) * filters.limit;

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: filters.limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: {
            where: { isActive: true },
            orderBy: { size: 'asc' },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return { items, total };
  },

  async getFeaturedSections() {
    const include = {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' as const } },
      variants: { where: { isActive: true }, orderBy: { size: 'asc' as const } },
    };

    const [featured, newArrivals, bestsellers] = await Promise.all([
      prisma.product.findMany({
        where: { status: 'PUBLISHED', isFeatured: true },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include,
      }),
      prisma.product.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include,
      }),
      prisma.product.findMany({
        where: { status: 'PUBLISHED', isBestseller: true },
        orderBy: { salesCount: 'desc' },
        take: 8,
        include,
      }),
    ]);

    return { featured, newArrivals, bestsellers };
  },

  async findProductBySlug(slug: string) {
    const product = await prisma.product.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, orderBy: { size: 'asc' } },
      },
    });
    if (!product) return null;

    const related = await prisma.product.findMany({
      where: {
        status: 'PUBLISHED',
        categoryId: product.categoryId,
        id: { not: product.id },
      },
      take: 4,
      orderBy: { salesCount: 'desc' },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, orderBy: { size: 'asc' } },
      },
    });

    return { product, related };
  },

  async searchProductsFullText(queryText: string, page: number, limit: number) {
    const offset = (page - 1) * limit;
    // Parameterized full-text search using websearch_to_tsquery (safe against SQLi)
    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM products
      WHERE status = 'PUBLISHED'
        AND (
          search_vector @@ websearch_to_tsquery('english', ${queryText})
          OR name ILIKE ${'%' + queryText + '%'}
        )
      ORDER BY
        ts_rank(search_vector, websearch_to_tsquery('english', ${queryText})) DESC,
        sales_count DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const countRows = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM products
      WHERE status = 'PUBLISHED'
        AND (
          search_vector @@ websearch_to_tsquery('english', ${queryText})
          OR name ILIKE ${'%' + queryText + '%'}
        )
    `;

    const ids = rows.map((r) => r.id);
    const total = Number(countRows[0]?.count ?? 0);

    if (ids.length === 0) {
      return { items: [], total: 0 };
    }

    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { isActive: true }, orderBy: { size: 'asc' } },
      },
    });

    // Preserve ranking order
    const byId = new Map(products.map((p) => [p.id, p]));
    const items = ids.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));

    return { items, total };
  },

  findVariantsByIds(variantIds: string[]) {
    return prisma.productVariant.findMany({
      where: { id: { in: variantIds }, isActive: true },
      include: {
        product: {
          include: {
            images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          },
        },
      },
    });
  },

  findCouponByCode(code: string) {
    return prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
  },

  getPublicSettings() {
    return prisma.storeSettings.findUnique({ where: { id: 'singleton' } });
  },

  upsertNewsletterSubscriber(email: string) {
    return prisma.newsletterSubscriber.upsert({
      where: { email },
      update: {},
      create: { email },
    });
  },
};
