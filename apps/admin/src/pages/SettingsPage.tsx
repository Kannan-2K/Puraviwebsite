import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from '../lib/api';

interface StoreSettingsDto {
  storeName: string;
  supportEmail: string;
  flatShippingPaise: number;
  freeShippingThresholdPaise: number;
  gstPercent: number;
}

export function SettingsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => (await adminFetch<StoreSettingsDto>('/admin/settings')).data,
  });

  const [gstPercent, setGstPercent] = useState(12);
  const [flatShippingInr, setFlatShippingInr] = useState(99);

  useEffect(() => {
    if (data) {
      setGstPercent(data.gstPercent);
      setFlatShippingInr(Math.round(data.flatShippingPaise / 100));
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: () =>
      adminFetch('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ gstPercent, flatShippingPaise: flatShippingInr * 100 }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'settings'] }),
  });

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-display text-2xl font-bold uppercase">Store Settings</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateMutation.mutate();
        }}
        className="space-y-4 border border-subtle bg-surface p-6 text-sm"
      >
        <div>
          <label className="block text-xs uppercase text-muted">Flat Shipping Fee (INR)</label>
          <input
            type="number"
            min={0}
            value={flatShippingInr}
            onChange={(e) => setFlatShippingInr(Number(e.target.value))}
            className="mt-1 w-32 border border-subtle bg-void px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs uppercase text-muted">GST Percentage (%)</label>
          <input
            type="number"
            min={0}
            max={28}
            value={gstPercent}
            onChange={(e) => setGstPercent(Number(e.target.value))}
            className="mt-1 w-32 border border-subtle bg-void px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          className="bg-acid px-5 py-2 font-display text-xs font-bold uppercase text-void"
        >
          Save Settings
        </button>
      </form>
    </div>
  );
}
