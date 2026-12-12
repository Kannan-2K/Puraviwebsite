import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch, formatInr } from '../lib/api';

interface CouponRow {
  id: string;
  code: string;
  type: 'PERCENT' | 'FLAT';
  value: number;
  minCartPaise: number;
  usedCount: number;
  isActive: boolean;
}

export function CouponsPage() {
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [value, setValue] = useState('15');

  const { data: coupons } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: async () => (await adminFetch<CouponRow[]>('/admin/coupons')).data,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminFetch('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: code.toUpperCase(),
          type: 'PERCENT',
          value: Number(value),
          minCartPaise: 99900,
          perUserLimit: 1,
          isActive: true,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      setCode('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminFetch(`/admin/coupons/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'coupons'] }),
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold uppercase">Coupons</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
        className="flex flex-wrap gap-3 border border-subtle bg-surface p-4"
      >
        <input
          required
          placeholder="COUPON CODE"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="border border-subtle bg-void px-3 py-2 text-xs uppercase"
        />
        <input
          required
          type="number"
          placeholder="% OFF"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-28 border border-subtle bg-void px-3 py-2 text-xs"
        />
        <button type="submit" className="bg-acid px-4 py-2 font-display text-xs font-bold text-void">
          Add Percent Coupon
        </button>
      </form>

      <div className="overflow-x-auto border border-subtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-subtle text-muted uppercase">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Discount</th>
              <th className="p-3">Min Cart</th>
              <th className="p-3">Used</th>
              <th className="p-3 text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {coupons?.map((c) => (
              <tr key={c.id} className="hover:bg-elevated">
                <td className="p-3 font-mono font-bold text-acid">{c.code}</td>
                <td className="p-3">{c.type === 'PERCENT' ? `${c.value}%` : formatInr(c.value)}</td>
                <td className="p-3">{formatInr(c.minCartPaise)}</td>
                <td className="p-3">{c.usedCount}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(c.id)}
                    className="text-danger hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
