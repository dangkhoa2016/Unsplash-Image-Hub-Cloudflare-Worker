<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import AppToast from '@/components/AppToast.vue';

const { locale } = useI18n();
const auth = useAuthStore();

onMounted(() => {
  // Restore session if a refresh token is in localStorage.
  auth.restore().catch(() => {
    /* silent */
  });
});

watch(locale, (val) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = val as string;
  }
});
</script>

<template>
  <RouterView />
  <AppToast />
</template>

