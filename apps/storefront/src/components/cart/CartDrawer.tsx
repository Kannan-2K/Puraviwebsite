import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useValidateCart } from '../../hooks/useCatalog';
import { formatInr } from '../../lib/format';
import { useCartStore } from '../../stores/cart.store';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { Skeleton } from '../ui/Skeleton';

export function CartDrawer() {
  const navigate = useNavigate();
  const {
    items,
    couponCode,
    isDrawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    setCouponCode,
  } = useCartStore();
  const [couponInput, setCouponInput] = useState(couponCode);

  const { data: validated, isLoading } = useValidateCart(items, couponCode);

  const handleCheckout = () => {
    setDrawerOpen(false);
    navigate('/checkout');
  };

  return (
    <Drawer
      open={isDrawerOpen}
      onClose={() => setDrawerOpen(false)}
      title={`YOUR BAG (${items.reduce((sum, i) => sum + i.quantity, 0)})`}
    >
      {items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
          <ShoppingBag className="h-12 w-12 text-muted" />
          <p className="font-display text-lg font-bold uppercase">Your bag is empty</p>
          <p className="text-sm text-muted">Explore our latest 240 GSM heavyweight graphic drops.</p>
          <Button
            onClick={() => {
              setDrawerOpen(false);
              navigate('/store');
            }}
          >
            Shop Drops
          </Button>
        </div>
      ) : (
        <div className="flex min-h-full flex-col justify-between p-5">
          <div className="space-y-4">
            {isLoading && (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            )}

            {validated?.lines.map((line) => (
              <div
                key={line.variantId}
                className="flex gap-3 border border-subtle bg-surface p-3"
              >
                {line.imageUrl && (
                  <img
                    src={line.imageUrl}
                    alt={line.productName}
                    className="h-20 w-16 shrink-0 object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/product/${line.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="font-display text-xs font-bold uppercase hover:text-acid"
                      >
                        {line.productName}
                      </Link>
                      <p className="text-xs text-muted">
                        {line.size} / {line.color}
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

                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center border border-subtle">
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.variantId, line.acceptedQty - 1)}
                        aria-label="Decrease quantity"
                        className="px-2 py-1 hover:bg-elevated"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold">{line.acceptedQty}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.variantId, line.acceptedQty + 1)}
                        aria-label="Increase quantity"
                        disabled={line.acceptedQty >= line.availableStock}
                        className="px-2 py-1 hover:bg-elevated disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold">{formatInr(line.lineTotalPaise)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-4 border-t border-subtle pt-4">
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
                placeholder="PROMO CODE (E.G. MAD10)"
                aria-label="Promo code"
                className="flex-1 border border-subtle bg-surface px-3 py-2 text-xs uppercase text-ink placeholder:text-muted focus:border-acid focus:outline-none"
              />
              <Button type="submit" variant="secondary" size="sm">
                Apply
              </Button>
            </form>
            {validated?.couponError && (
              <p className="text-xs text-danger">{validated.couponError}</p>
            )}
            {validated?.appliedCouponCode && (
              <p className="text-xs text-acid">
                Coupon {validated.appliedCouponCode} applied (-{formatInr(validated.discountPaise)})
              </p>
            )}

            {validated && (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span>{formatInr(validated.subtotalPaise)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Shipping</span>
                  <span>
                    {validated.shippingPaise === 0 ? 'FREE' : formatInr(validated.shippingPaise)}
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Estimated GST</span>
                  <span>{formatInr(validated.taxPaise)}</span>
                </div>
                <div className="flex justify-between border-t border-subtle pt-2 font-display text-base font-bold">
                  <span>TOTAL</span>
                  <span className="text-acid">{formatInr(validated.totalPaise)}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/cart');
                }}
              >
                View Cart
              </Button>
              <Button onClick={handleCheckout}>Checkout</Button>
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
}
