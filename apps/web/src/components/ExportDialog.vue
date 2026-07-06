<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { api } from '@/lib/api';
import { useToastStore } from '@/stores/toast';
import type { ImageLicense } from '@app/shared';

const { t } = useI18n();
const toast = useToastStore();

const props = withDefaults(
  defineProps<{
    licenses?: ImageLicense[];
  }>(),
  {
    licenses: () => ['CC0', 'CC-BY', 'CC-BY-SA', 'CC-BY-NC', 'Royalty-Free', 'Editorial', 'Other'],
  }
);

const emit = defineEmits<{
  close: [];
}>();

const formats = ['txt', 'csv', 'json', 'aria2'] as const;
const format = ref<string>('txt');
const limit = ref<number>(1000);
const license = ref('');
const status = ref('');
const downloading = ref(false);

async function handleDownload() {
  downloading.value = true;
  try {
    const result = await api.export.download({
      format: format.value,
      limit: limit.value,
      license: license.value || undefined,
      status: status.value || undefined,
    });
    const blob = new Blob([result], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `images-export.${format.value}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('export.download'));
  } catch {
    toast.error(t('export.error'));
  } finally {
    downloading.value = false;
  }
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
    @click.self="emit('close')"
  >
    <div class="bg-white dark:bg-slate-900 rounded-xl shadow-xl max-w-lg w-full mx-4 p-6 space-y-5">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold">{{ t('export.title') }}</h2>
        <button
          type="button"
          class="text-slate-400 hover:text-slate-600 text-xl leading-none"
          @click="emit('close')"
        >
          &times;
        </button>
      </div>

      <p class="text-sm text-slate-500 dark:text-slate-400">{{ t('export.description') }}</p>

      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-1.5">{{ t('export.format') }}</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="fmt in formats"
              :key="fmt"
              type="button"
              class="px-3 py-2 text-sm rounded-lg border text-left transition-colors"
              :class="
                format === fmt
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-100'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
              "
              @click="format = fmt"
            >
              <span class="font-medium">{{ fmt.toUpperCase() }}</span>
              <span class="block text-xs text-slate-400 mt-0.5">{{
                t(`export.formats.${fmt}`)
              }}</span>
            </button>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium mb-1.5">{{ t('export.filters') }}</label>
          <div class="grid grid-cols-2 gap-3">
            <select v-model="license" class="input-field text-sm">
              <option value="">{{ t('export.all_licenses') }}</option>
              <option v-for="lic in props.licenses" :key="lic" :value="lic">{{ lic }}</option>
            </select>
            <select v-model="status" class="input-field text-sm">
              <option value="">{{ t('export.all_statuses') }}</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium mb-1.5">{{ t('export.limit') }}</label>
          <input
            v-model.number="limit"
            type="number"
            min="1"
            max="10000"
            class="input-field text-sm w-32"
          />
        </div>
      </div>

      <div class="flex items-center gap-3 pt-2">
        <button
          type="button"
          class="btn-primary flex-1 flex items-center justify-center gap-2"
          :disabled="downloading"
          @click="handleDownload"
        >
          <svg v-if="downloading" class="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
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
          {{ downloading ? t('export.downloading') : t('export.download') }}
        </button>
        <button type="button" class="btn-secondary" @click="emit('close')">
          {{ t('common.cancel') }}
        </button>
      </div>
    </div>
  </div>
</template>
