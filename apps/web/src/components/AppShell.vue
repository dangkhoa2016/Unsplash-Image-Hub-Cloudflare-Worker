<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import LangSwitcher from './LangSwitcher.vue';

const { t } = useI18n();
const auth = useAuthStore();
const router = useRouter();
const mode = import.meta.env.MODE;

const onLogout = async () => {
  await auth.logout();
  router.replace({ name: 'login' });
};
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header
      class="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur sticky top-0 z-10"
    >
      <div class="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
        <span class="font-semibold tracking-tight">⚡ {{ t('app.title') }}</span>
        <nav class="ml-4 hidden sm:flex gap-1 text-sm">
          <RouterLink
            v-for="item in [
              { to: { name: 'dashboard' }, key: 'nav.dashboard' },
              { to: { name: 'images' }, key: 'nav.images' },
              { to: { name: 'bulk-download' }, key: 'nav.bulk_download' },
              ...(auth.isAdmin ? [
                { to: { name: 'users' }, key: 'nav.users' },
                { to: { name: 'settings' }, key: 'nav.settings' },
              ] : []),
            ]"
            :key="item.key"
            :to="item.to"
            class="px-3 py-1.5 rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            active-class="bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-100"
          >
            {{ t(item.key) }}
          </RouterLink>
        </nav>

        <div class="ml-auto flex items-center gap-3">
          <LangSwitcher />
          <div class="text-sm text-slate-500 dark:text-slate-400">
            {{ auth.user?.username }}
          </div>
          <button
            type="button"
            class="text-sm px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            @click="onLogout"
          >
            {{ t('app.logout') }}
          </button>
        </div>
      </div>
    </header>

    <main class="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
      <slot />
    </main>

    <footer
      class="border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 py-4 mt-8"
    >
      <div class="max-w-6xl mx-auto px-4 flex items-center justify-between">
        <span>v0.1.0 · Cloudflare Worker + Vue 3 + Tailwind v4</span>
        <span>env: <code class="font-mono">{{ mode }}</code></span>
      </div>
    </footer>
  </div>
</template>
