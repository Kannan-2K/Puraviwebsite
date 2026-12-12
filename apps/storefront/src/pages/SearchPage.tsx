import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BRAND_CONFIG } from '@puravi/shared';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { useSearchProducts } from '../hooks/useCatalog';

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const { data, isLoading } = useSearchProducts(q, 1, 24);

  useEffect(() => {
    document.title = `Search: ${q} | ${BRAND_CONFIG.name}`;
  }, [q]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-bold uppercase tracking-tight">
        Search results for <span className="text-acid">&ldquo;{q}&rdquo;</span>
      </h1>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {data.items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="border border-subtle bg-surface p-12 text-center">
          <p className="font-display text-xl font-bold uppercase">No results found</p>
          <p className="mt-2 text-sm text-muted">
            Try searching for &ldquo;oversized&rdquo;, &ldquo;cyber&rdquo;, or browse all drops.
          </p>
          <Link to="/store" className="mt-5 inline-block">
            <Button>Browse All Drops</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
