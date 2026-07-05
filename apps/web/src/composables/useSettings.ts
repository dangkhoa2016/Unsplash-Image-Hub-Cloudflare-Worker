import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query';
import { computed } from 'vue';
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

export function useSettings(admin = false) {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: ['settings', admin],
    queryFn: async () => {
      const r = await api.settings.list(admin);
      return r.items as SettingItem[];
    },
  });

  const data = computed(() => listQuery.data.value ?? null);
  const loading = computed(() => listQuery.isLoading.value);
  const error = computed(() => listQuery.error.value?.message ?? null);

  const updateMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.settings.update(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings'] }),
  });

  return {
    data,
    loading,
    error,
    refetch: listQuery.refetch,
    updateMutation,
  };
}
