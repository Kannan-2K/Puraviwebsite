import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '@puravi/shared';
import { apiFetch } from '../../lib/api';
import { Button } from '../ui/Button';

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [cookieDismissed, setCookieDismissed] = useState(
    () => localStorage.getItem('puravi_cookie_ok') === '1',
  );

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/store/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setStatus('ok');
      setEmail('');
    } catch {
      setStatus('err');
    }
  };

  return (
    <footer className="border-t border-subtle bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="space-y-3 md:col-span-2">
          <p className="font-display text-2xl font-bold tracking-tighter text-acid">
            {BRAND_CONFIG.name}
          </p>
          <p className="max-w-sm text-sm text-muted">{BRAND_CONFIG.description}</p>
          <form onSubmit={handleSubscribe} className="flex max-w-sm gap-2 pt-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ENTER EMAIL FOR DROP ALERTS"
              aria-label="Newsletter email"
              className="flex-1 border border-subtle bg-void px-3 py-2 text-xs text-ink placeholder:text-muted focus:border-acid focus:outline-none"
            />
            <Button type="submit" size="sm">
              Join
            </Button>
          </form>
          {status === 'ok' && <p className="text-xs text-acid">You are on the drop list.</p>}
          {status === 'err' && <p className="text-xs text-danger">Enter a valid email address.</p>}
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-muted">
            Store
          </p>
          <ul className="space-y-1.5">
            <li>
              <Link to="/store" className="hover:text-acid">
                All Drops
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-acid">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-acid">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-acid">
                FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-muted">
            Legal & Help
          </p>
          <ul className="space-y-1.5">
            <li>
              <Link to="/shipping-returns" className="hover:text-acid">
                Shipping & Returns
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-acid">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-acid">
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-subtle px-4 py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.
      </div>

      {!cookieDismissed && (
        <div className="fixed bottom-4 right-4 z-40 max-w-sm border border-subtle bg-elevated p-4 shadow-2xl">
          <p className="text-xs text-muted">
            We use essential cookies for secure authentication and cart functionality. See our{' '}
            <Link to="/privacy" className="text-acid underline">
              Privacy Policy
            </Link>
            .
          </p>
          <Button
            size="sm"
            className="mt-3"
            onClick={() => {
              localStorage.setItem('puravi_cookie_ok', '1');
              setCookieDismissed(true);
            }}
          >
            Accept
          </Button>
        </div>
      )}
    </footer>
  );
}
