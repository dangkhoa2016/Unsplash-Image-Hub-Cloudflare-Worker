import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { useExport } from './useExport';

const { mockDownload } = vi.hoisted(() => ({
  mockDownload: vi.fn().mockResolvedValue('url1\nurl2'),
}));

vi.mock('@/lib/api', () => ({
  api: {
    export: {
      download: mockDownload,
    },
  },
}));

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  let result: ReturnType<typeof useExport> | null = null;

  mount(
    defineComponent({
      setup() {
        result = useExport();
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

describe('useExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns isLoading, download, downloadAsync and error', () => {
    const result = setup();
    expect(result).toHaveProperty('download');
    expect(result).toHaveProperty('downloadAsync');
    expect(result).toHaveProperty('isLoading');
    expect(result).toHaveProperty('error');
  });

  it('downloadAsync calls api.export.download', async () => {
    const result = setup();
    const val = await result.downloadAsync({ format: 'txt', limit: 100 });
    expect(mockDownload).toHaveBeenCalledWith({ format: 'txt', limit: 100 });
    expect(val).toBe('url1\nurl2');
  });
});
