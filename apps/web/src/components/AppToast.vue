<script setup lang="ts">
import { useToastStore } from '@/stores/toast';
import type { ToastType } from '@/stores/toast';

const store = useToastStore();

const iconMap: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
  warning: '⚠',
};

const bgMap: Record<ToastType, string> = {
  success: 'bg-emerald-600',
  error: 'bg-red-600',
  info: 'bg-brand-600',
  warning: 'bg-amber-600',
};
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none"
      role="region"
      aria-label="notifications"
    >
      <TransitionGroup name="toast" tag="div" class="flex flex-col gap-2">
        <div
          v-for="toast in store.toasts"
          :key="toast.id"
          class="pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 text-white shadow-xl max-w-sm"
          :class="bgMap[toast.type]"
        >
          <span class="mt-0.5 text-lg font-bold leading-none" aria-hidden="true">
            {{ iconMap[toast.type] }}
          </span>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium leading-tight">{{ toast.title }}</p>
            <p v-if="toast.message" class="mt-0.5 text-xs opacity-90 leading-tight">
              {{ toast.message }}
            </p>
          </div>
          <button
            type="button"
            class="shrink-0 ml-2 -mr-1 p-0.5 rounded-full hover:bg-white/20 transition-colors"
            @click="store.removeToast(toast.id)"
          >
            <span class="block w-4 h-4 text-xs leading-4 text-center">&times;</span>
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active {
  transition: all 0.3s ease-out;
}
.toast-leave-active {
  transition: all 0.2s ease-in;
}
.toast-enter-from {
  opacity: 0;
  transform: translateX(100%);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
.toast-move {
  transition: transform 0.2s ease;
}
</style>
