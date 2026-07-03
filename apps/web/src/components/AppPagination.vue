<script setup lang="ts">
defineProps<{
  page: number;
  totalPages: number;
}>();
const emit = defineEmits<{
  'update:page': [value: number];
}>();
</script>

<template>
  <div class="flex items-center justify-between text-sm">
    <div class="text-slate-500 dark:text-slate-400">
      {{ $t('images.pagination.of', { page, total: Math.max(1, totalPages) }) }}
    </div>
    <div class="flex gap-2">
      <button
        :disabled="page <= 1"
        class="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        @click="emit('update:page', page - 1)"
      >
        {{ $t('images.pagination.previous') }}
      </button>
      <button
        :disabled="page >= totalPages"
        class="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        @click="emit('update:page', page + 1)"
      >
        {{ $t('images.pagination.next') }}
      </button>
    </div>
  </div>
</template>
