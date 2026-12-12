import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Maximize2, Ruler } from 'lucide-react';
import { BRAND_CONFIG } from '@puravi/shared';
import { ProductCard } from '../components/product/ProductCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { useProductDetail } from '../hooks/useCatalog';
import { formatInr } from '../lib/format';
import { useCartStore } from '../stores/cart.store';

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const { data, isLoading } = useProductDetail(slug);
  const addItem = useCartStore((s) => s.addItem);

  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const product = data?.product;

  const colors = useMemo(() => {
    if (!product) return [];
    const seen = new Map<string, string>();
    product.variants.forEach((v) => {
      if (!seen.has(v.color)) seen.set(v.color, v.colorHex);
    });
    return Array.from(seen.entries()).map(([color, hex]) => ({ color, hex }));
  }, [product]);

  useEffect(() => {
    if (product) {
      document.title = `${product.seoTitle ?? product.name} | ${BRAND_CONFIG.name}`;
      const firstVariant = product.variants[0];
      if (firstVariant) {
        setSelectedColor(firstVariant.color);
        setSelectedSize(firstVariant.size);
      }
      setActiveImageIdx(0);
    }
  }, [product]);

  const activeVariant = product?.variants.find(
    (v) => v.color === selectedColor && v.size === selectedSize,
  );

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    return product.variants.filter((v) => v.color === selectedColor);
  }, [product, selectedColor]);

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-2">
        <Skeleton className="aspect-[4/5] w-full" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold uppercase">Product not found</h1>
      </div>
    );
  }

  const currentImage = product.images[activeImageIdx] ?? product.images[0];
  const displayPrice = activeVariant?.pricePaise ?? product.basePricePaise;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-3">
          <div
            onClick={() => setZoomed((z) => !z)}
            onMouseMove={(e) => {
              if (!zoomed) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
            }}
            onMouseLeave={() => setZoomed(false)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setZoomed((z) => !z);
            }}
            aria-label="Click to zoom product image"
            className="relative aspect-[4/5] w-full overflow-hidden border border-subtle bg-surface"
          >
            {currentImage && (
              <img
                src={currentImage.url}
                alt={currentImage.altText ?? product.name}
                style={zoomed ? { transformOrigin: zoomOrigin } : undefined}
                className={`h-full w-full object-cover transition-transform duration-200 ${
                  zoomed ? 'scale-150 cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              />
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              aria-label="Open fullscreen zoom gallery"
              className="absolute bottom-3 right-3 border border-subtle bg-void/80 p-2 text-ink hover:border-acid hover:text-acid"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/5] w-20 overflow-hidden border ${
                    idx === activeImageIdx ? 'border-acid' : 'border-subtle'
                  }`}
                >
                  <img src={img.url} alt={img.altText ?? product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-widest text-acid">
              {product.category.name}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight">
              {product.name}
            </h1>
            <div className="mt-3 flex items-center gap-3">
              <span className="font-display text-2xl font-bold">{formatInr(displayPrice)}</span>
              {product.compareAtPricePaise && product.compareAtPricePaise > displayPrice && (
                <span className="text-base text-muted line-through">
                  {formatInr(product.compareAtPricePaise)}
                </span>
              )}
              <span className="text-xs text-muted">Inclusive of all taxes</span>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-muted">{product.description}</p>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Color: <span className="text-ink">{selectedColor}</span>
            </p>
            <div className="flex gap-2">
              {colors.map((c) => (
                <button
                  key={c.color}
                  type="button"
                  onClick={() => setSelectedColor(c.color)}
                  aria-label={`Select color ${c.color}`}
                  className={`flex items-center gap-2 border px-3 py-1.5 text-xs ${
                    selectedColor === c.color ? 'border-acid text-acid' : 'border-subtle text-ink'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-subtle"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.color}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Select Size</p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="flex items-center gap-1 text-xs text-acid hover:underline"
              >
                <Ruler className="h-3.5 w-3.5" /> Size Guide
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {sizesForColor.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  disabled={variant.stock === 0}
                  onClick={() => setSelectedSize(variant.size)}
                  className={`border py-2.5 font-display text-sm font-bold uppercase transition-colors ${
                    selectedSize === variant.size
                      ? 'border-acid bg-acid text-void'
                      : 'border-subtle bg-surface text-ink hover:border-ink'
                  } disabled:cursor-not-allowed disabled:opacity-35`}
                >
                  {variant.size}
                </button>
              ))}
            </div>
          </div>

          {activeVariant && (
            <div className="flex items-center gap-2">
              {activeVariant.stock === 0 ? (
                <Badge variant="danger">Out of Stock</Badge>
              ) : activeVariant.stock <= 5 ? (
                <Badge variant="danger">Only {activeVariant.stock} left</Badge>
              ) : (
                <Badge variant="acid">In Stock — Ready to Ship</Badge>
              )}
              <span className="text-xs text-muted">SKU: {activeVariant.sku}</span>
            </div>
          )}

          <Button
            size="lg"
            className="w-full"
            disabled={!activeVariant || activeVariant.stock === 0}
            onClick={() => activeVariant && addItem(activeVariant.id, 1)}
          >
            {activeVariant && activeVariant.stock > 0 ? 'Add to Bag' : 'Sold Out'}
          </Button>
        </div>
      </div>

      {data?.related && data.related.length > 0 && (
        <section className="mt-16 border-t border-subtle pt-12">
          <h2 className="mb-6 font-display text-2xl font-bold uppercase tracking-tight">
            You Might Also Cop
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            {data.related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <Modal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} title="Oversized Size Guide (Inches)">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-subtle text-muted">
              <th className="py-2">Size</th>
              <th className="py-2">Chest</th>
              <th className="py-2">Length</th>
              <th className="py-2">Shoulder</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            <tr><td className="py-2 font-bold">S</td><td>42</td><td>27.5</td><td>20.5</td></tr>
            <tr><td className="py-2 font-bold">M</td><td>44</td><td>28.5</td><td>21.5</td></tr>
            <tr><td className="py-2 font-bold">L</td><td>46</td><td>29.5</td><td>22.5</td></tr>
            <tr><td className="py-2 font-bold">XL</td><td>48</td><td>30.5</td><td>23.5</td></tr>
          </tbody>
        </table>
      </Modal>

      <Modal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={`${product.name} (${activeImageIdx + 1}/${product.images.length})`}
      >
        <div className="relative flex items-center justify-center bg-void">
          {currentImage && (
            <img
              src={currentImage.url}
              alt={currentImage.altText ?? product.name}
              className="max-h-[70vh] w-full object-contain"
            />
          )}
          {product.images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length)
                }
                className="absolute left-2 bg-void/80 p-2 text-ink hover:text-acid"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setActiveImageIdx((i) => (i + 1) % product.images.length)}
                className="absolute right-2 bg-void/80 p-2 text-ink hover:text-acid"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
