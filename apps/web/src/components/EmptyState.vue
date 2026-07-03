<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<template>
  <div class="flex flex-col items-center justify-center py-16 text-center">
    <svg
      class="w-16 h-16 text-slate-300 dark:text-slate-600 mb-4"
      fill="none"
      viewBox="0 0 64 64"
      stroke="currentColor"
      stroke-width="1"
    >
      <rect x="8" y="16" width="48" height="36" rx="4" />
      <line x1="24" y1="28" x2="40" y2="28" />
      <line x1="24" y1="34" x2="40" y2="34" />
      <line x1="24" y1="40" x2="36" y2="40" />
    </svg>
    <p class="text-lg font-medium text-slate-600 dark:text-slate-300">{{ title }}</p>
    <p v-if="description" class="mt-1 text-sm text-slate-400 dark:text-slate-500 max-w-xs">
      {{ description }}
    </p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
