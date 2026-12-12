import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminFetch, formatInr } from '../lib/api';

interface DashboardMetrics {
  todayRevenuePaise: number;
  weekRevenuePaise: number;
  monthRevenuePaise: number;
  totalOrders: number;
  aovPaise: number;
  topProducts: Array<{ id: string; name: string; salesCount: number; basePricePaise: number }>;
  lowStockVariants: Array<{ id: string; sku: string; stock: number; product: { name: string } }>;
  revenueChart: Array<{ date: string; revenueInr: number }>;
}

export function DashboardPage() {
  const { data } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => (await adminFetch<DashboardMetrics>('/admin/dashboard/metrics')).data,
  });

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-bold uppercase">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-subtle bg-surface p-5">
          <p className="text-xs uppercase text-muted">Today Revenue</p>
          <p className="mt-2 font-display text-2xl font-bold text-acid">
            {formatInr(data?.todayRevenuePaise ?? 0)}
          </p>
        </div>
        <div className="border border-subtle bg-surface p-5">
          <p className="text-xs uppercase text-muted">30-Day Revenue</p>
          <p className="mt-2 font-display text-2xl font-bold">
            {formatInr(data?.monthRevenuePaise ?? 0)}
          </p>
        </div>
        <div className="border border-subtle bg-surface p-5">
          <p className="text-xs uppercase text-muted">Total Orders</p>
          <p className="mt-2 font-display text-2xl font-bold">{data?.totalOrders ?? 0}</p>
        </div>
        <div className="border border-subtle bg-surface p-5">
          <p className="text-xs uppercase text-muted">Avg Order Value</p>
          <p className="mt-2 font-display text-2xl font-bold">{formatInr(data?.aovPaise ?? 0)}</p>
        </div>
      </div>

      <div className="border border-subtle bg-surface p-5">
        <h2 className="mb-4 font-display text-sm font-bold uppercase">7-Day Revenue (INR)</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.revenueChart ?? []}>
              <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
              <YAxis stroke="#A1A1AA" fontSize={11} />
              <Tooltip />
              <Bar dataKey="revenueInr" fill="#D9FF00" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-subtle bg-surface p-5">
          <h2 className="mb-3 font-display text-sm font-bold uppercase">Top Products</h2>
          <ul className="divide-y divide-subtle text-xs">
            {data?.topProducts.map((p) => (
              <li key={p.id} className="flex justify-between py-2.5">
                <span className="font-semibold">{p.name}</span>
                <span className="text-acid">{p.salesCount} sold</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-subtle bg-surface p-5">
          <h2 className="mb-3 font-display text-sm font-bold uppercase text-danger">
            Low Stock Alerts
          </h2>
          <ul className="divide-y divide-subtle text-xs">
            {data?.lowStockVariants.map((v) => (
              <li key={v.id} className="flex justify-between py-2.5">
                <span>
                  {v.product.name} ({v.sku})
                </span>
                <span className="font-bold text-danger">{v.stock} left</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
