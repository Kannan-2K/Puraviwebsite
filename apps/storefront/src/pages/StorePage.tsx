import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BRAND_CONFIG, TEE_SIZES } from '@puravi/shared';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { useCategories, useProducts } from '../hooks/useCatalog';

export function StorePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get('category') ?? '';
  const size = searchParams.get('size') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Number(searchParams.get('page') ?? '1');

  const { data: categories } = useCategories();
  const { data, isLoading } = useProducts({
    category: category || undefined,
    size: size || undefined,
    sort,
    page,
    limit: 12,
  });

  useEffect(() => {
    document.title = `Shop All Drops | ${BRAND_CONFIG.name}`;
  }, []);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-subtle pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-tight">All Drops</h1>
          <p className="mt-1 text-sm text-muted">
            {data?.meta.total ?? 0} heavyweight graphic tees available
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            className="border border-subtle bg-surface px-3 py-2 text-xs uppercase text-ink focus:border-acid focus:outline-none"
          >
            <option value="">All Collections</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by size"
            value={size}
            onChange={(e) => updateParam('size', e.target.value)}
            className="border border-subtle bg-surface px-3 py-2 text-xs uppercase text-ink focus:border-acid focus:outline-none"
          >
            <option value="">All Sizes</option>
            {TEE_SIZES.map((s) => (
              <option key={s} value={s}>
                Size {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="border border-subtle bg-surface px-3 py-2 text-xs uppercase text-ink focus:border-acid focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            {data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {data.meta.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => updateParam('page', String(page - 1))}
              >
                Previous
              </Button>
              <span className="text-xs text-muted">
                Page {data.meta.page} of {data.meta.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= data.meta.totalPages}
                onClick={() => updateParam('page', String(page + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="border border-subtle bg-surface p-12 text-center">
          <p className="font-display text-lg font-bold uppercase">No tees match those filters</p>
          <Button className="mt-4" variant="secondary" onClick={() => setSearchParams({})}>
            Reset Filters
          </Button>
        </div>
      )}
    </div>
  );
}
