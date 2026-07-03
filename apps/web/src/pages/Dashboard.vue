<script setup lang="ts">
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import AppSpinner from '@/components/AppSpinner.vue';
import EmptyState from '@/components/EmptyState.vue';
import { api } from '@/lib/api';
import { useAsyncData } from '@/composables/useAsyncData';

const { t } = useI18n();

const { data: stats, loading, error, execute: load } = useAsyncData(async () => {
  const list = await api.images.list({ page: 1, limit: 1 });
  return {
    images: list.pagination.total,
    admins: 0,
    refresh_tokens: 0,
  };
});

onMounted(load);
</script>

<template>
  <AppShell>
    <h1 class="text-2xl font-semibold">{{ t('dashboard.title') }}</h1>

    <div v-if="loading" class="mt-12 flex justify-center">
      <AppSpinner size="lg" :label="t('common.loading')" class="text-brand-500" />
    </div>

    <EmptyState
      v-else-if="error"
      :title="t('common.error')"
      :description="error"
    >
      <template #action>
        <button
          type="button"
          class="text-sm px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700"
          @click="load"
        >
          {{ t('common.retry') }}
        </button>
      </template>
    </EmptyState>

    <div v-else class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div
        class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
      >
        <div class="text-sm text-slate-500 dark:text-slate-400">
          {{ t('dashboard.totals.images') }}
        </div>
        <div class="text-3xl font-semibold mt-2">
          {{ stats ? stats.images : '—' }}
        </div>
      </div>
      <div
        class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
      >
        <div class="text-sm text-slate-500 dark:text-slate-400">
          {{ t('dashboard.totals.admins') }}
        </div>
        <div class="text-3xl font-semibold mt-2">{{ stats ? stats.admins : '—' }}</div>
      </div>
      <div
        class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
      >
        <div class="text-sm text-slate-500 dark:text-slate-400">
          {{ t('dashboard.totals.refresh_tokens') }}
        </div>
        <div class="text-3xl font-semibold mt-2">{{ stats ? stats.refresh_tokens : '—' }}</div>
      </div>
    </div>
  </AppShell>
</template>
