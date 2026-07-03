<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import { api } from '@/lib/api';

const { t } = useI18n();

const items = ref<
  Array<{
    key: string;
    value: string;
    type: 'string' | 'number' | 'boolean' | 'json';
    description: string | null;
    isPublic: boolean;
    updatedBy: string | null;
    updatedAt: number;
  }>
>([]);
const editing = reactive<Record<string, string>>({}); // key -> raw JSON string
const saving = reactive<Record<string, boolean>>({});
const savedKeys = reactive<Set<string>>(new Set());
const err = ref<string | null>(null);

const load = async () => {
  err.value = null;
  try {
    const r = await api.settings.list();
    items.value = r.items;
    for (const it of r.items) {
      editing[it.key] = JSON.stringify(it.value, null, 2);
    }
  } catch (e: any) {
    err.value = e?.message ?? t('common.error');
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
    err.value = t('settings.invalid_json');
    return;
  }
  err.value = null;
  saving[key] = true;
  try {
    await api.settings.update({ [key]: JSON.parse(editing[key]) });
    savedKeys.add(key);
    setTimeout(() => savedKeys.delete(key), 1500);
    await load();
  } catch (e: any) {
    err.value = e?.message ?? t('common.error');
  } finally {
    saving[key] = false;
  }
};

const formatTime = (ms: number) => new Date(ms).toLocaleString();

onMounted(load);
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

    <div
      v-if="err"
      class="mt-4 p-3 rounded-md bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200"
    >
      {{ err }}
    </div>

    <div class="mt-6 space-y-4">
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
            {{ saving[it.key] ? t('common.loading') : t('settings.save') }}
          </button>
          <span v-if="savedKeys.has(it.key)" class="text-sm text-emerald-600 dark:text-emerald-400">
            ✓ {{ t('settings.saved') }}
          </span>
          <span v-else-if="!isValid(it.key)" class="text-sm text-red-600 dark:text-red-400">
            {{ t('settings.invalid_json') }}
          </span>
        </div>
      </article>
    </div>
  </AppShell>
</template>
