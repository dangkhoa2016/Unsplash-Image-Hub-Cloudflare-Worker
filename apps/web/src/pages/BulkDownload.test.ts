import { describe, it, expect, beforeEach } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import BulkDownload from './BulkDownload.vue';

const messages = {
  en: {
    export: {
      title: 'Export URL list',
      description: 'Download a flat file of source URLs you can pipe into aria2c or rclone.',
      download: 'Download',
    },
    common: { loading: 'Loading…', error: 'Something went wrong.', retry: 'Retry' },
    app: { title: 'App', logout: 'Sign out', language: 'Language' },
    nav: {
      dashboard: 'Dashboard',
      images: 'Images',
      bulk_download: 'Bulk Download',
      settings: 'Settings',
    },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  return shallowMount(BulkDownload, {
    global: {
      plugins: [i18n, pinia],
      stubs: {
        AppShell: { template: '<div><slot /></div>' },
        ExportDialog: { template: '<div class="mock-export-dialog" />' },
      },
    },
  });
}

describe('BulkDownload', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
  });

  it('renders page title', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Export URL list');
  });

  it('renders description', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Download a flat file');
  });

  it('renders download button', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Download');
  });
});
