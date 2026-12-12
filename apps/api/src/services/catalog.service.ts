import { BRAND_CONFIG } from '@puravi/shared';
import { catalogRepository, type ProductListFilters } from '../repositories/catalog.repository.js';
import { NotFoundError } from '../utils/errors.js';
import { buildPaginationMeta } from '../utils/pagination.js';

export interface ValidatedCartLine {
  variantId: string;
  productId: string;
  productName: string;
  slug: string;
  sku: string;
  size: string;
  color: string;
  imageUrl: string | null;
  unitPricePaise: number;
  requestedQty: number;
  availableStock: number;
  acceptedQty: number;
  lineTotalPaise: number;
  inStock: boolean;
}

export const catalogService = {
  listCategories() {
    return catalogRepository.listActiveCategories();
  },

  async listProducts(filters: ProductListFilters) {
    const { items, total } = await catalogRepository.listPublishedProducts(filters);
    return {
      items,
      meta: buildPaginationMeta(filters.page, filters.limit, total),
    };
  },

  getFeaturedSections() {
    return catalogRepository.getFeaturedSections();
  },

  async getProductBySlug(slug: string) {
    const result = await catalogRepository.findProductBySlug(slug);
    if (!result) {
      throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
    }
    return result;
  },

  async searchProducts(queryText: string, page: number, limit: number) {
    const { items, total } = await catalogRepository.searchProductsFullText(queryText, page, limit);
    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  },

  async getPublicSettings() {
    const settings = await catalogRepository.getPublicSettings();
    return {
      storeName: settings?.storeName ?? BRAND_CONFIG.name,
      supportEmail: settings?.supportEmail ?? BRAND_CONFIG.supportEmail,
      flatShippingPaise: settings?.flatShippingPaise ?? 9900,
      freeShippingThresholdPaise: settings?.freeShippingThresholdPaise ?? 199900,
      gstPercent: settings?.gstPercent ?? 12,
    };
  },

  subscribeNewsletter(email: string) {
    return catalogRepository.upsertNewsletterSubscriber(email);
  },

  async validateGuestCart(
    items: Array<{ variantId: string; quantity: number }>,
    couponCode?: string,
  ) {
    const variantIds = [...new Set(items.map((i) => i.variantId))];
    const variants = await catalogRepository.findVariantsByIds(variantIds);
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    const lines: ValidatedCartLine[] = [];
    let subtotalPaise = 0;

    for (const item of items) {
      const variant = variantMap.get(item.variantId);
      if (!variant || variant.product.status !== 'PUBLISHED') continue;

      const acceptedQty = Math.min(item.quantity, Math.max(0, variant.stock));
      const lineTotalPaise = variant.pricePaise * acceptedQty;
      subtotalPaise += lineTotalPaise;

      lines.push({
        variantId: variant.id,
        productId: variant.productId,
        productName: variant.product.name,
        slug: variant.product.slug,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        imageUrl: variant.product.images[0]?.url ?? null,
        unitPricePaise: variant.pricePaise,
        requestedQty: item.quantity,
        availableStock: variant.stock,
        acceptedQty,
        lineTotalPaise,
        inStock: variant.stock > 0,
      });
    }

    let discountPaise = 0;
    let couponError: string | null = null;
    let appliedCouponCode: string | null = null;

    if (couponCode) {
      const coupon = await catalogRepository.findCouponByCode(couponCode);
      const now = new Date();
      if (
        !coupon ||
        !coupon.isActive ||
        (coupon.startsAt && coupon.startsAt > now) ||
        (coupon.expiresAt && coupon.expiresAt < now) ||
        (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
      ) {
        couponError = 'Coupon is invalid or expired';
      } else if (subtotalPaise < coupon.minCartPaise) {
        couponError = `Minimum cart value of ₹${(coupon.minCartPaise / 100).toFixed(0)} required`;
      } else {
        appliedCouponCode = coupon.code;
        if (coupon.type === 'PERCENT') {
          discountPaise = Math.floor((subtotalPaise * coupon.value) / 100);
          if (coupon.maxDiscountPaise !== null) {
            discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
          }
        } else {
          discountPaise = Math.min(coupon.value, subtotalPaise);
        }
      }
    }

    const settings = await this.getPublicSettings();
    const afterDiscount = Math.max(0, subtotalPaise - discountPaise);
    const shippingPaise =
      afterDiscount === 0 || afterDiscount >= settings.freeShippingThresholdPaise
        ? 0
        : settings.flatShippingPaise;
    const taxPaise = Math.round((afterDiscount * settings.gstPercent) / 100);
    const totalPaise = afterDiscount + shippingPaise + taxPaise;

    return {
      lines,
      subtotalPaise,
      discountPaise,
      shippingPaise,
      taxPaise,
      totalPaise,
      appliedCouponCode,
      couponError,
    };
  },
};
