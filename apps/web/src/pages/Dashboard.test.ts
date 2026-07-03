import { describe, it, expect, beforeEach } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import Dashboard from './Dashboard.vue';

const messages = {
  en: {
    dashboard: {
      title: 'Dashboard',
      totals: { images: 'Images', admins: 'Admins', refresh_tokens: 'Active refresh tokens' },
    },
    common: { loading: 'Loading\u2026', error: 'Something went wrong.', retry: 'Retry' },
    app: { title: 'App', logout: 'Sign out', language: 'Language' },
    nav: { dashboard: 'Dashboard', images: 'Images', settings: 'Settings' },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  return shallowMount(Dashboard, {
    global: {
      plugins: [i18n, pinia],
      stubs: {
        AppShell: { template: '<div><slot /></div>' },
        AppSpinner: { template: '<span class="mock-spinner" />' },
        EmptyState: { template: '<div class="mock-empty"><slot name="action" /></div>' },
      },
    },
  });
}

describe('Dashboard', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
  });

  it('renders page title', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Dashboard');
  });

  it('shows spinner initially', () => {
    const wrapper = factory();
    expect(wrapper.find('.mock-spinner').exists()).toBe(true);
  });
});
