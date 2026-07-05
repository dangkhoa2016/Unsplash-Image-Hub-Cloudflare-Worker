<script setup lang="ts">
import { reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AppSpinner from './AppSpinner.vue';

export interface SettingItem {
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  description: string | null;
  isPublic: boolean;
  updatedBy: string | null;
  updatedAt: number;
}

const props = defineProps<{
  items: SettingItem[];
  saving?: Record<string, boolean>;
}>();

const emit = defineEmits<{
  save: [key: string, value: string];
}>();

const { t } = useI18n();

const editing = reactive<Record<string, string>>({});

const initEditing = () => {
  for (const it of props.items) {
    if (!(it.key in editing)) {
      editing[it.key] = it.value;
    }
  }
};

watch(
  () => props.items,
  () => initEditing(),
  { immediate: true }
);

const isValidJson = (val: string) => {
  try {
    JSON.parse(val);
    return true;
  } catch {
    return false;
  }
};

const isValid = (item: SettingItem) => {
  if (item.type === 'json') return isValidJson(editing[item.key]);
  if (item.type === 'number') return editing[item.key] !== '' && !isNaN(Number(editing[item.key]));
  return true;
};

const formatTime = (ms: number) => new Date(ms).toLocaleString();

const save = (key: string) => {
  if (!isValid(props.items.find((i) => i.key === key)!)) return;
  emit('save', key, editing[key]);
};
</script>

<template>
  <div class="space-y-4">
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

      <div class="mt-3">
        <label class="block text-xs text-slate-500 dark:text-slate-400 mb-1">
          {{ t('settings.value') }}
          <span v-if="it.type === 'json'">(JSON)</span>
        </label>

        <input
          v-if="it.type === 'string'"
          v-model="editing[it.key]"
          type="text"
          class="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        />

        <input
          v-else-if="it.type === 'number'"
          v-model="editing[it.key]"
          type="number"
          class="w-32 px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        />

        <label v-else-if="it.type === 'boolean'" class="flex items-center gap-2 cursor-pointer">
          <input
            v-model="editing[it.key]"
            type="checkbox"
            true-value="true"
            false-value="false"
            class="rounded border-slate-300"
          />
          <span class="text-sm">{{ editing[it.key] === 'true' ? 'true' : 'false' }}</span>
        </label>

        <textarea
          v-else
          v-model="editing[it.key]"
          rows="4"
          spellcheck="false"
          class="w-full px-3 py-2 font-mono text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        />
      </div>

      <div class="mt-3 flex items-center gap-3">
        <button
          :disabled="!isValid(it) || saving?.[it.key]"
          class="text-sm px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
          @click="save(it.key)"
        >
          <AppSpinner v-if="saving?.[it.key]" size="sm" class="inline-block mr-1.5 -mt-0.5" />
          {{ saving?.[it.key] ? t('common.loading') : t('settings.save') }}
        </button>
        <span v-if="!isValid(it)" class="text-sm text-red-600 dark:text-red-400">
          {{ it.type === 'json' ? t('settings.invalid_json') : t('settings.invalid_number') }}
        </span>
      </div>
    </article>
  </div>
</template>
