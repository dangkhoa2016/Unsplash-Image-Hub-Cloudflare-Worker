<script setup lang="ts">
import { ref, computed } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import LangSwitcher from './LangSwitcher.vue';

const { t } = useI18n();
const auth = useAuthStore();
const router = useRouter();
const mode = import.meta.env.MODE;
const mobileOpen = ref(false);

const navItems = computed(() => [
  { to: { name: 'dashboard' }, key: 'nav.dashboard' },
  { to: { name: 'images' }, key: 'nav.images' },
  { to: { name: 'bulk-download' }, key: 'nav.bulk_download' },
  ...(auth.isAdmin
    ? [
        { to: { name: 'users' }, key: 'nav.users' },
        { to: { name: 'settings' }, key: 'nav.settings' },
      ]
    : []),
]);

const onLogout = async () => {
  mobileOpen.value = false;
  await auth.logout();
  router.replace({ name: 'login' });
};

const onNavClick = () => {
  mobileOpen.value = false;
};

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') mobileOpen.value = false;
};
</script>

<template>
  <div class="min-h-screen flex flex-col" @keydown="onKeydown">
    <header
      class="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur sticky top-0 z-10"
    >
      <div class="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
        <span class="font-semibold tracking-tight">⚡ {{ t('app.title') }}</span>

        <!-- Desktop nav -->
        <nav class="ml-4 hidden sm:flex gap-1 text-sm">
          <RouterLink
            v-for="item in navItems"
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
          <div class="hidden sm:block text-sm text-slate-500 dark:text-slate-400">
            {{ auth.user?.username }}
          </div>
          <button
            type="button"
            class="hidden sm:inline-flex text-sm px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            @click="onLogout"
          >
            {{ t('app.logout') }}
          </button>

          <!-- Mobile hamburger -->
          <button
            type="button"
            class="sm:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle navigation menu"
            @click="mobileOpen = !mobileOpen"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                v-if="!mobileOpen"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
              <path
                v-else
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile menu overlay -->
      <div
        v-if="mobileOpen"
        class="sm:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 pb-4"
      >
        <nav class="flex flex-col gap-1 text-sm pt-2">
          <RouterLink
            v-for="item in navItems"
            :key="item.key"
            :to="item.to"
            class="px-3 py-2 rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            active-class="bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-100"
            @click="onNavClick"
          >
            {{ t(item.key) }}
          </RouterLink>
        </nav>
        <div class="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
          <span class="text-sm text-slate-500 dark:text-slate-400">{{ auth.user?.username }}</span>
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
