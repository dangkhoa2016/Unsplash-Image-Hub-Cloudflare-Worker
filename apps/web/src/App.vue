<script setup lang="ts">
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AppToast from '@/components/AppToast.vue';
import AppErrorBoundary from '@/components/AppErrorBoundary.vue';

const { locale } = useI18n();

watch(locale, (val) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = val as string;
  }
});
</script>

<template>
  <AppErrorBoundary name="RouterView">
    <RouterView />
  </AppErrorBoundary>
  <AppToast />
</template>
