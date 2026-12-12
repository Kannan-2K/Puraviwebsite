import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ALLOWED_ORDER_TRANSITIONS, ORDER_STATUSES, type OrderStatus } from '@puravi/shared';
import { ADMIN_API_BASE, adminFetch, formatInr } from '../lib/api';

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  totalPaise: number;
  createdAt: string;
  user: { email: string; name: string };
}

export function OrdersPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');

  const { data: orders } = useQuery({
    queryKey: ['admin', 'orders', statusFilter],
    queryFn: async () => {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      return (await adminFetch<AdminOrderRow[]>(`/admin/orders${qs}`)).data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      adminFetch(`/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold uppercase">Orders</h1>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-subtle bg-surface px-3 py-2 text-xs uppercase"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <a
            href={`${ADMIN_API_BASE}/admin/orders/export-csv`}
            className="border border-subtle bg-surface px-4 py-2 text-xs font-bold uppercase hover:border-acid"
          >
            Export CSV
          </a>
        </div>
      </div>

      <div className="overflow-x-auto border border-subtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-subtle text-muted uppercase">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {orders?.map((o) => {
              const nextOptions = ALLOWED_ORDER_TRANSITIONS[o.status];
              return (
                <tr key={o.id} className="hover:bg-elevated">
                  <td className="p-3 font-mono font-bold">{o.orderNumber}</td>
                  <td className="p-3">{o.user.email}</td>
                  <td className="p-3">
                    {o.paymentMethod} ({o.paymentStatus})
                  </td>
                  <td className="p-3 font-semibold">{formatInr(o.totalPaise)}</td>
                  <td className="p-3">
                    <span className="border border-acid px-2 py-0.5 text-[10px] font-bold text-acid">
                      {o.status}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    {nextOptions.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            statusMutation.mutate({
                              id: o.id,
                              status: e.target.value as OrderStatus,
                            });
                          }
                        }}
                        className="border border-subtle bg-void px-2 py-1 text-[11px]"
                      >
                        <option value="" disabled>
                          Move to...
                        </option>
                        {nextOptions.map((ns) => (
                          <option key={ns} value={ns}>
                            {ns}
                          </option>
                        ))}
                      </select>
                    )}
                    <a
                      href={`${ADMIN_API_BASE}/admin/orders/${o.id}/invoice`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-acid hover:underline"
                    >
                      PDF
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
