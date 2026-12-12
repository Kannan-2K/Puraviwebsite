import type { TeeSize } from '@puravi/shared';

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
}

export interface ProductImageDto {
  id: string;
  url: string;
  altText: string | null;
  sortOrder: number;
}

export interface ProductVariantDto {
  id: string;
  sku: string;
  size: TeeSize;
  color: string;
  colorHex: string;
  pricePaise: number;
  stock: number;
  isActive: boolean;
}

export interface ProductDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  basePricePaise: number;
  compareAtPricePaise: number | null;
  tags: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  isFeatured: boolean;
  isBestseller: boolean;
  category: { id: string; name: string; slug: string };
  images: ProductImageDto[];
  variants: ProductVariantDto[];
}

export interface ValidatedCartDto {
  lines: Array<{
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
  }>;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  appliedCouponCode: string | null;
  couponError: string | null;
}
