import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Boxes,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  Shirt,
  Tag,
  Users,
} from 'lucide-react';
import { BRAND_CONFIG } from '@puravi/shared';
import { adminFetch, ensureAdminCsrf } from '../../lib/api';
import { useAdminAuthStore } from '../../stores/admin-auth.store';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Shirt },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/orders', label: 'Orders', icon: Package },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/coupons', label: 'Coupons', icon: Tag },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, clearSession } = useAdminAuthStore();

  useEffect(() => {
    if (!admin) {
      navigate('/login');
      return;
    }

    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        clearSession();
        navigate('/login');
      }, IDLE_TIMEOUT_MS);
    };

    const events = ['mousemove', 'keydown', 'click'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [admin, clearSession, navigate]);

  const handleLogout = async () => {
    try {
      const csrf = await ensureAdminCsrf();
      await adminFetch('/admin/auth/logout', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
      });
    } finally {
      clearSession();
      navigate('/login');
    }
  };

  if (!admin) return null;

  return (
    <div className="flex min-h-screen bg-void text-ink">
      <aside className="flex w-60 shrink-0 flex-col border-r border-subtle bg-surface">
        <div className="border-b border-subtle px-5 py-4">
          <p className="font-display text-lg font-bold tracking-tight text-acid">
            {BRAND_CONFIG.name} ADMIN
          </p>
          <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">
            {admin.role} · {admin.name}
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  active ? 'bg-acid text-void' : 'text-muted hover:bg-elevated hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-subtle p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-danger hover:bg-elevated"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
