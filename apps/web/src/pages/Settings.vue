<script setup lang="ts">
import { onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import AppSpinner from '@/components/AppSpinner.vue';
import EmptyState from '@/components/EmptyState.vue';
import { api } from '@/lib/api';
import { useToastStore } from '@/stores/toast';
import { useAsyncData } from '@/composables/useAsyncData';

const { t } = useI18n();
const toast = useToastStore();

interface SettingItem {
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  description: string | null;
  isPublic: boolean;
  updatedBy: string | null;
  updatedAt: number;
}

const { data: items, loading, error: loadErr, execute: load } = useAsyncData(async () => {
  const r = await api.settings.list();
  return r.items as SettingItem[];
});

const editing = reactive<Record<string, string>>({});
const saving = reactive<Record<string, boolean>>({});

const initEditing = () => {
  if (!items.value) return;
  for (const it of items.value) {
    if (!(it.key in editing)) {
      editing[it.key] = JSON.stringify(it.value, null, 2);
    }
  }
};

const isValid = (k: string) => {
  try {
    JSON.parse(editing[k] ?? '');
    return true;
  } catch {
    return false;
  }
};

const save = async (key: string) => {
  if (!isValid(key)) {
    toast.error(t('settings.invalid_json'));
    return;
  }
  saving[key] = true;
  try {
    await api.settings.update({ [key]: JSON.parse(editing[key]) });
    toast.success(t('settings.saved'));
    await load();
    initEditing();
  } catch (e: any) {
    toast.error(e?.message ?? t('common.error'));
  } finally {
    saving[key] = false;
  }
};

const formatTime = (ms: number) => new Date(ms).toLocaleString();

onMounted(async () => {
  await load();
  initEditing();
});
</script>

<template>
  <AppShell>
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold">{{ t('settings.title') }}</h1>
      <button
        class="text-sm px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
        @click="load"
      >
        {{ t('settings.reload') }}
      </button>
    </div>

    <div v-if="loading" class="mt-12 flex justify-center">
      <AppSpinner size="lg" :label="t('common.loading')" class="text-brand-500" />
    </div>

    <EmptyState
      v-else-if="loadErr"
      :title="t('common.error')"
      :description="loadErr"
    >
      <template #action>
        <button
          type="button"
          class="text-sm px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700"
          @click="load"
        >
          {{ t('common.retry') }}
        </button>
      </template>
    </EmptyState>

    <div v-else-if="items && items.length === 0" class="mt-6">
      <EmptyState :title="t('common.no_data')" />
    </div>

    <div v-else-if="items" class="mt-6 space-y-4">
      <article
        v-for="it in items"
        :key="it.key"
        class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
      >
        <header class="flex items-center justify-between">
          <div>
            <h3 class="font-mono text-sm">{{ it.key }}</h3>
            <p v-if="it.description" class="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {{ it.description }}
            </p>
          </div>
          <div class="text-xs text-slate-500 dark:text-slate-400">
            {{ t('settings.updated_at') }}: {{ formatTime(it.updatedAt) }}
          </div>
        </header>

        <label class="block mt-3">
          <span class="text-xs text-slate-500 dark:text-slate-400"
            >{{ t('settings.value') }} (JSON)</span
          >
          <textarea
            v-model="editing[it.key]"
            rows="4"
            spellcheck="false"
            class="mt-1 w-full px-3 py-2 font-mono text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </label>

        <div class="mt-3 flex items-center gap-3">
          <button
            :disabled="!isValid(it.key) || saving[it.key]"
            class="text-sm px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
            @click="save(it.key)"
          >
            <AppSpinner v-if="saving[it.key]" size="sm" class="inline-block mr-1.5 -mt-0.5" />
            {{ saving[it.key] ? t('common.loading') : t('settings.save') }}
          </button>
          <span v-if="!isValid(it.key)" class="text-sm text-red-600 dark:text-red-400">
            {{ t('settings.invalid_json') }}
          </span>
        </div>
      </article>
    </div>
  </AppShell>
</template>
