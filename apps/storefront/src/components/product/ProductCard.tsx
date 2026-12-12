import { Link } from 'react-router-dom';
import { formatInr } from '../../lib/format';
import type { ProductDto } from '../../types/catalog';
import { Badge } from '../ui/Badge';

export function ProductCard({ product }: { product: ProductDto }) {
  const primaryImage = product.images[0]?.url;
  const secondaryImage = product.images[1]?.url;
  const hasDiscount =
    product.compareAtPricePaise !== null && product.compareAtPricePaise > product.basePricePaise;
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

  return (
    <article className="group flex flex-col">
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden border border-subtle bg-surface"
      >
        {primaryImage ? (
          <>
            <img
              src={primaryImage}
              alt={product.images[0]?.altText ?? product.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-all duration-500 ${
                secondaryImage ? 'group-hover:opacity-0' : 'group-hover:scale-105'
              }`}
            />
            {secondaryImage && (
              <img
                src={secondaryImage}
                alt={`${product.name} alternate view`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">NO IMAGE</div>
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
          {totalStock === 0 && <Badge variant="danger">SOLD OUT</Badge>}
          {hasDiscount && totalStock > 0 && <Badge variant="acid">DROP DEAL</Badge>}
          {product.isBestseller && !hasDiscount && totalStock > 0 && (
            <Badge variant="neutral">BESTSELLER</Badge>
          )}
        </div>
      </Link>

      <div className="mt-3 flex flex-1 flex-col justify-between gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/product/${product.slug}`}
            className="font-display text-sm font-semibold uppercase tracking-wide text-ink hover:text-acid"
          >
            {product.name}
          </Link>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold text-ink">{formatInr(product.basePricePaise)}</span>
          {hasDiscount && product.compareAtPricePaise && (
            <span className="text-xs text-muted line-through">
              {formatInr(product.compareAtPricePaise)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
