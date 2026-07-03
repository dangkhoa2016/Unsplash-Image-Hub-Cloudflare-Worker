<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import LangSwitcher from '@/components/LangSwitcher.vue';

const { t } = useI18n();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const form = reactive({ username: '', password: '' });
const submitting = ref(false);
const error = ref<string | null>(null);

const submit = async () => {
  error.value = null;
  if (!form.username || !form.password) {
    error.value = t('login.errors.required');
    return;
  }
  submitting.value = true;
  try {
    await auth.login(form.username, form.password);
    const next = (route.query.next as string) || '/dashboard';
    router.replace(next);
  } catch (e: any) {
    error.value = t('login.errors.invalid');
    console.error('login failed', e);
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div
    class="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-slate-50 to-brand-50 dark:from-slate-950 dark:to-slate-900"
  >
    <div class="w-full max-w-sm">
      <div class="flex justify-between items-center mb-6">
        <span class="font-semibold">⚡ {{ t('app.title') }}</span>
        <LangSwitcher />
      </div>

      <div
        class="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6"
      >
        <h1 class="text-xl font-semibold tracking-tight">{{ t('login.title') }}</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {{ t('login.subtitle') }}
        </p>

        <form class="mt-6 space-y-4" @submit.prevent="submit">
          <label class="block">
            <span class="text-sm font-medium">{{ t('login.username') }}</span>
            <input
              v-model="form.username"
              type="text"
              autocomplete="username"
              required
              class="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </label>
          <label class="block">
            <span class="text-sm font-medium">{{ t('login.password') }}</span>
            <input
              v-model="form.password"
              type="password"
              autocomplete="current-password"
              required
              class="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </label>

          <div v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</div>

          <button
            type="submit"
            :disabled="submitting"
            class="w-full py-2.5 rounded-lg bg-brand-600 text-white font-medium hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
          >
            {{ submitting ? t('login.submitting') : t('login.submit') }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
