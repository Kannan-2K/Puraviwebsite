import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BRAND_CONFIG } from '@puravi/shared';
import { AuthPanel } from '../components/auth/AuthPanel';
import { useAuthStore } from '../stores/auth.store';

export function LoginPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    document.title = `Sign In | ${BRAND_CONFIG.name}`;
    if (user) navigate('/account');
  }, [user, navigate]);

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-2 font-display text-3xl font-bold uppercase tracking-tight">Sign In</h1>
      <p className="mb-6 text-sm text-muted">
        Access your {BRAND_CONFIG.name} orders, saved addresses, and faster checkout.
      </p>
      <AuthPanel onAuthenticated={() => navigate('/account')} />
    </div>
  );
}
