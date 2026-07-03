/**
 * i18n setup. Loads from `src/i18n/locales/*.json` so keys are tree-shakeable
 * by Vite at build time. Languages: English (en) + Vietnamese (vi).
 */
import { createI18n } from 'vue-i18n';
import en from './locales/en.json';
import vi from './locales/vi.json';

const STORAGE_KEY = 'cf-worker:locale';

export const detectInitial = (): 'en' | 'vi' => {
  if (typeof localStorage === 'undefined') return 'en';
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'en' || saved === 'vi') return saved;
  const navLang = typeof navigator !== 'undefined' ? navigator.language : '';
  return navLang.toLowerCase().startsWith('vi') ? 'vi' : 'en';
};

export const i18n = createI18n<[typeof en, typeof vi], 'en' | 'vi'>({
  legacy: false,
  locale: detectInitial(),
  fallbackLocale: 'en',
  messages: { en, vi },
});

export const persistLocale = (l: 'en' | 'vi') => {
  if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, l);
};
