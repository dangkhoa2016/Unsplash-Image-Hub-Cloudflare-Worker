import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { useSettings } from './useSettings';

const { mockList, mockUpdate, mockData } = vi.hoisted(() => {
  const data = [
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
  ];
  return {
    mockList: vi.fn().mockResolvedValue({ items: data }),
    mockUpdate: vi.fn().mockResolvedValue({}),
    mockData: data,
  };
});

vi.mock('@/lib/api', () => ({
  api: {
    settings: {
      list: mockList,
      update: mockUpdate,
    },
  },
}));

function setup(admin = false) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  let result: ReturnType<typeof useSettings> | null = null;

  mount(
    defineComponent({
      setup() {
        result = useSettings(admin);
        return () => null;
      },
    }),
    {
      global: {
        plugins: [[VueQueryPlugin, { queryClient }]],
      },
    }
  );

  return result!;
}

describe('useSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns loading state initially', () => {
    const result = setup();
    expect(result.loading.value).toBe(true);
    expect(result.data.value).toBeNull();
    expect(result.error.value).toBeNull();
  });

  it('returns data, loading, error, refetch and updateMutation', () => {
    const result = setup();
    expect(result).toHaveProperty('data');
    expect(result).toHaveProperty('loading');
    expect(result).toHaveProperty('error');
    expect(result).toHaveProperty('refetch');
    expect(result).toHaveProperty('updateMutation');
  });

  it('fetches settings on mount', async () => {
    const result = setup();
    await vi.waitFor(() => {
      expect(result.data.value).toEqual(mockData);
    });
    expect(mockList).toHaveBeenCalledWith(false);
  });

  it('passes admin flag to api', () => {
    setup(true);
    expect(mockList).toHaveBeenCalledWith(true);
  });

  it('updateMutation calls api.settings.update', async () => {
    const result = setup();
    await result.updateMutation.mutateAsync({ site_name: 'New Name' });
    expect(mockUpdate).toHaveBeenCalledWith({ site_name: 'New Name' });
  });

  it('sets error when fetch fails', async () => {
    mockList.mockRejectedValue(new Error('network error'));
    const result = setup();
    await vi.waitFor(() => {
      expect(result.error.value).toBe('network error');
    });
  });

  it('sets null error for Error without message', async () => {
    mockList.mockRejectedValue('plain string');
    const result = setup();
    await vi.waitFor(() => {
      expect(result.error.value).toBeNull();
    });
  });
});
