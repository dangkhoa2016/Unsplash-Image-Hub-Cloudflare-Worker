import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useSettingsStore } from './settings';

const { mockItems } = vi.hoisted(() => ({
  mockItems: [
    {
      key: 'site_name',
      value: 'Image Hub',
      type: 'string' as const,
      description: null,
      isPublic: true,
      updatedBy: null,
      updatedAt: 1000,
    },
    {
      key: 'max_upload',
      value: '10',
      type: 'number' as const,
      description: 'Max upload size',
      isPublic: false,
      updatedBy: 'admin',
      updatedAt: 2000,
    },
  ],
}));

vi.mock('@/lib/api', () => ({
  api: {
    settings: {
      list: vi.fn().mockResolvedValue({ items: mockItems }),
      update: vi.fn().mockResolvedValue({}),
    },
  },
}));

let api: any;

beforeEach(async () => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  api = await import('@/lib/api').then((m) => m.api);
});

describe('useSettingsStore', () => {
  it('starts with null items and not loading', () => {
    const store = useSettingsStore();
    expect(store.items).toBeNull();
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('fetch loads settings items', async () => {
    const store = useSettingsStore();
    await store.fetch();
    expect(store.items).toEqual(mockItems);
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('fetch sets error on failure', async () => {
    vi.mocked(api.settings.list).mockRejectedValueOnce(new Error('network error'));
    const store = useSettingsStore();
    await store.fetch();
    expect(store.error).toBe('network error');
    expect(store.loading).toBe(false);
  });

  it('fetch sets default error for non-Error thrown values', async () => {
    vi.mocked(api.settings.list).mockRejectedValueOnce('just a string');
    const store = useSettingsStore();
    await store.fetch();
    expect(store.error).toBe('Failed to load settings');
    expect(store.loading).toBe(false);
  });

  it('getByKey returns the correct setting', async () => {
    const store = useSettingsStore();
    await store.fetch();
    const result = store.getByKey('site_name');
    expect(result).toEqual(mockItems[0]);
  });

  it('getByKey returns undefined for missing key', async () => {
    const store = useSettingsStore();
    await store.fetch();
    expect(store.getByKey('nonexistent')).toBeUndefined();
  });

  it('update calls api and refetches', async () => {
    const store = useSettingsStore();
    await store.update({ site_name: 'New Name' });
    expect(api.settings.update).toHaveBeenCalledWith({ site_name: 'New Name' });
    expect(api.settings.list).toHaveBeenCalledTimes(1);
  });

  it('updateSingle updates a single setting', async () => {
    const store = useSettingsStore();
    await store.updateSingle('site_name', 'New Name');
    expect(api.settings.update).toHaveBeenCalledWith({ site_name: 'New Name' });
  });
});
