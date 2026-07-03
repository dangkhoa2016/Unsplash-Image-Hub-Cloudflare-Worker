<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import EmptyState from '@/components/EmptyState.vue';
import FilterBar from '@/components/FilterBar.vue';
import ImageCard from '@/components/ImageCard.vue';
import AppPagination from '@/components/AppPagination.vue';
import { useImages } from '@/composables/useImages';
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

const filters = reactive({
  q: '',
  license: '',
  page: 1,
  limit: 24,
});

const { data, loading, error } = useImages(computed(() => ({ ...filters })));

const pagination = computed(
  () => data.value?.pagination ?? { page: 1, totalPages: 1, total: 0, limit: 24 }
);
const total = computed(() => pagination.value.total);

watch([() => filters.q, () => filters.license], () => {
  filters.page = 1;
});
</script>

<template>
  <AppShell>
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold">{{ t('images.title') }}</h1>
      <span class="text-sm text-slate-500">{{ t('images.count', { n: total }) }}</span>
    </div>

    <div class="mt-6">
      <FilterBar
        :q="filters.q"
        :license="filters.license"
        :licenses="licenses"
        @update:q="filters.q = $event"
        @update:license="filters.license = $event"
      />
    </div>

    <div
      v-if="error"
      class="mt-4 p-3 rounded-md bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200"
    >
      {{ error }}
    </div>

    <div v-if="loading" class="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <div
        v-for="i in 8"
        :key="i"
        class="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden animate-pulse"
      >
        <div class="aspect-[4/3] bg-slate-100 dark:bg-slate-800" />
        <div class="p-3 space-y-2">
          <div class="h-4 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
          <div class="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
        </div>
      </div>
    </div>

    <EmptyState
      v-else-if="!data?.items?.length"
      :title="t('images.empty')"
      :description="filters.q || filters.license ? t('images.no_matches') : undefined"
    />

    <div v-else class="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <ImageCard v-for="img in data!.items" :key="img.id" :image="img" />
    </div>

    <div class="mt-6">
      <AppPagination
        :page="filters.page"
        :totalPages="pagination.totalPages"
        @update:page="filters.page = $event"
      />
    </div>
  </AppShell>
</template>
