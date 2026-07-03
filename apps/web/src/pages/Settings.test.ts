import { describe, it, expect, beforeEach } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import Settings from './Settings.vue';

const messages = {
  en: {
    settings: { title: 'Settings', reload: 'Reload', updated_at: 'Updated', value: 'Value', save: 'Save changes', saved: 'Saved.', invalid_json: 'Value must be valid JSON.' },
    common: { loading: 'Loading\u2026', error: 'Something went wrong.', retry: 'Retry', no_data: 'No data available.' },
    app: { title: 'App', logout: 'Sign out', language: 'Language' },
    nav: { dashboard: 'Dashboard', images: 'Images', settings: 'Settings' },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  return shallowMount(Settings, {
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

describe('Settings', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
  });

  it('renders page title', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Settings');
  });

  it('shows spinner while loading', () => {
    const wrapper = factory();
    expect(wrapper.find('.mock-spinner').exists()).toBe(true);
  });

  it('has reload button', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Reload');
  });
});
