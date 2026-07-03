/**
 * Auth store. Stores user info; tokens live in localStorage (see lib/api.ts).
 *
 * Lifecycle:
 *   - On app boot we call `restore()` which attempts a silent refresh.
 *   - Login then `fetchUser()` so we can show the role.
 *   - Logout also revokes the refresh token server-side.
 */
import { defineStore } from 'pinia';
import { api, clearTokens } from '@/lib/api';

interface User {
  id: number;
  username: string;
  role: 'admin' | 'user';
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    initialized: false,
  }),
  getters: {
    isAuthenticated: (s) => !!s.user,
    isAdmin: (s) => s.user?.role === 'admin',
  },
  actions: {
    async login(username: string, password: string) {
      const pair = await api.auth.login(username, password);
      localStorage.setItem('cf-worker:access', pair.access_token);
      localStorage.setItem('cf-worker:refresh', pair.refresh_token);
      await this.fetchUser();
    },
    async fetchUser() {
      this.user = await api.auth.me();
    },
    async restore() {
      if (this.initialized) return;
      this.initialized = true;
      try {
        await this.fetchUser();
      } catch {
        this.user = null;
      }
    },
    async logout() {
      try {
        await api.auth.logout(true);
      } catch {
        /* ignore */
      }
      clearTokens();
      this.user = null;
    },
  },
});
