import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRouter, createWebHistory } from 'vue-router';

const { mockUseAuthStore } = vi.hoisted(() => ({
  mockUseAuthStore: vi.fn(),
}));

vi.mock('@/stores/auth', () => ({
  useAuthStore: mockUseAuthStore,
}));

function setupRouter() {
  const r = createRouter({
    history: createWebHistory(),
    routes: [
      {
        path: '/login',
        name: 'login',
        meta: { public: true },
        component: { template: '<div>login</div>' } as any,
      },
      {
        path: '/dashboard',
        name: 'dashboard',
        component: { template: '<div>dashboard</div>' } as any,
      },
      { path: '/images', name: 'images', component: { template: '<div>images</div>' } as any },
      {
        path: '/settings',
        name: 'settings',
        meta: { admin: true },
        component: { template: '<div>settings</div>' } as any,
      },
      {
        path: '/users',
        name: 'users',
        meta: { admin: true },
        component: { template: '<div>users</div>' } as any,
      },
    ],
  });

  r.beforeEach(async (to) => {
    const auth = mockUseAuthStore();
    if (!auth.initialized) await auth.restore();
    if (to.meta.public) return true;
    if (!auth.isAuthenticated) return { name: 'login', query: { next: to.fullPath } };
    if (to.meta.admin && !auth.isAdmin) return { name: 'dashboard' };
    return true;
  });

  return r;
}

describe('router navigation guard', () => {
  let auth: Record<string, any>;

  beforeEach(() => {
    vi.clearAllMocks();
    auth = {
      initialized: true,
      isAuthenticated: true,
      isAdmin: false,
      restore: vi.fn().mockResolvedValue(undefined),
    };
    mockUseAuthStore.mockReturnValue(auth);
  });

  it('allows access to public routes', async () => {
    const router = setupRouter();
    await router.push('/login');
    expect(router.currentRoute.value.name).toBe('login');
  });

  it('redirects unauthenticated users to login', async () => {
    auth.isAuthenticated = false;
    const router = setupRouter();

    await router.push('/dashboard').catch(() => {});
    expect(router.currentRoute.value.name).toBe('login');
    expect(router.currentRoute.value.query.next).toBe('/dashboard');
  });

  it('redirects non-admin users from admin routes', async () => {
    auth.isAuthenticated = true;
    auth.isAdmin = false;
    const router = setupRouter();

    await router.push('/settings').catch(() => {});
    expect(router.currentRoute.value.name).toBe('dashboard');
  });

  it('allows authenticated users to access protected routes', async () => {
    auth.isAuthenticated = true;
    const router = setupRouter();

    await router.push('/dashboard').catch(() => {});
    expect(router.currentRoute.value.name).toBe('dashboard');
  });

  it('allows admin users to access admin routes', async () => {
    auth.isAuthenticated = true;
    auth.isAdmin = true;
    const router = setupRouter();

    await router.push('/settings').catch(() => {});
    expect(router.currentRoute.value.name).toBe('settings');
  });

  it('calls auth.restore when not initialized', async () => {
    auth.initialized = false;
    const router = setupRouter();

    await router.push('/dashboard').catch(() => {});

    expect(auth.restore).toHaveBeenCalled();
  });

  it('redirects to login even after restore for unauthenticated users', async () => {
    auth.initialized = false;
    auth.isAuthenticated = false;
    auth.restore.mockResolvedValue(undefined);
    const router = setupRouter();

    await router.push('/dashboard').catch(() => {});

    expect(auth.restore).toHaveBeenCalled();
    expect(router.currentRoute.value.name).toBe('login');
  });

  it('imports real router module with all routes', async () => {
    const mod = await import('./index');
    const r = mod.router;
    expect(r).toBeDefined();
    expect(r.hasRoute('login')).toBe(true);
    expect(r.hasRoute('dashboard')).toBe(true);
    expect(r.hasRoute('images')).toBe(true);
    expect(r.hasRoute('image-detail')).toBe(true);
    expect(r.hasRoute('settings')).toBe(true);
    expect(r.hasRoute('bulk-download')).toBe(true);
    expect(r.hasRoute('users')).toBe(true);
  });

  it('preserves next query param in login redirect', async () => {
    auth.isAuthenticated = false;
    const router = setupRouter();

    await router.push({ name: 'images', query: { q: 'test' } }).catch(() => {});
    expect(router.currentRoute.value.query.next).toBe('/images?q=test');
  });

  async function withRealRouter(fn: (r: import('vue-router').Router) => Promise<void>) {
    const mod = await import('./index');
    const r = mod.router;
    await r.push('/login').catch(() => {});
    await fn(r);
  }

  it('real router beforeEach guard redirects unauthenticated users', async () => {
    await withRealRouter(async (r) => {
      auth.isAuthenticated = false;
      await r.push('/dashboard').catch(() => {});
      expect(r.currentRoute.value.name).toBe('login');
      expect(r.currentRoute.value.query.next).toBe('/dashboard');
    });
  });

  it('real router beforeEach guard redirects non-admin from admin routes', async () => {
    await withRealRouter(async (r) => {
      auth.isAuthenticated = true;
      auth.isAdmin = false;
      await r.push('/settings').catch(() => {});
      expect(r.currentRoute.value.name).toBe('dashboard');
    });
  });

  it('real router beforeEach guard allows authenticated users', async () => {
    await withRealRouter(async (r) => {
      auth.isAuthenticated = true;
      auth.isAdmin = false;
      await r.push('/dashboard').catch(() => {});
      expect(r.currentRoute.value.name).toBe('dashboard');
    });
  });

  it('real router beforeEach guard calls restore when not initialized', async () => {
    await withRealRouter(async (r) => {
      auth.initialized = false;
      auth.isAuthenticated = true;
      auth.restore = vi.fn().mockResolvedValue(undefined);
      mockUseAuthStore.mockReturnValue(auth);
      await r.push('/dashboard').catch(() => {});
      expect(auth.restore).toHaveBeenCalled();
    });
  });

  it('triggers lazy component imports on admin routes', async () => {
    const mod = await import('./index');
    const r = mod.router;
    auth.isAuthenticated = true;
    auth.isAdmin = true;
    mockUseAuthStore.mockReturnValue(auth);

    await r.push('/login').catch(() => {});
    expect(r.currentRoute.value.name).toBe('login');

    await r.push('/images/test-123').catch(() => {});
    expect(r.currentRoute.value.name).toBe('image-detail');

    await r.push('/dashboard').catch(() => {});
    expect(r.currentRoute.value.name).toBe('dashboard');

    await r.push('/images').catch(() => {});
    expect(r.currentRoute.value.name).toBe('images');

    await r.push('/bulk-download').catch(() => {});
    expect(r.currentRoute.value.name).toBe('bulk-download');

    await r.push('/settings').catch(() => {});
    expect(r.currentRoute.value.name).toBe('settings');

    await r.push('/users').catch(() => {});
    expect(r.currentRoute.value.name).toBe('users');
  });
});
