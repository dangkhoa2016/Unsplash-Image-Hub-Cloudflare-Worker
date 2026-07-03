<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import { api } from '@/lib/api';
import type { ImageLicense } from '@app/shared';

const { t } = useI18n();

const licenses: ImageLicense[] = [
  'CC0',
  'CC-BY',
  'CC-BY-SA',
  'CC-BY-NC',
  'Royalty-Free',
  'Editorial',
  'Other',
];

const filter = reactive({ q: '', license: '' as '' | ImageLicense, page: 1, page_size: 20 });
const data = ref<{ items: any[]; total: number } | null>(null);
const err = ref<string | null>(null);
const loading = ref(false);
const exportFormat = ref<'txt' | 'csv' | 'json'>('txt');

const totalPages = computed(() =>
  data.value ? Math.max(1, Math.ceil(data.value.total / filter.page_size)) : 1
);

const exportUrl = computed(() =>
  api.images.exportUrl(exportFormat.value, {
    q: filter.q || undefined,
    license: filter.license || undefined,
  })
);

const load = async () => {
  loading.value = true;
  err.value = null;
  try {
    data.value = await api.images.list({
      q: filter.q || undefined,
      license: (filter.license || undefined) as ImageLicense | undefined,
      page: filter.page,
      page_size: filter.page_size,
    });
  } catch (e: any) {
    err.value = e?.message ?? t('common.error');
  } finally {
    loading.value = false;
  }
};

const formatBytes = (n: number) => {
  if (!Number.isFinite(n)) return '—';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${u[i]}`;
};

const formatTime = (ms: number) => new Date(ms).toLocaleString();

onMounted(load);

watch(
  () => [filter.q, filter.license],
  () => {
    filter.page = 1;
    load();
  }
);
watch(() => [filter.page, filter.page_size], load);
</script>

<template>
  <AppShell>
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold">{{ t('images.title') }}</h1>
      <div class="flex items-center gap-2">
        <select
          v-model="exportFormat"
          class="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
        >
          <option value="txt">.txt</option>
          <option value="csv">.csv</option>
          <option value="json">.json</option>
        </select>
        <a
          :href="exportUrl"
          target="_blank"
          rel="noopener"
          class="text-sm px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700"
        >
          {{ t('images.export.download') }}
        </a>
      </div>
    </div>

    <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
      {{ t('images.export.description') }}
    </p>

    <div class="mt-6 flex flex-col sm:flex-row gap-2">
      <input
        v-model="filter.q"
        type="search"
        :placeholder="t('images.search')"
        class="flex-1 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
      />
      <select
        v-model="filter.license"
        class="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
      >
        <option value="">{{ t('images.all_licenses') }}</option>
        <option v-for="l in licenses" :key="l" :value="l">{{ l }}</option>
      </select>
    </div>

    <div
      v-if="err"
      class="mt-4 p-3 rounded-md bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200"
    >
      {{ err }}
    </div>

    <div class="mt-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 dark:bg-slate-900/60 text-left">
          <tr>
            <th class="px-3 py-2 font-medium">{{ t('images.columns.filename') }}</th>
            <th class="px-3 py-2 font-medium">{{ t('images.columns.resolution') }}</th>
            <th class="px-3 py-2 font-medium">{{ t('images.columns.size') }}</th>
            <th class="px-3 py-2 font-medium">{{ t('images.columns.license') }}</th>
            <th class="px-3 py-2 font-medium">{{ t('images.columns.photographer') }}</th>
            <th class="px-3 py-2 font-medium">{{ t('images.columns.updated') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="6" class="px-3 py-6 text-center text-slate-500">
              {{ t('common.loading') }}
            </td>
          </tr>
          <tr v-else-if="!data?.items?.length">
            <td colspan="6" class="px-3 py-6 text-center text-slate-500">
              {{ t('images.empty') }}
            </td>
          </tr>
          <tr
            v-for="img in data?.items ?? []"
            :key="img.id"
            class="border-t border-slate-100 dark:border-slate-800"
          >
            <td class="px-3 py-2 font-mono text-xs">{{ img.filename }}</td>
            <td class="px-3 py-2 text-slate-500">{{ img.resolution }}</td>
            <td class="px-3 py-2 text-slate-500">{{ formatBytes(img.file_size) }}</td>
            <td class="px-3 py-2">
              <span class="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800">{{
                img.license || '—'
              }}</span>
            </td>
            <td class="px-3 py-2 text-slate-500">{{ img.photographer || '—' }}</td>
            <td class="px-3 py-2 text-slate-500">{{ formatTime(img.updated_at) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="mt-4 flex items-center justify-between text-sm">
      <div class="text-slate-500 dark:text-slate-400">
        {{ t('images.pagination.of', { page: filter.page, total: totalPages }) }}
      </div>
      <div class="flex gap-2">
        <button
          :disabled="filter.page <= 1"
          class="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-50"
          @click="filter.page--"
        >
          {{ t('images.pagination.previous') }}
        </button>
        <button
          :disabled="filter.page >= totalPages"
          class="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-50"
          @click="filter.page++"
        >
          {{ t('images.pagination.next') }}
        </button>
      </div>
    </div>
  </AppShell>
</template>
