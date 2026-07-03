<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import AppShell from '@/components/AppShell.vue';
import { useImageDetail } from '@/composables/useImages';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const id = computed(() => route.params.id as string);
const { data: image, isLoading, error } = useImageDetail(id);

function formatBytes(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return '—';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${u[i]}`;
}
</script>

<template>
  <AppShell>
    <button
      class="text-sm text-brand-600 hover:text-brand-700 mb-4"
      @click="router.back()"
    >
      ← {{ t('common.back') }}
    </button>

    <div v-if="isLoading" class="animate-pulse space-y-4">
      <div class="aspect-video bg-slate-100 dark:bg-slate-800 rounded-lg" />
      <div class="h-6 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
      <div class="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
    </div>

    <div
      v-else-if="error"
      class="p-3 rounded-md bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200"
    >
      {{ error.message || t('common.error') }}
    </div>

    <template v-else-if="image">
      <div class="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div class="aspect-video bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
          <img
            v-if="image.sourceUrl"
            :src="image.sourceUrl"
            :alt="image.filename"
            class="w-full h-full object-contain"
          />
          <span v-else class="text-slate-400">{{ image.filename }}</span>
        </div>

        <div class="p-6 space-y-4">
          <div class="flex items-start justify-between">
            <div>
              <h1 class="text-xl font-semibold">{{ image.title || image.filename }}</h1>
              <p v-if="image.filename" class="text-sm text-slate-500 font-mono mt-1">{{ image.filename }}</p>
            </div>
            <span
              v-if="image.status"
              class="px-2 py-1 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800"
            >
              {{ image.status }}
            </span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div v-if="image.width && image.height">
              <span class="text-slate-500">{{ t('images.detail.resolution') }}</span>
              <p class="font-medium">{{ image.width }}×{{ image.height }}</p>
            </div>
            <div v-if="image.sizeBytes">
              <span class="text-slate-500">{{ t('images.detail.size') }}</span>
              <p class="font-medium">{{ formatBytes(image.sizeBytes) }}</p>
            </div>
            <div v-if="image.license">
              <span class="text-slate-500">{{ t('images.detail.license') }}</span>
              <p class="font-medium">{{ image.license }}</p>
            </div>
            <div v-if="image.photographer">
              <span class="text-slate-500">{{ t('images.detail.photographer') }}</span>
              <p class="font-medium">{{ image.photographer }}</p>
            </div>
            <div v-if="image.mimeType">
              <span class="text-slate-500">{{ t('images.detail.mime_type') }}</span>
              <p class="font-medium">{{ image.mimeType }}</p>
            </div>
            <div v-if="image.checksumSha256">
              <span class="text-slate-500">SHA-256</span>
              <p class="font-mono text-xs break-all">{{ image.checksumSha256 }}</p>
            </div>
          </div>

          <div v-if="image.description" class="text-sm text-slate-600 dark:text-slate-400">
            {{ image.description }}
          </div>

          <div v-if="image.tags?.length" class="flex flex-wrap gap-2">
            <span
              v-for="tag in image.tags"
              :key="tag"
              class="px-2 py-0.5 rounded-full text-xs bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
            >
              {{ tag }}
            </span>
          </div>

          <div v-if="image.sourceUrl" class="pt-2">
            <a
              :href="image.sourceUrl"
              target="_blank"
              rel="noopener"
              class="text-sm text-brand-600 hover:text-brand-700"
            >
              {{ t('images.detail.open_source') }} →
            </a>
          </div>
        </div>
      </div>
    </template>
  </AppShell>
</template>
