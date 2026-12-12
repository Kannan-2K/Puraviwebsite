import { useQuery } from '@tanstack/react-query';
import type { PaginationMeta } from '@puravi/shared';
import { apiFetch } from '../lib/api';
import type { CategoryDto, ProductDto, ValidatedCartDto } from '../types/catalog';
import type { GuestCartItem } from '../stores/cart.store';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await apiFetch<CategoryDto[]>('/store/categories');
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useFeaturedProducts() {
  return useQuery({
    queryKey: ['products', 'featured'],
    queryFn: async () => {
      const res = await apiFetch<{
        featured: ProductDto[];
        newArrivals: ProductDto[];
        bestsellers: ProductDto[];
      }>('/store/products/featured');
      return res.data;
    },
  });
}

export function useProducts(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') searchParams.set(k, String(v));
  });

  return useQuery({
    queryKey: ['products', 'list', searchParams.toString()],
    queryFn: async () => {
      const res = await apiFetch<ProductDto[]>(`/store/products?${searchParams.toString()}`);
      return { items: res.data, meta: res.meta as PaginationMeta };
    },
  });
}

export function useProductDetail(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const res = await apiFetch<{ product: ProductDto; related: ProductDto[] }>(
        `/store/products/${slug}`,
      );
      return res.data;
    },
    enabled: Boolean(slug),
  });
}

export function useSearchProducts(query: string, page = 1, limit = 12) {
  return useQuery({
    queryKey: ['search', query, page, limit],
    queryFn: async () => {
      const sp = new URLSearchParams({ q: query, page: String(page), limit: String(limit) });
      const res = await apiFetch<ProductDto[]>(`/store/search?${sp.toString()}`);
      return { items: res.data, meta: res.meta as PaginationMeta };
    },
    enabled: query.trim().length >= 2,
  });
}

export function useValidateCart(items: GuestCartItem[], couponCode?: string) {
  return useQuery({
    queryKey: ['cart', 'validate', items, couponCode],
    queryFn: async () => {
      const res = await apiFetch<ValidatedCartDto>('/store/cart/validate', {
        method: 'POST',
        body: JSON.stringify({ items, couponCode: couponCode || undefined }),
      });
      return res.data;
    },
    enabled: items.length > 0,
  });
}
