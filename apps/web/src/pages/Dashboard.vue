<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import { api } from '@/lib/api';

const { t } = useI18n();
const stats = ref<{ images: number; refresh_tokens: number; admins: number } | null>(null);
const err = ref<string | null>(null);

const load = async () => {
  err.value = null;
  try {
    const list = await api.images.list({ page: 1, limit: 1 });
    stats.value = {
      images: list.pagination.total,
      refresh_tokens: 0, // not exposed as a public endpoint intentionally
      admins: 0,
    };
    // best-effort: derive admin count from settings audit; n/a in current build
  } catch (e: any) {
    err.value = e?.message ?? t('common.error');
  }
};

onMounted(load);
</script>

<template>
  <AppShell>
    <h1 class="text-2xl font-semibold">{{ t('dashboard.title') }}</h1>

    <div
      v-if="err"
      class="mt-4 p-3 rounded-md bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200"
    >
      {{ err }}
    </div>

    <div v-else class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div
        class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
      >
        <div class="text-sm text-slate-500 dark:text-slate-400">
          {{ t('dashboard.totals.images') }}
        </div>
        <div class="text-3xl font-semibold mt-2">
          {{ stats?.images ?? '—' }}
        </div>
      </div>
      <div
        class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
      >
        <div class="text-sm text-slate-500 dark:text-slate-400">
          {{ t('dashboard.totals.admins') }}
        </div>
        <div class="text-3xl font-semibold mt-2">{{ stats?.admins ?? '—' }}</div>
      </div>
      <div
        class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
      >
        <div class="text-sm text-slate-500 dark:text-slate-400">
          {{ t('dashboard.totals.refresh_tokens') }}
        </div>
        <div class="text-3xl font-semibold mt-2">{{ stats?.refresh_tokens ?? '—' }}</div>
      </div>
    </div>
  </AppShell>
</template>
