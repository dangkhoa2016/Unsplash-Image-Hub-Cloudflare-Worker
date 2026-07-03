<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { persistLocale } from '@/i18n';

const { locale } = useI18n();

const set = (l: 'en' | 'vi') => {
  locale.value = l;
  persistLocale(l);
};
</script>

<template>
  <div
    class="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden text-sm"
  >
    <button
      type="button"
      class="px-2 py-1 transition"
      :class="
        locale === 'en'
          ? 'bg-brand-500 text-white'
          : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
      "
      @click="set('en')"
    >
      EN
    </button>
    <button
      type="button"
      class="px-2 py-1 transition border-l border-slate-200 dark:border-slate-700"
      :class="
        locale === 'vi'
          ? 'bg-brand-500 text-white'
          : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
      "
      @click="set('vi')"
    >
      VI
    </button>
  </div>
</template>
