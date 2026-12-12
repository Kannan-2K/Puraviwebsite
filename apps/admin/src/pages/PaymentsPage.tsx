import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch, formatInr } from '../lib/api';

interface PaymentRow {
  id: string;
  provider: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  amountPaise: number;
  status: string;
  order: { orderNumber: string; paymentStatus: string };
}

export function PaymentsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: payments } = useQuery({
    queryKey: ['admin', 'payments', search],
    queryFn: async () => {
      const qs = search ? `?q=${encodeURIComponent(search)}` : '';
      return (await adminFetch<PaymentRow[]>(`/admin/payments${qs}`)).data;
    },
  });

  const { data: reconcile } = useQuery({
    queryKey: ['admin', 'payments', 'reconcile'],
    queryFn: async () =>
      (await adminFetch<{ checkedCount: number; mismatchCount: number }>('/admin/payments/reconcile'))
        .data,
  });

  const refundMutation = useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/admin/payments/${id}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Admin initiated full refund' }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'payments'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold uppercase">Payments & Reconciliation</h1>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search payment ID or order #"
          className="border border-subtle bg-surface px-3 py-2 text-xs"
        />
      </div>

      {reconcile && (
        <div className="border border-subtle bg-surface p-4 text-xs">
          Reconciliation: Checked <strong>{reconcile.checkedCount}</strong> records · Mismatches:{' '}
          <strong className={reconcile.mismatchCount > 0 ? 'text-danger' : 'text-acid'}>
            {reconcile.mismatchCount}
          </strong>
        </div>
      )}

      <div className="overflow-x-auto border border-subtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-subtle text-muted uppercase">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Provider</th>
              <th className="p-3">Gateway Payment ID</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Refund</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {payments?.map((p) => (
              <tr key={p.id} className="hover:bg-elevated">
                <td className="p-3 font-mono font-bold">{p.order.orderNumber}</td>
                <td className="p-3">{p.provider}</td>
                <td className="p-3 font-mono text-muted">{p.gatewayPaymentId ?? '—'}</td>
                <td className="p-3">{formatInr(p.amountPaise)}</td>
                <td className="p-3">{p.status}</td>
                <td className="p-3 text-right">
                  {p.status === 'CAPTURED' && p.order.paymentStatus !== 'REFUNDED' && (
                    <button
                      type="button"
                      onClick={() => refundMutation.mutate(p.id)}
                      className="text-danger hover:underline"
                    >
                      Full Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
