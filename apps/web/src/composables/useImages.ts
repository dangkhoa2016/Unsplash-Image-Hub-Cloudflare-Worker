import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { api, type PaginationMeta, type ImageListItem } from '@/lib/api';
import { computed, type Ref } from 'vue';

export interface ImageFilters {
  q?: string;
  license?: string;
  status?: string;
  tag?: string;
  page: number;
  limit: number;
  sort?: string;
}

interface ImageListResult {
  items: ImageListItem[];
  pagination: PaginationMeta;
}

export function useImages(filters: Ref<ImageFilters>) {
  const queryClient = useQueryClient();

  const queryKey = computed(() => ['images', filters.value] as const);

  const listQuery = useQuery({
    queryKey,
    queryFn: () =>
      api.images.list(
        filters.value as unknown as Record<string, string | number | boolean | undefined>
      ),
  });

  const data = computed<ImageListResult | null>(() => listQuery.data.value ?? null);
  const loading = computed(() => listQuery.isLoading.value);
  const error = computed(() => listQuery.error.value?.message ?? null);

  const createMutation = useMutation({
    mutationFn: (input: Record<string, unknown>) => api.images.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['images'] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Record<string, unknown> }) =>
      api.images.update(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['images'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.images.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['images'] }),
  });

  return {
    data,
    loading,
    error,
    refetch: listQuery.refetch,
    createMutation,
    updateMutation,
    deleteMutation,
  };
}

export function useImageDetail(id: Ref<string | undefined>) {
  return useQuery({
    queryKey: computed(() => ['images', id.value] as const),
    queryFn: () => api.images.get(id.value!),
    enabled: computed(() => !!id.value),
  });
}
