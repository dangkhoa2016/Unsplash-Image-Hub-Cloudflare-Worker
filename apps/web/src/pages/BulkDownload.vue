<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import ExportDialog from '@/components/ExportDialog.vue';

const { t } = useI18n();
const showDialog = ref(false);
</script>

<template>
  <AppShell>
    <div class="max-w-xl">
      <h1 class="text-2xl font-semibold">{{ t('export.title') }}</h1>
      <p class="mt-2 text-slate-500 dark:text-slate-400 text-sm">{{ t('export.description') }}</p>

      <button
        type="button"
        class="btn-primary mt-6 inline-flex items-center gap-2"
        @click="showDialog = true"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 3v12"
          />
        </svg>
        {{ t('export.download') }}
      </button>

      <ExportDialog v-if="showDialog" @close="showDialog = false" />
    </div>
  </AppShell>
</template>
