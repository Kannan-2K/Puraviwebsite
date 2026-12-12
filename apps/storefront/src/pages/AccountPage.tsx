import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BRAND_CONFIG } from '@puravi/shared';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { apiFetch, ensureCsrfToken } from '../lib/api';
import { formatInr } from '../lib/format';
import { useAuthStore } from '../stores/auth.store';

interface OrderDto {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalPaise: number;
  trackingNumber: string | null;
  courierName: string | null;
  createdAt: string;
}

export function AccountPage() {
  const navigate = useNavigate();
  const { user, clearSession } = useAuthStore();

  useEffect(() => {
    document.title = `My Account | ${BRAND_CONFIG.name}`;
    if (!user) navigate('/login');
  }, [user, navigate]);

  const { data: orders } = useQuery({
    queryKey: ['account', 'orders'],
    queryFn: async () => (await apiFetch<OrderDto[]>('/store/account/orders')).data,
    enabled: Boolean(user),
  });

  const handleLogout = async () => {
    try {
      const csrf = await ensureCsrfToken();
      await apiFetch('/store/auth/logout', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
      });
    } finally {
      clearSession();
      navigate('/');
    }
  };

  const handleExportData = async () => {
    const res = await apiFetch<unknown>('/store/account/export');
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'puravi-my-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase">{user.name}</h1>
          <p className="text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportData}>
            Export My Data
          </Button>
          <Button variant="danger" size="sm" onClick={handleLogout}>
            Sign Out
          </Button>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold uppercase">Order History</h2>
        {!orders || orders.length === 0 ? (
          <p className="border border-subtle bg-surface p-6 text-sm text-muted">
            You have not placed any orders yet.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 border border-subtle bg-surface p-4"
              >
                <div>
                  <p className="font-display text-base font-bold">{order.orderNumber}</p>
                  <p className="text-xs text-muted">
                    {new Date(order.createdAt).toLocaleDateString('en-IN')}
                  </p>
                  {order.trackingNumber && (
                    <p className="mt-1 text-xs text-acid">
                      Tracking: {order.courierName} · {order.trackingNumber}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={order.status === 'PAID' ? 'acid' : 'neutral'}>
                    {order.status}
                  </Badge>
                  <span className="font-display font-bold">{formatInr(order.totalPaise)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
