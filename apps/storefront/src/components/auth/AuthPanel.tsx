import { useState } from 'react';
import { ApiClientError, apiFetch } from '../../lib/api';
import { useAuthStore, type CustomerUser } from '../../stores/auth.store';
import { useCartStore } from '../../stores/cart.store';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface AuthPanelProps {
  onAuthenticated?: () => void;
}

export function AuthPanel({ onAuthenticated }: AuthPanelProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [verificationPendingEmail, setVerificationPendingEmail] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const items = useCartStore((s) => s.items);

  const finalizeSession = async (accessToken: string, user: CustomerUser) => {
    setSession(accessToken, user);
    if (items.length > 0) {
      try {
        await apiFetch('/store/account/cart/merge', {
          method: 'POST',
          body: JSON.stringify({ items }),
        });
      } catch {
        // Non-fatal; cart items remain in local state for checkout
      }
    }
    onAuthenticated?.();
  };

  const handleResendVerification = async () => {
    const targetEmail = verificationPendingEmail ?? email;
    if (!targetEmail) return;
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/store/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail }),
      });
      setInfoMessage(res.data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend confirmation link');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiFetch<{ accessToken: string; user: CustomerUser }>(
          '/store/auth/login',
          { method: 'POST', body: JSON.stringify({ email, password }) },
        );
        await finalizeSession(res.data.accessToken, res.data.user);
      } else if (mode === 'register') {
        const res = await apiFetch<{ requiresEmailVerification: boolean; message: string }>(
          '/store/auth/register',
          { method: 'POST', body: JSON.stringify({ name, email, password }) },
        );
        setVerificationPendingEmail(email);
        setInfoMessage(res.data.message);
      } else if (mode === 'otp' && !otpSent) {
        await apiFetch('/store/auth/otp/request', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setOtpSent(true);
      } else if (mode === 'otp' && otpSent) {
        const res = await apiFetch<{ accessToken: string; user: CustomerUser }>(
          '/store/auth/otp/verify',
          { method: 'POST', body: JSON.stringify({ email, code: otpCode }) },
        );
        await finalizeSession(res.data.accessToken, res.data.user);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'EMAIL_NOT_VERIFIED') {
        setVerificationPendingEmail(email);
      }
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-subtle bg-surface p-6">
      <div className="mb-6 flex border-b border-subtle">
        {(['login', 'register', 'otp'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setMode(tab);
              setError(null);
            }}
            className={`flex-1 pb-3 font-display text-xs font-bold uppercase tracking-wider ${
              mode === tab ? 'border-b-2 border-acid text-acid' : 'text-muted hover:text-ink'
            }`}
          >
            {tab === 'login' ? 'Password Login' : tab === 'register' ? 'Create Account' : 'Email OTP'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <Input
            id="auth-name"
            label="Full Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Sharma"
          />
        )}

        <Input
          id="auth-email"
          label="Email Address"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />

        {(mode === 'login' || mode === 'register') && (
          <Input
            id="auth-password"
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        )}

        {mode === 'otp' && otpSent && (
          <Input
            id="auth-otp"
            label="6-Digit OTP Code"
            required
            maxLength={6}
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value)}
            placeholder="123456"
          />
        )}

        {error && <p className="text-xs text-danger">{error}</p>}
        {infoMessage && <p className="text-xs text-acid">{infoMessage}</p>}

        {verificationPendingEmail && (
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={loading}
            className="text-xs text-acid underline hover:text-lime-300"
          >
            Resend confirmation email
          </button>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
                ? 'Create Account'
                : otpSent
                  ? 'Verify OTP & Continue'
                  : 'Send Login OTP'}
        </Button>
      </form>
    </div>
  );
}
