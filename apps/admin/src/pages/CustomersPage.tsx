import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from '../lib/api';

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isBlocked: boolean;
  _count: { orders: number };
}

export function CustomersPage() {
  const qc = useQueryClient();
  const { data: customers } = useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: async () => (await adminFetch<CustomerRow[]>('/admin/customers')).data,
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked }: { id: string; isBlocked: boolean }) =>
      adminFetch(`/admin/customers/${id}/block`, {
        method: 'PATCH',
        body: JSON.stringify({ isBlocked }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'customers'] }),
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold uppercase">Customers</h1>
      <div className="overflow-x-auto border border-subtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-subtle text-muted uppercase">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Orders</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            {customers?.map((c) => (
              <tr key={c.id} className="hover:bg-elevated">
                <td className="p-3 font-semibold">{c.name}</td>
                <td className="p-3">{c.email}</td>
                <td className="p-3">{c._count.orders}</td>
                <td className="p-3">{c.isBlocked ? 'BLOCKED' : 'ACTIVE'}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => blockMutation.mutate({ id: c.id, isBlocked: !c.isBlocked })}
                    className={c.isBlocked ? 'text-acid' : 'text-danger'}
                  >
                    {c.isBlocked ? 'Unblock' : 'Block'}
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
