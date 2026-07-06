import { useMutation } from '@tanstack/vue-query';
import { api } from '@/lib/api';

export interface ExportFilters {
  format: string;
  limit: number;
  license?: string;
  status?: string;
}

export function useExport() {
  const downloadMutation = useMutation({
    mutationFn: async (filters: ExportFilters) => {
      const result = await api.export.download(
        filters as unknown as Record<string, string | number | boolean | undefined>
      );
      const blob = new Blob([result], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `images-export.${filters.format}`;
      a.click();
      URL.revokeObjectURL(url);
      return result;
    },
  });

  return {
    download: downloadMutation.mutate,
    downloadAsync: downloadMutation.mutateAsync,
    isLoading: downloadMutation.isPending,
    error: downloadMutation.error,
  };
}
