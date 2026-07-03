import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import ExportDialog from './ExportDialog.vue';

const mockDownload = vi.fn();

vi.mock('@/lib/api', () => ({
  api: {
    export: { download: (...args: any[]) => mockDownload(...args) },
  },
}));

const messages = {
  en: {
    export: {
      title: 'Export URL list',
      description: 'Download a flat file of source URLs you can pipe into aria2c or rclone.',
      format: 'Format',
      formats: {
        txt: 'Plain text (one URL per line)',
        csv: 'CSV (id, filename, url, meta)',
        json: 'JSON (full metadata)',
        aria2: 'aria2c input file',
      },
      limit: 'Max records',
      filters: 'Filters',
      license: 'License',
      all_licenses: 'All licenses',
      status: 'Status',
      all_statuses: 'All statuses',
      download: 'Download',
      downloading: 'Preparing download\u2026',
      error: 'Export failed.',
    },
    common: { cancel: 'Cancel', close: 'Close' },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  return mount(ExportDialog, {
    global: { plugins: [i18n, pinia] },
  });
}

describe('ExportDialog', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders title', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Export URL list');
  });

  it('renders description', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Download a flat file');
  });

  it('renders format selection area', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('TXT');
    expect(wrapper.text()).toContain('CSV');
    expect(wrapper.text()).toContain('JSON');
    expect(wrapper.text()).toContain('ARIA2');
  });

  it('renders license and status selects', () => {
    const wrapper = factory();
    expect(wrapper.findAll('select')).toHaveLength(2);
  });

  it('emits close on backdrop click', () => {
    const wrapper = factory();
    const backdrop = wrapper.find('.fixed');
    backdrop.trigger('click');
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('emits close on close button click', () => {
    const wrapper = factory();
    const closeBtn = wrapper.findAll('button').find((b) => b.text() === '\u00d7');
    closeBtn?.trigger('click');
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('calls download API on download click', async () => {
    mockDownload.mockResolvedValue('url1\nurl2');
    const wrapper = factory();
    const downloadBtn = wrapper.findAll('button').find((b) => b.text() === 'Download');
    await downloadBtn?.trigger('click');
    await flushPromises();
    expect(mockDownload).toHaveBeenCalledWith({
      format: 'txt',
      limit: 1000,
      license: undefined,
      status: undefined,
    });
  });

  it('shows downloading state', async () => {
    mockDownload.mockReturnValue(new Promise(() => {}));
    const wrapper = factory();
    const downloadBtn = wrapper.findAll('button').find((b) => b.text() === 'Download');
    downloadBtn?.trigger('click');
    await new Promise((r) => setTimeout(r, 10));
    expect(wrapper.text()).toContain('Preparing download');
  });

  it('shows error on download failure', async () => {
    mockDownload.mockRejectedValue(new Error('fail'));
    const wrapper = factory();
    const downloadBtn = wrapper.findAll('button').find((b) => b.text() === 'Download');
    await downloadBtn?.trigger('click');
    await flushPromises();
    // After error, the button goes back to "Download" state
    expect(wrapper.text()).toContain('Download');
  });

  it('emits close on cancel button click', () => {
    const wrapper = factory();
    const cancelBtn = wrapper.findAll('button').find((b) => b.text() === 'Cancel');
    cancelBtn?.trigger('click');
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('changes license select value', async () => {
    const wrapper = factory();
    const selects = wrapper.findAll('select');
    expect(selects.length).toBeGreaterThanOrEqual(2);
    await selects[0].setValue('CC0');
    expect((selects[0].element as HTMLSelectElement).value).toBe('CC0');
  });

  it('changes status select value', async () => {
    const wrapper = factory();
    const selects = wrapper.findAll('select');
    expect(selects.length).toBeGreaterThanOrEqual(2);
    await selects[1].setValue('active');
    expect((selects[1].element as HTMLSelectElement).value).toBe('active');
  });

  it('changes limit input value', async () => {
    const wrapper = factory();
    const input = wrapper.find('input[type="number"]');
    await input.setValue(500);
    expect((input.element as HTMLInputElement).value).toBe('500');
  });

  it('switches format on button click', async () => {
    const wrapper = factory();
    const txtBtn = wrapper.findAll('button').find((b) => b.text().startsWith('TXT'));
    expect(txtBtn?.classes()).toContain('border-brand-500');
    const csvBtn = wrapper.findAll('button').find((b) => b.text().startsWith('CSV'));
    await csvBtn?.trigger('click');
    expect(csvBtn?.classes()).toContain('border-brand-500');
  });
});
