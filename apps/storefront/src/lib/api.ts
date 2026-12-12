import type { ApiResponse, ApiSuccessResponse } from '@puravi/shared';
import { useAuthStore, type CustomerUser } from '../stores/auth.store';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';

function getCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2] ?? '') : undefined;
}

export async function ensureCsrfToken(): Promise<string> {
  const existing = getCookie('puravi_csrf');
  if (existing) return existing;
  const res = await fetch(`${API_BASE}/store/auth/csrf`, { credentials: 'include' });
  const json = (await res.json()) as ApiResponse<{ csrfToken: string }>;
  if (!json.success) throw new Error('Failed to obtain CSRF token');
  return json.data.csrfToken;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true,
): Promise<ApiSuccessResponse<T>> {
  const { accessToken, setSession, clearSession } = useAuthStore.getState();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && retryOnAuth && accessToken) {
    try {
      const csrf = await ensureCsrfToken();
      const refreshRes = await fetch(`${API_BASE}/store/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'x-csrf-token': csrf },
      });
      if (refreshRes.ok) {
        const refreshJson = (await refreshRes.json()) as ApiResponse<{
          accessToken: string;
          user: CustomerUser;
        }>;
        if (refreshJson.success) {
          setSession(refreshJson.data.accessToken, refreshJson.data.user);
          return apiFetch<T>(path, options, false);
        }
      }
    } catch {
      clearSession();
    }
    clearSession();
  }

  const data = (await res.json()) as ApiResponse<T>;
  if (!data.success) {
    throw new ApiClientError(res.status, data.error.code, data.error.message);
  }
  return data;
}
