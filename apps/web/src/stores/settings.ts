import { defineStore } from 'pinia';
import { api } from '@/lib/api';

export interface SettingItem {
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  description: string | null;
  isPublic: boolean;
  updatedBy: string | null;
  updatedAt: number;
}

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    items: null as SettingItem[] | null,
    loading: false,
    error: null as string | null,
  }),
  getters: {
    getByKey:
      (state) =>
      (key: string): SettingItem | undefined =>
        state.items?.find((it) => it.key === key),
  },
  actions: {
    async fetch(admin = false) {
      this.loading = true;
      this.error = null;
      try {
        const r = await api.settings.list(admin);
        this.items = r.items as SettingItem[];
      } catch (e: any) {
        this.error = e?.message ?? 'Failed to load settings';
        throw e;
      } finally {
        this.loading = false;
      }
    },
    async update(body: Record<string, unknown>) {
      await api.settings.update(body);
      await this.fetch(true);
    },
    async updateSingle(key: string, value: string) {
      await this.update({ [key]: value });
    },
  },
});
