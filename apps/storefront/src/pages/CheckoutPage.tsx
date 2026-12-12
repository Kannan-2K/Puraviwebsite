import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BRAND_CONFIG } from '@puravi/shared';
import { AuthPanel } from '../components/auth/AuthPanel';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useValidateCart } from '../hooks/useCatalog';
import { apiFetch } from '../lib/api';
import { formatInr } from '../lib/format';
import { useAuthStore } from '../stores/auth.store';
import { useCartStore } from '../stores/cart.store';

interface AddressDto {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  isDefault: boolean;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { items, couponCode, clearCart } = useCartStore();
  const { data: validated } = useValidateCart(items, couponCode);

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const paymentMethod = 'RAZORPAY' as const;
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [newAddress, setNewAddress] = useState({
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pinCode: '',
    country: 'India',
  });

  useEffect(() => {
    document.title = `Checkout | ${BRAND_CONFIG.name}`;
  }, []);

  const { data: addresses } = useQuery({
    queryKey: ['account', 'addresses'],
    queryFn: async () => (await apiFetch<AddressDto[]>('/store/account/addresses')).data,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (addresses && addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      if (def) setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold uppercase">Your Bag Is Empty</h1>
        <Button className="mt-4" onClick={() => navigate('/store')}>
          Shop Drops
        </Button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <h1 className="mb-2 font-display text-2xl font-bold uppercase">Sign In to Checkout</h1>
        <p className="mb-6 text-sm text-muted">
          Your bag items are saved and will be merged automatically after you sign in.
        </p>
        <AuthPanel />
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        items,
        ...(selectedAddressId && selectedAddressId !== 'NEW'
          ? { shippingAddressId: selectedAddressId }
          : { shippingAddress: newAddress }),
        couponCode: couponCode || undefined,
        paymentMethod,
        notes: notes || undefined,
      };

      const res = await apiFetch<{
        orderNumber: string;
        paymentMethod: 'RAZORPAY';
        gatewayOrderId?: string;
        amountPaise: number;
        keyId?: string;
      }>('/store/checkout/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (window.Razorpay && res.data.keyId && res.data.keyId !== 'rzp_test_placeholder') {
        const rzp = new window.Razorpay({
          key: res.data.keyId,
          amount: res.data.amountPaise,
          currency: 'INR',
          name: BRAND_CONFIG.name,
          description: `Order ${res.data.orderNumber}`,
          order_id: res.data.gatewayOrderId,
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            await apiFetch('/store/checkout/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderNumber: res.data.orderNumber,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            clearCart();
            navigate(`/order/success/${res.data.orderNumber}`);
          },
          modal: {
            ondismiss: () => navigate('/order/failure'),
          },
        });
        rzp.open();
      } else {
        // Test placeholder mode when Razorpay script/keys are not configured
        clearCart();
        navigate(`/order/success/${res.data.orderNumber}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-display text-3xl font-bold uppercase tracking-tight">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-4 border border-subtle bg-surface p-6">
            <h2 className="font-display text-lg font-bold uppercase">1. Shipping Address</h2>

            {addresses && addresses.length > 0 && (
              <div className="space-y-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start gap-3 border p-3 ${
                      selectedAddressId === addr.id ? 'border-acid bg-elevated' : 'border-subtle'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1"
                    />
                    <div className="text-xs">
                      <p className="font-bold text-ink">
                        {addr.fullName} · {addr.phone}
                      </p>
                      <p className="text-muted">
                        {addr.line1}, {addr.city}, {addr.state} - {addr.pinCode}
                      </p>
                    </div>
                  </label>
                ))}
                <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-acid">
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === 'NEW'}
                    onChange={() => setSelectedAddressId('NEW')}
                  />
                  Use a new shipping address
                </label>
              </div>
            )}

            {(!addresses || addresses.length === 0 || selectedAddressId === 'NEW') && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="ship-name"
                  label="Full Name"
                  required
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                />
                <Input
                  id="ship-phone"
                  label="10-Digit Mobile"
                  required
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                />
                <div className="sm:col-span-2">
                  <Input
                    id="ship-line1"
                    label="Address Line 1"
                    required
                    value={newAddress.line1}
                    onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                  />
                </div>
                <Input
                  id="ship-city"
                  label="City"
                  required
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                />
                <Input
                  id="ship-state"
                  label="State"
                  required
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                />
                <Input
                  id="ship-pin"
                  label="PIN Code"
                  required
                  value={newAddress.pinCode}
                  onChange={(e) => setNewAddress({ ...newAddress, pinCode: e.target.value })}
                />
              </div>
            )}
          </section>

          <section className="space-y-4 border border-subtle bg-surface p-6">
            <h2 className="font-display text-lg font-bold uppercase">2. Payment</h2>
            <div className="border border-acid bg-elevated p-4">
              <p className="font-display text-sm font-bold uppercase">
                Online Payment (UPI / Cards / Netbanking / Wallets)
              </p>
              <p className="mt-1 text-xs text-muted">
                Secured via Razorpay · Instant order confirmation
              </p>
            </div>

            <Input
              id="order-notes"
              label="Order Notes (Optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions..."
            />
          </section>
        </div>

        <aside className="h-fit space-y-4 border border-subtle bg-surface p-6">
          <h2 className="font-display text-lg font-bold uppercase">Order Summary</h2>
          {validated && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted">
                <span>Items ({validated.lines.length})</span>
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

          {error && <p className="text-xs text-danger">{error}</p>}

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? 'Processing...' : 'Pay Now'}
          </Button>
        </aside>
      </form>
    </div>
  );
}
