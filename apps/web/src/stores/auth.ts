import { defineStore } from 'pinia';
import { api, setTokens, clearTokens } from '@/lib/api';

interface User {
  id: string;
  email: string;
  username: string;
  role: 'admin' | 'user' | 'viewer';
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
      setTokens(pair.accessToken, pair.refreshToken);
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
        await api.auth.logout();
      } catch {
        /* ignore */
      }
      clearTokens();
      this.user = null;
    },
  },
});
