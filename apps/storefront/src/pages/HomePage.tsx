import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BRAND_CONFIG } from '@puravi/shared';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { useCategories, useFeaturedProducts } from '../hooks/useCatalog';

export function HomePage() {
  const { data: featuredData, isLoading } = useFeaturedProducts();
  const { data: categories } = useCategories();

  useEffect(() => {
    document.title = `${BRAND_CONFIG.name} — Heavyweight Graphic Streetwear`;
  }, []);

  return (
    <div className="space-y-16 pb-16">
      <section className="relative overflow-hidden border-b border-subtle bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="space-y-6">
            <span className="inline-block border border-acid px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-acid">
              DROP 04 // 240 GSM HEAVYWEIGHT
            </span>
            <h1 className="font-display text-4xl font-bold uppercase leading-none tracking-tighter sm:text-6xl">
              {BRAND_CONFIG.tagline}
            </h1>
            <p className="max-w-lg text-base text-muted">{BRAND_CONFIG.description}</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/store">
                <Button size="lg">
                  Shop All Drops <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/store?category=oversized-drops">
                <Button variant="secondary" size="lg">
                  Oversized Fit
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="border border-subtle bg-void p-6">
              <p className="font-display text-3xl font-bold text-acid">240 GSM</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted">
                100% Combed Cotton
              </p>
            </div>
            <div className="border border-subtle bg-void p-6">
              <p className="font-display text-3xl font-bold text-ink">PUFF + HD</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted">
                Zero-Crack Screen Prints
              </p>
            </div>
            <div className="border border-subtle bg-void p-6">
              <p className="font-display text-3xl font-bold text-ink">PAN INDIA</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted">
                Free Ship Above ₹1,999
              </p>
            </div>
            <div className="border border-subtle bg-void p-6">
              <p className="font-display text-3xl font-bold text-danger">LIMITED</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted">
                Small-Batch Drops
              </p>
            </div>
          </div>
        </div>
      </section>

      {categories && categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight">
              Collections
            </h2>
            <Link to="/store" className="text-xs font-bold uppercase text-acid hover:underline">
              View All
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/store?category=${cat.slug}`}
                className="group border border-subtle bg-surface p-5 transition-colors hover:border-acid"
              >
                <p className="font-display text-base font-bold uppercase group-hover:text-acid">
                  {cat.name}
                </p>
                {cat.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-muted">{cat.description}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight">New Arrivals</h2>
          <Link
            to="/store?sort=newest"
            className="text-xs font-bold uppercase text-acid hover:underline"
          >
            Shop New
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featuredData?.newArrivals
                .slice(0, 4)
                .map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight">Bestsellers</h2>
          <Link
            to="/store?sort=popular"
            className="text-xs font-bold uppercase text-acid hover:underline"
          >
            Most Copped
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featuredData?.bestsellers
                .slice(0, 4)
                .map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>
    </div>
  );
}
