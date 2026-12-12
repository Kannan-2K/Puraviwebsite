import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { BRAND_CONFIG } from '@puravi/shared';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { useValidateCart } from '../hooks/useCatalog';
import { formatInr } from '../lib/format';
import { useCartStore } from '../stores/cart.store';

export function CartPage() {
  const navigate = useNavigate();
  const { items, couponCode, updateQuantity, removeItem, setCouponCode } = useCartStore();
  const [couponInput, setCouponInput] = useState(couponCode);
  const { data: validated, isLoading } = useValidateCart(items, couponCode);

  useEffect(() => {
    document.title = `Your Bag | ${BRAND_CONFIG.name}`;
  }, []);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold uppercase">Your Bag Is Empty</h1>
        <p className="mt-2 text-sm text-muted">Cop some 240 GSM heavyweight graphic tees first.</p>
        <Link to="/store" className="mt-6 inline-block">
          <Button>Browse Store</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-display text-3xl font-bold uppercase tracking-tight">Your Bag</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            validated?.lines.map((line) => (
              <div
                key={line.variantId}
                className="flex gap-4 border border-subtle bg-surface p-4"
              >
                {line.imageUrl && (
                  <img
                    src={line.imageUrl}
                    alt={line.productName}
                    className="h-28 w-24 shrink-0 object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex justify-between gap-4">
                    <div>
                      <Link
                        to={`/product/${line.slug}`}
                        className="font-display text-base font-bold uppercase hover:text-acid"
                      >
                        {line.productName}
                      </Link>
                      <p className="text-xs text-muted">
                        Size {line.size} · {line.color} · SKU {line.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(line.variantId)}
                      aria-label={`Remove ${line.productName}`}
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <div className="flex items-center border border-subtle">
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.variantId, line.acceptedQty - 1)}
                        aria-label="Decrease quantity"
                        className="px-3 py-1.5 hover:bg-elevated"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-4 text-sm font-semibold">{line.acceptedQty}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.variantId, line.acceptedQty + 1)}
                        aria-label="Increase quantity"
                        disabled={line.acceptedQty >= line.availableStock}
                        className="px-3 py-1.5 hover:bg-elevated disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="font-display text-base font-bold">
                      {formatInr(line.lineTotalPaise)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <aside className="h-fit space-y-5 border border-subtle bg-surface p-6">
          <h2 className="font-display text-lg font-bold uppercase">Order Summary</h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setCouponCode(couponInput.trim().toUpperCase());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="COUPON CODE"
              aria-label="Coupon code"
              className="flex-1 border border-subtle bg-void px-3 py-2 text-xs uppercase text-ink"
            />
            <Button type="submit" variant="secondary" size="sm">
              Apply
            </Button>
          </form>

          {validated?.couponError && <p className="text-xs text-danger">{validated.couponError}</p>}
          {validated?.appliedCouponCode && (
            <p className="text-xs text-acid">
              {validated.appliedCouponCode} applied (-{formatInr(validated.discountPaise)})
            </p>
          )}

          {validated && (
            <div className="space-y-2 border-t border-subtle pt-4 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>{formatInr(validated.subtotalPaise)}</span>
              </div>
              {validated.discountPaise > 0 && (
                <div className="flex justify-between text-acid">
                  <span>Discount</span>
                  <span>-{formatInr(validated.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Shipping</span>
                <span>
                  {validated.shippingPaise === 0 ? 'FREE' : formatInr(validated.shippingPaise)}
                </span>
              </div>
              <div className="flex justify-between text-muted">
                <span>GST</span>
                <span>{formatInr(validated.taxPaise)}</span>
              </div>
              <div className="flex justify-between border-t border-subtle pt-3 font-display text-lg font-bold">
                <span>TOTAL</span>
                <span className="text-acid">{formatInr(validated.totalPaise)}</span>
              </div>
            </div>
          )}

          <Button size="lg" className="w-full" onClick={() => navigate('/checkout')}>
            Proceed to Checkout
          </Button>
        </aside>
      </div>
    </div>
  );
}
