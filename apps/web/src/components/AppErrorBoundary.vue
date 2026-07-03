<script setup lang="ts">
import { ref, onErrorCaptured, type ComponentPublicInstance } from 'vue';
import EmptyState from './EmptyState.vue';

interface Props {
  name?: string;
  fallbackTitle?: string;
  fallbackDescription?: string;
}

const props = withDefaults(defineProps<Props>(), {
  name: 'AppErrorBoundary',
  fallbackTitle: '',
  fallbackDescription: '',
});

const emit = defineEmits<{
  error: [err: Error, info: string];
}>();

const error = ref<Error | null>(null);

onErrorCaptured((err: Error, _instance: ComponentPublicInstance | null, info: string) => {
  error.value = err;
  console.error(`[ErrorBoundary:${props.name}]`, err, info);
  emit('error', err, info);
  return false;
});

function reset() {
  error.value = null;
}
</script>

<template>
  <slot v-if="!error" />
  <div v-else class="flex items-center justify-center p-8" role="alert">
    <slot
      name="fallback"
      :error="error"
      :reset="reset"
    >
      <EmptyState
        :title="fallbackTitle || 'Something went wrong'"
        :description="fallbackDescription || error?.message || ''"
      >
        <template #action>
          <button
            class="px-4 py-2 text-sm font-medium text-white bg-brand-600 rounded-lg hover:bg-brand-700 transition-colors"
            @click="reset"
          >
            Retry
          </button>
        </template>
      </EmptyState>
    </slot>
  </div>
</template>
