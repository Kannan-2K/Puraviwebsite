import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from '../lib/api';

interface InventoryRow {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  lowStockThreshold: number;
  product: { name: string };
}

export function InventoryPage() {
  const qc = useQueryClient();
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const { data: variants } = useQuery({
    queryKey: ['admin', 'inventory', lowStockOnly],
    queryFn: async () =>
      (await adminFetch<InventoryRow[]>(`/admin/inventory?lowStockOnly=${lowStockOnly}`)).data,
  });

  const adjustMutation = useMutation({
    mutationFn: (payload: { variantId: string; delta: number; note: string }) =>
      adminFetch('/admin/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'inventory'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold uppercase">Inventory</h1>
        <label className="flex items-center gap-2 text-xs uppercase">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          Low Stock Only
        </label>
      </div>

      <div className="overflow-x-auto border border-subtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-subtle text-muted uppercase">
            <tr>
              <th className="p-3">SKU</th>
              <th className="p-3">Product</th>
              <th className="p-3">Variant</th>
              <th className="p-3">Stock</th>
              <th className="p-3 text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {variants?.map((v) => (
              <tr key={v.id} className="hover:bg-elevated">
                <td className="p-3 font-mono">{v.sku}</td>
                <td className="p-3 font-semibold">{v.product.name}</td>
                <td className="p-3 text-muted">
                  {v.size} / {v.color}
                </td>
                <td className={`p-3 font-bold ${v.stock <= v.lowStockThreshold ? 'text-danger' : 'text-acid'}`}>
                  {v.stock}
                </td>
                <td className="p-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() =>
                      adjustMutation.mutate({ variantId: v.id, delta: 5, note: 'Restock +5' })
                    }
                    className="border border-subtle px-2 py-1 hover:border-acid"
                  >
                    +5
                  </button>
                  <button
                    type="button"
                    disabled={v.stock === 0}
                    onClick={() =>
                      adjustMutation.mutate({ variantId: v.id, delta: -1, note: 'Manual -1' })
                    }
                    className="border border-subtle px-2 py-1 hover:border-danger disabled:opacity-30"
                  >
                    -1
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
