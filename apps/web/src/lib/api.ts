const STORAGE_KEY_ACCESS = 'cf-worker:access';
const STORAGE_KEY_REFRESH = 'cf-worker:refresh';
const API_PREFIX = '/api/v1';

const baseUrl = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

export class ApiError extends Error {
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
export const setTokens = (a: string, r: string) => {
  localStorage.setItem(STORAGE_KEY_ACCESS, a);
  localStorage.setItem(STORAGE_KEY_REFRESH, r);
};
export const clearTokens = () => {
  localStorage.removeItem(STORAGE_KEY_ACCESS);
  localStorage.removeItem(STORAGE_KEY_REFRESH);
};

interface RequestOpts extends Omit<RequestInit, 'body'> {
  json?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  skipAuthRetry?: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    username: string;
    role: 'admin' | 'user' | 'viewer';
  };
}

export interface UserPublic {
  id: string;
  email: string;
  username: string;
  role: 'admin' | 'user' | 'viewer';
  createdAt: number;
  updatedAt: number;
}

export interface ImageListItem {
  id: string;
  imageId: string;
  filename: string;
  title: string | null;
  description: string | null;
  width: number | null;
  height: number | null;
  resolution: string | null;
  mimeType: string | null;
  license:
    'CC0' | 'CC-BY' | 'CC-BY-SA' | 'CC-BY-NC' | 'Royalty-Free' | 'Editorial' | 'Other' | null;
  photographer: string | null;
  sourceUrl: string;
  storageKey: string | null;
  checksumSha256: string | null;
  sizeBytes: number | null;
  status: 'active' | 'archived' | 'pending';
  createdAt: number;
  updatedAt: number;
  tags: string[];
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
  if (access) {
    headers.set('Authorization', `Bearer ${access}`);
  }

  const fetchOpts: RequestInit = {
    ...opts,
    headers,
    body: opts.json !== undefined ? JSON.stringify(opts.json) : undefined,
  };
  return fetch(buildUrl(path, opts.query), fetchOpts);
}

async function request<T = unknown>(path: string, opts: RequestOpts = {}): Promise<T> {
  let res = await raw(path, opts);
  if (!opts.skipAuthRetry && res.status === 401 && getRefresh()) {
    const refreshed = await tryRefresh().catch(() => null);
    if (refreshed) res = await raw(path, opts);
  }
  if (!res.ok) {
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      // best-effort parse
    }
    const errors = body?.errors as string[] | undefined;
    const code = errors?.[0] ?? 'http_error';
    const msg = body?.message ?? `request failed (${res.status})`;
    if (res.status === 401) clearTokens();
    throw new ApiError(res.status, code, msg, body?.details);
  }
  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) {
    const body = await res.json();
    return (body.data ?? body) as T;
  }
  return (await res.text()) as unknown as T;
}

async function tryRefresh(): Promise<boolean> {
  const refresh = getRefresh();
  try {
    const res = await raw(`${API_PREFIX}/auth/refresh`, {
      method: 'POST',
      json: { refreshToken: refresh },
      skipAuthRetry: true,
    });
    if (!res.ok) {
      clearTokens();
      return false;
    }
    const body = await res.json();
    setTokens(body.data.accessToken, body.data.refreshToken);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

export const api = {
  auth: {
    me: () => request<UserPublic>(`${API_PREFIX}/auth/me`),
    login: (email: string, password: string) =>
      request<LoginResult>(`${API_PREFIX}/auth/login`, {
        method: 'POST',
        json: { email, password },
      }),
    logout: () => request<{ revoked: boolean }>(`${API_PREFIX}/auth/logout`, { method: 'POST' }),
  },

  images: {
    list: (query: Record<string, string | number | boolean | undefined>) =>
      request<{ items: ImageListItem[]; pagination: PaginationMeta }>(`${API_PREFIX}/images`, {
        query,
      }),
    get: (id: string) => request<ImageListItem>(`${API_PREFIX}/images/${id}`),
    create: (input: Record<string, unknown>) =>
      request<ImageListItem>(`${API_PREFIX}/images`, { method: 'POST', json: input }),
    update: (id: string, input: Record<string, unknown>) =>
      request<ImageListItem>(`${API_PREFIX}/images/${id}`, { method: 'PATCH', json: input }),
    remove: (id: string) =>
      request<{ deleted: boolean }>(`${API_PREFIX}/images/${id}`, { method: 'DELETE' }),
  },

  settings: {
    list: (admin?: boolean) =>
      request<{
        items: Array<{
          key: string;
          value: string;
          type: 'string' | 'number' | 'boolean' | 'json';
          description: string | null;
          isPublic: boolean;
          updatedBy: string | null;
          updatedAt: number;
        }>;
      }>(`${API_PREFIX}/settings`, { query: admin ? { admin: 'true' } : undefined }),
    update: (body: Record<string, unknown>) =>
      request<any>(`${API_PREFIX}/settings`, { method: 'PATCH', json: body }),
  },

  users: {
    list: () => request<UserPublic[]>(`${API_PREFIX}/users`),
    get: (id: string) => request<UserPublic>(`${API_PREFIX}/users/${id}`),
    create: (input: { email: string; username: string; password: string; role: string }) =>
      request<UserPublic>(`${API_PREFIX}/users`, { method: 'POST', json: input }),
    update: (id: string, input: { email?: string; username?: string; role?: string }) =>
      request<UserPublic>(`${API_PREFIX}/users/${id}`, { method: 'PATCH', json: input }),
    remove: (id: string) =>
      request<{ deleted: boolean }>(`${API_PREFIX}/users/${id}`, { method: 'DELETE' }),
  },

  export: {
    download: (query: Record<string, string | number | boolean | undefined>) =>
      request<string>(`${API_PREFIX}/export`, { query }),
  },
};
