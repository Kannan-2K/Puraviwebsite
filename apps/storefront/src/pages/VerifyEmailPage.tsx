import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { BRAND_CONFIG } from '@puravi/shared';
import { Button } from '../components/ui/Button';
import { apiFetch } from '../lib/api';
import { useAuthStore, type CustomerUser } from '../stores/auth.store';
import { useCartStore } from '../stores/cart.store';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Confirming your email address...');
  const setSession = useAuthStore((s) => s.setSession);
  const items = useCartStore((s) => s.items);

  useEffect(() => {
    document.title = `Confirm Email | ${BRAND_CONFIG.name}`;
    if (!token) {
      setStatus('error');
      setMessage('Missing confirmation token.');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch<{ accessToken: string; user: CustomerUser }>(
          '/store/auth/verify-email',
          { method: 'POST', body: JSON.stringify({ token }) },
        );
        if (cancelled) return;
        setSession(res.data.accessToken, res.data.user);
        if (items.length > 0) {
          try {
            await apiFetch('/store/account/cart/merge', {
              method: 'POST',
              body: JSON.stringify({ items }),
            });
          } catch {
            // Non-fatal
          }
        }
        setStatus('success');
        setMessage('Your email is confirmed and you are now signed in.');
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Confirmation link is invalid or expired.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, setSession, items]);

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      {status === 'verifying' && (
        <p className="font-display text-xl font-bold uppercase text-muted">{message}</p>
      )}

      {status === 'success' && (
        <>
          <CheckCircle2 className="mx-auto h-14 w-14 text-acid" />
          <h1 className="mt-4 font-display text-3xl font-bold uppercase">Email Confirmed</h1>
          <p className="mt-2 text-sm text-muted">{message}</p>
          <div className="mt-6 flex justify-center gap-3">
            {items.length > 0 && (
              <Link to="/checkout">
                <Button>Continue to Checkout</Button>
              </Link>
            )}
            <Link to="/account">
              <Button variant="secondary">My Account</Button>
            </Link>
          </div>
        </>
      )}

      {status === 'error' && (
        <>
          <XCircle className="mx-auto h-14 w-14 text-danger" />
          <h1 className="mt-4 font-display text-3xl font-bold uppercase">Confirmation Failed</h1>
          <p className="mt-2 text-sm text-muted">{message}</p>
          <Link to="/login" className="mt-6 inline-block">
            <Button>Back to Sign In</Button>
          </Link>
        </>
      )}
    </div>
  );
}
