import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BRAND_CONFIG } from '@puravi/shared';
import { adminFetch } from '../lib/api';
import { useAdminAuthStore, type AdminProfile } from '../stores/admin-auth.store';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const setSession = useAdminAuthStore((s) => s.setSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (!challengeToken) {
        const res = await adminFetch<
          | { requires2fa: true; challengeToken: string }
          | { requires2fa: false; accessToken: string; admin: AdminProfile }
        >('/admin/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });

        if (res.data.requires2fa) {
          setChallengeToken(res.data.challengeToken);
        } else {
          setSession(res.data.accessToken, res.data.admin);
          navigate('/');
        }
      } else {
        const res = await adminFetch<{ accessToken: string; admin: AdminProfile }>(
          '/admin/auth/2fa/verify',
          {
            method: 'POST',
            body: JSON.stringify({ challengeToken, code: totpCode }),
          },
        );
        setSession(res.data.accessToken, res.data.admin);
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-void p-4">
      <div className="w-full max-w-sm border border-subtle bg-surface p-6">
        <h1 className="font-display text-2xl font-bold uppercase text-acid">
          {BRAND_CONFIG.name} ADMIN
        </h1>
        <p className="mt-1 text-xs text-muted">Authorized personnel only</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {!challengeToken ? (
            <>
              <div>
                <label className="block text-xs uppercase text-muted">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full border border-subtle bg-void px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-muted">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full border border-subtle bg-void px-3 py-2 text-sm text-ink"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs uppercase text-muted">6-Digit 2FA Code</label>
              <input
                type="text"
                required
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="mt-1 w-full border border-subtle bg-void px-3 py-2 text-sm text-ink"
              />
            </div>
          )}

          {error && <p className="text-xs text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-acid py-2.5 font-display text-sm font-bold uppercase text-void hover:bg-lime-300 disabled:opacity-50"
          >
            {loading ? 'Verifying...' : challengeToken ? 'Verify 2FA' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
