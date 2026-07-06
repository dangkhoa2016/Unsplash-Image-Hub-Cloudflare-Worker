import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { mount } from '@vue/test-utils';
import { defineComponent, ref, type Ref } from 'vue';
import { useImages, useImageDetail, type ImageFilters } from './useImages';

const { mockList, mockCreate, mockUpdate, mockRemove, mockGet } = vi.hoisted(() => ({
  mockList: vi.fn(),
  mockCreate: vi.fn(),
  mockUpdate: vi.fn(),
  mockRemove: vi.fn(),
  mockGet: vi.fn(),
}));

vi.mock('@/lib/api', () => ({
  api: {
    images: {
      list: mockList,
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      get: mockGet,
    },
  },
}));

function setupUseImages(filters?: Ref<ImageFilters>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  if (!filters) {
    filters = ref({ page: 1, limit: 20 }) as Ref<ImageFilters>;
  }

  let result: ReturnType<typeof useImages> | null = null;

  mount(
    defineComponent({
      setup() {
        result = useImages(filters!);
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

function setupUseImageDetail(id: Ref<string | undefined>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  let result: ReturnType<typeof useImageDetail> | null = null;

  mount(
    defineComponent({
      setup() {
        result = useImageDetail(id);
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

describe('useImages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns data, loading, error, refetch and mutations', () => {
    const result = setupUseImages();
    expect(result).toHaveProperty('data');
    expect(result).toHaveProperty('loading');
    expect(result).toHaveProperty('error');
    expect(result).toHaveProperty('refetch');
    expect(result).toHaveProperty('createMutation');
    expect(result).toHaveProperty('updateMutation');
    expect(result).toHaveProperty('deleteMutation');
  });

  it('starts with loading=true and data=null', () => {
    const result = setupUseImages();
    expect(result.loading.value).toBe(true);
    expect(result.data.value).toBeNull();
    expect(result.error.value).toBeNull();
  });

  it('fetches images and returns data', async () => {
    const items = [
      {
        id: 'img_1',
        imageId: 'img_1',
        sourceUrl: 'https://example.com/1.jpg',
        status: 'active',
        tags: [],
        createdAt: 100,
        updatedAt: 200,
      },
    ];
    const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 };
    mockList.mockResolvedValue({ items, pagination });

    const result = setupUseImages();

    await vi.waitFor(() => {
      expect(result.data.value).toEqual({ items, pagination });
    });
    expect(result.loading.value).toBe(false);
    expect(result.error.value).toBeNull();
  });

  it('captures error from failed query', async () => {
    mockList.mockRejectedValue(new Error('Query failed'));
    const result = setupUseImages();
    await vi.waitFor(() => {
      expect(result.error.value).toBe('Query failed');
    });
    expect(result.data.value).toBeNull();
  });

  it('passes filters to api.images.list', async () => {
    mockList.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    const filters = ref({ page: 2, limit: 10, q: 'test' }) as Ref<ImageFilters>;

    setupUseImages(filters);

    await vi.waitFor(() => {
      expect(mockList).toHaveBeenCalledWith({ page: 2, limit: 10, q: 'test' });
    });
  });

  it('createMutation calls api.images.create', async () => {
    mockCreate.mockResolvedValue({ id: 'new_img' });
    const result = setupUseImages();

    await result.createMutation.mutateAsync({ sourceUrl: 'https://example.com/new.jpg' });

    expect(mockCreate).toHaveBeenCalledWith({ sourceUrl: 'https://example.com/new.jpg' });
  });

  it('updateMutation calls api.images.update', async () => {
    mockUpdate.mockResolvedValue({ id: 'img_1' });
    const result = setupUseImages();

    await result.updateMutation.mutateAsync({ id: 'img_1', input: { title: 'New Title' } });

    expect(mockUpdate).toHaveBeenCalledWith('img_1', { title: 'New Title' });
  });

  it('deleteMutation calls api.images.remove', async () => {
    mockRemove.mockResolvedValue({ deleted: true });
    const result = setupUseImages();

    await result.deleteMutation.mutateAsync('img_1');

    expect(mockRemove).toHaveBeenCalledWith('img_1');
  });
});

describe('useImageDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns query with isLoading initially true when id is set', () => {
    const id = ref('img_1');
    const query = setupUseImageDetail(id);

    expect(query.isLoading.value).toBe(true);
    expect(query.data.value).toBeUndefined();
  });

  it('fetches image detail when id is set', async () => {
    const image = {
      id: 'img_1',
      imageId: 'img_1',
      sourceUrl: 'https://example.com/1.jpg',
      status: 'active',
      tags: [],
      createdAt: 100,
      updatedAt: 200,
    };
    mockGet.mockResolvedValue(image);

    const id = ref('img_1');
    const query = setupUseImageDetail(id);

    await vi.waitFor(() => {
      expect(query.data.value).toEqual(image);
    });
  });

  it('does not fetch when id is undefined', async () => {
    const id = ref<string | undefined>(undefined);
    setupUseImageDetail(id);

    await vi.waitFor(() => {
      expect(mockGet).not.toHaveBeenCalled();
    });
  });

  it('refetches when id changes', async () => {
    mockGet.mockResolvedValue({ id: 'img_1' });
    const id = ref('img_1');
    setupUseImageDetail(id);

    await vi.waitFor(() => {
      expect(mockGet).toHaveBeenCalledTimes(1);
    });

    mockGet.mockResolvedValue({ id: 'img_2' });
    id.value = 'img_2';

    await vi.waitFor(() => {
      expect(mockGet).toHaveBeenCalledTimes(2);
    });
  });
});
