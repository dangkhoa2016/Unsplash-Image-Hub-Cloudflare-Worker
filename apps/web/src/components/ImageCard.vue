<script setup lang="ts">
import type { ImageRecordV1 } from '@app/shared';
import { formatBytes } from '@/lib/format';

const props = defineProps<{
  image: ImageRecordV1;
}>();
</script>

<template>
  <router-link
    :to="`/images/${image.id}`"
    class="group block rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:shadow-md hover:border-brand-300 dark:hover:border-brand-700 transition-all"
  >
    <div
      class="aspect-[4/3] bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden"
    >
      <img
        :src="image.sourceUrl"
        :alt="image.filename"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        loading="lazy"
      />
    </div>
    <div class="p-3">
      <p class="text-sm font-medium truncate">{{ image.filename }}</p>
      <p class="text-xs text-slate-500 mt-1">
        {{ image.width && image.height ? `${image.width}×${image.height}` : '—' }}
        <span v-if="image.sizeBytes != null" class="ml-2">{{ formatBytes(image.sizeBytes) }}</span>
      </p>
      <div class="flex items-center gap-2 mt-2">
        <span
          v-if="image.license"
          class="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800"
        >
          {{ image.license }}
        </span>
        <span v-if="image.status" class="text-xs text-slate-400">{{ image.status }}</span>
      </div>
    </div>
  </router-link>
</template>
