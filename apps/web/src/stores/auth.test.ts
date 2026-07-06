import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useAuthStore } from './auth';

const { mockMe, mockLogin, mockLogout, mockSetTokens, mockClearTokens } = vi.hoisted(() => ({
  mockMe: vi.fn(),
  mockLogin: vi.fn(),
  mockLogout: vi.fn(),
  mockSetTokens: vi.fn(),
  mockClearTokens: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  api: {
    auth: {
      me: mockMe,
      login: mockLogin,
      logout: mockLogout,
    },
  },
  setTokens: mockSetTokens,
  clearTokens: mockClearTokens,
}));

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('has initial state with user null and initialized false', () => {
    const store = useAuthStore();
    expect(store.user).toBeNull();
    expect(store.initialized).toBe(false);
  });

  it('isAuthenticated getter returns false initially', () => {
    const store = useAuthStore();
    expect(store.isAuthenticated).toBe(false);
  });

  it('isAdmin getter returns false initially', () => {
    const store = useAuthStore();
    expect(store.isAdmin).toBe(false);
  });

  it('login calls api.auth.login and setTokens and fetchUser', async () => {
    const user = { id: '1', email: 'a@b.com', username: 'a', role: 'user' };
    mockLogin.mockResolvedValue({ accessToken: 'at', refreshToken: 'rt' });
    mockMe.mockResolvedValue(user);

    const store = useAuthStore();
    await store.login('a', 'p');

    expect(mockLogin).toHaveBeenCalledWith('a', 'p');
    expect(mockSetTokens).toHaveBeenCalledWith('at', 'rt');
    expect(mockMe).toHaveBeenCalled();
    expect(store.user).toEqual(user);
  });

  it('fetchUser sets user from api.auth.me response', async () => {
    const user = { id: '2', email: 'c@d.com', username: 'c', role: 'admin' };
    mockMe.mockResolvedValue(user);

    const store = useAuthStore();
    await store.fetchUser();

    expect(store.user).toEqual(user);
  });

  it('restore sets initialized and fetches user', async () => {
    const user = { id: '3', email: 'e@f.com', username: 'e', role: 'viewer' };
    mockMe.mockResolvedValue(user);

    const store = useAuthStore();
    await store.restore();

    expect(store.initialized).toBe(true);
    expect(store.user).toEqual(user);
  });

  it('restore skips if already initialized', async () => {
    const store = useAuthStore();
    store.initialized = true;
    mockMe.mockResolvedValue({ id: '4', email: 'g@h.com', username: 'g', role: 'user' });

    await store.restore();

    expect(mockMe).not.toHaveBeenCalled();
    expect(store.initialized).toBe(true);
  });

  it('restore handles error by clearing user', async () => {
    mockMe.mockRejectedValue(new Error('fail'));

    const store = useAuthStore();
    await store.restore();

    expect(store.initialized).toBe(true);
    expect(store.user).toBeNull();
  });

  it('logout clears user and tokens', async () => {
    mockLogout.mockResolvedValue({ revoked: true });
    const store = useAuthStore();
    store.user = { id: '5', email: 'i@j.com', username: 'i', role: 'user' };

    await store.logout();

    expect(mockLogout).toHaveBeenCalled();
    expect(mockClearTokens).toHaveBeenCalled();
    expect(store.user).toBeNull();
  });

  it('logout ignores api error', async () => {
    mockLogout.mockRejectedValue(new Error('server down'));
    const store = useAuthStore();
    store.user = { id: '6', email: 'k@l.com', username: 'k', role: 'user' };

    await store.logout();

    expect(mockClearTokens).toHaveBeenCalled();
    expect(store.user).toBeNull();
  });

  it('isAuthenticated getter returns true when user is set', () => {
    const store = useAuthStore();
    store.user = { id: '7', email: 'm@n.com', username: 'm', role: 'user' };
    expect(store.isAuthenticated).toBe(true);
  });

  it('isAdmin getter returns true when user role is admin', () => {
    const store = useAuthStore();
    store.user = { id: '8', email: 'o@p.com', username: 'o', role: 'admin' };
    expect(store.isAdmin).toBe(true);
  });

  it('isAdmin getter returns false for non-admin roles', () => {
    const store = useAuthStore();
    store.user = { id: '9', email: 'q@r.com', username: 'q', role: 'user' };
    expect(store.isAdmin).toBe(false);
  });
});
