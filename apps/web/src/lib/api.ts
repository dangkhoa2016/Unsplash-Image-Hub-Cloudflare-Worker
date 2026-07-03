/**
 * Minimal typed API client.
 *
 *  - Reads base URL from `import.meta.env.VITE_API_BASE` (empty → same origin
 *    in dev through Vite proxy).
 *  - Persists access + refresh tokens in localStorage (in-memory would force
 *    a re-login on every refresh; SWEET spot for now is localStorage — swap
 *    for httpOnly cookies when adding Workers' Set-Cookie support).
 *  - On 401 it tries one silent refresh and retries the original request.
 */
import { persistLocale } from '@/i18n';

const STORAGE_KEY_ACCESS = 'cf-worker:access';
const STORAGE_KEY_REFRESH = 'cf-worker:refresh';

const baseUrl = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

const getAccess = () => localStorage.getItem(STORAGE_KEY_ACCESS) ?? '';
const getRefresh = () => localStorage.getItem(STORAGE_KEY_REFRESH) ?? '';
const setTokens = (a: string, r: string) => {
  localStorage.setItem(STORAGE_KEY_ACCESS, a);
  localStorage.setItem(STORAGE_KEY_REFRESH, r);
};
const clearTokens = () => {
  localStorage.removeItem(STORAGE_KEY_ACCESS);
  localStorage.removeItem(STORAGE_KEY_REFRESH);
};

interface RequestOpts extends Omit<RequestInit, 'body'> {
  json?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** do not retry on 401 (used by the refresh call itself) */
  skipAuthRetry?: boolean;
}

const buildUrl = (path: string, query?: RequestOpts['query']) => {
  const qs = query
    ? '?' +
      Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&')
    : '';
  return `${baseUrl}${path}${qs}`;
};

async function raw(path: string, opts: RequestOpts = {}): Promise<Response> {
  const headers = new Headers(opts.headers);
  headers.set('Accept', 'application/json');
  if (opts.json !== undefined) headers.set('Content-Type', 'application/json');

  const access = getAccess();
  if (access && !path.startsWith('/api/auth/')) {
    headers.set('Authorization', `Bearer ${access}`);
  }

  const url = buildUrl(path, opts.query);
  const fetchOpts: RequestInit = {
    ...opts,
    headers,
    body: opts.json !== undefined ? JSON.stringify(opts.json) : (opts as RequestInit).body,
  };
  return fetch(url, fetchOpts);
}

async function request<T = unknown>(path: string, opts: RequestOpts = {}): Promise<T> {
  // Try once…
  let res = await raw(path, opts);
  // Decode Accept-Language from current i18n locale for nicer server errors.
  if (!opts.skipAuthRetry && res.status === 401 && getRefresh()) {
    const refreshed = await tryRefresh().catch(() => null);
    if (refreshed) res = await raw(path, opts);
  }
  if (!res.ok) {
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      /* ignore */
    }
    const code = body?.error?.code ?? 'http_error';
    const msg = body?.error?.message ?? `request failed (${res.status})`;
    if (res.status === 401) clearTokens();
    throw new ApiError(res.status, code, msg, body?.error?.details);
  }
  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) {
    const body = await res.json();
    return ('data' in body ? body.data : body) as T;
  }
  return (await res.text()) as unknown as T;
}

async function tryRefresh(): Promise<boolean> {
  const refresh = getRefresh();
  if (!refresh) return false;
  try {
    const res = await raw('/api/auth/refresh', {
      method: 'POST',
      json: { refresh_token: refresh },
      skipAuthRetry: true,
    });
    if (!res.ok) {
      clearTokens();
      return false;
    }
    const body = await res.json();
    setTokens(body.data.access_token, body.data.refresh_token);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

/* ---------- typed wrappers ---------- */

export const api = {
  health: () => request<{ status: string; env: string }>('/api/health'),

  auth: {
    me: () => request<{ id: number; username: string; role: 'admin' | 'user' }>('/api/auth/me'),
    login: (username: string, password: string) =>
      request<{ access_token: string; refresh_token: string; expires_in: number }>(
        '/api/auth/login',
        { method: 'POST', json: { username, password } }
      ),
    logout: (revokeAll = true) =>
      request<{ revoked: boolean }>('/api/auth/logout', {
        method: 'POST',
        json: revokeAll ? {} : { refresh_token: getRefresh() },
      }),
  },

  images: {
    list: (query: Record<string, string | number | boolean | undefined>) =>
      request<{ items: any[]; total: number; page: number; page_size: number }>('/api/images', {
        query,
      }),
    exportUrl: (format: 'txt' | 'csv' | 'json', query: Record<string, string | undefined>) => {
      return (
        `${baseUrl}/api/images/export?format=${format}&` +
        Object.entries(query)
          .filter(([, v]) => v)
          .map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
          .join('&')
      );
    },
    create: (input: Record<string, unknown>) =>
      request('/api/images', { method: 'POST', json: input }),
    update: (id: string, input: Record<string, unknown>) =>
      request(`/api/images/${id}`, { method: 'PATCH', json: input }),
    remove: (id: string) => request<{ deleted: string }>(`/api/images/${id}`, { method: 'DELETE' }),
  },

  settings: {
    list: () => request<{ items: any[] }>('/api/settings'),
    get: (key: string) => request<any>(`/api/settings/keys/${key}`),
    update: (key: string, value: Record<string, unknown>, description?: string) =>
      request<any>(`/api/settings/keys/${key}`, {
        method: 'PUT',
        json: { value, description },
      }),
  },
};

export {
  ApiError,
  setTokens,
  clearTokens,
  getAccess,
  getRefresh,
  persistLocale as _unused_to_keep_tree,
};
