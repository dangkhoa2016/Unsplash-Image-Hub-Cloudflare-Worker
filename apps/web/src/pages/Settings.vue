<script setup lang="ts">
import { onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import AppSpinner from '@/components/AppSpinner.vue';
import EmptyState from '@/components/EmptyState.vue';
import SettingsPanel from '@/components/SettingsPanel.vue';
import { useSettingsStore } from '@/stores/settings';
import { useToastStore } from '@/stores/toast';

const { t } = useI18n();
const store = useSettingsStore();
const toast = useToastStore();

const saving = reactive<Record<string, boolean>>({});

const handleSave = async (key: string, value: string) => {
  saving[key] = true;
  try {
    await store.updateSingle(key, value);
    toast.success(t('settings.saved'));
  } catch (e: any) {
    toast.error(e?.message ?? t('common.error'));
  } finally {
    saving[key] = false;
  }
};

onMounted(() => {
  store.fetch();
});
</script>

<template>
  <AppShell>
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold">{{ t('settings.title') }}</h1>
      <button
        class="text-sm px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
        @click="store.fetch()"
      >
        {{ t('settings.reload') }}
      </button>
    </div>

    <div v-if="store.loading && !store.items" class="mt-12 flex justify-center">
      <AppSpinner size="lg" :label="t('common.loading')" class="text-brand-500" />
    </div>

    <EmptyState
      v-else-if="store.error && !store.items"
      :title="t('common.error')"
      :description="store.error"
    >
      <template #action>
        <button
          type="button"
          class="text-sm px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700"
          @click="store.fetch()"
        >
          {{ t('common.retry') }}
        </button>
      </template>
    </EmptyState>

    <div v-else-if="store.items && store.items.length === 0" class="mt-6">
      <EmptyState :title="t('common.no_data')" />
    </div>

    <SettingsPanel
      v-else-if="store.items"
      :items="store.items"
      :saving="saving"
      @save="handleSave"
    />
  </AppShell>
</template>
