import type { ApiResponse, ApiSuccessResponse } from '@puravi/shared';
import { useAdminAuthStore, type AdminProfile } from '../stores/admin-auth.store';

export const ADMIN_API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';

function getCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2] ?? '') : undefined;
}

export async function ensureAdminCsrf(): Promise<string> {
  const existing = getCookie('puravi_csrf');
  if (existing) return existing;
  const res = await fetch(`${ADMIN_API_BASE}/admin/auth/csrf`, { credentials: 'include' });
  const json = (await res.json()) as ApiResponse<{ csrfToken: string }>;
  if (!json.success) throw new Error('Failed to get CSRF token');
  return json.data.csrfToken;
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true,
): Promise<ApiSuccessResponse<T>> {
  const { accessToken, setSession, clearSession } = useAdminAuthStore.getState();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${ADMIN_API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && retryOnAuth && accessToken) {
    try {
      const csrf = await ensureAdminCsrf();
      const refreshRes = await fetch(`${ADMIN_API_BASE}/admin/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'x-csrf-token': csrf },
      });
      if (refreshRes.ok) {
        const json = (await refreshRes.json()) as ApiResponse<{
          accessToken: string;
          admin: AdminProfile;
        }>;
        if (json.success) {
          setSession(json.data.accessToken, json.data.admin);
          return adminFetch<T>(path, options, false);
        }
      }
    } catch {
      clearSession();
    }
    clearSession();
  }

  const data = (await res.json()) as ApiResponse<T>;
  if (!data.success) {
    throw new Error(data.error.message);
  }
  return data;
}

export function formatInr(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}
