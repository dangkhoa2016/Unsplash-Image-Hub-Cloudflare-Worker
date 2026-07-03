<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg';
    label?: string;
  }>(),
  { size: 'md', label: undefined }
);
</script>

<template>
  <svg
    class="animate-spin"
    :class="{
      'w-4 h-4': size === 'sm',
      'w-6 h-6': size === 'md',
      'w-10 h-10': size === 'lg',
    }"
    :aria-label="label"
    role="status"
    viewBox="0 0 24 24"
    fill="none"
  >
    <circle
      class="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      stroke-width="4"
    />
    <path
      class="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
</template>
