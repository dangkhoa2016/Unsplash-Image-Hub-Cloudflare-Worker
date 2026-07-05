import { describe, it, expect, beforeEach, vi } from 'vitest';
import { shallowMount, flushPromises } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import Settings from './Settings.vue';

const mockList = vi.fn();
const mockUpdate = vi.fn();

vi.mock('@/lib/api', () => ({
  api: {
    settings: { list: () => mockList(), update: (body: any) => mockUpdate(body) },
  },
}));

const messages = {
  en: {
    settings: {
      title: 'Settings',
      reload: 'Reload',
      updated_at: 'Updated',
      value: 'Value',
      save: 'Save changes',
      saved: 'Saved.',
      invalid_json: 'Value must be valid JSON.',
      invalid_number: 'Value must be a valid number.',
    },
    common: {
      loading: 'Loading\u2026',
      error: 'Something went wrong.',
      retry: 'Retry',
      no_data: 'No data available.',
    },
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
        SettingsPanel: {
          props: ['items', 'saving'],
          template: `
            <div class="mock-settings-panel">
              <div v-for="it in items" :key="it.key">
                <span class="item-key">{{ it.key }}</span>
                <span class="item-desc">{{ it.description }}</span>
                <button class="mock-save-btn" @click="$emit('save', it.key, it.value)">
                  {{ $t('settings.save') }}
                </button>
              </div>
            </div>
          `,
        },
      },
    },
  });
}

describe('Settings', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders page title', async () => {
    mockList.mockResolvedValue({ items: [] });
    const wrapper = factory();
    await flushPromises();
    expect(wrapper.text()).toContain('Settings');
  });

  it('shows spinner while loading', async () => {
    mockList.mockReturnValue(new Promise(() => {}));
    const wrapper = factory();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.mock-spinner').exists()).toBe(true);
  });

  it('has reload button', async () => {
    mockList.mockResolvedValue({ items: [] });
    const wrapper = factory();
    await flushPromises();
    expect(wrapper.text()).toContain('Reload');
  });

  it('shows error state when load fails', async () => {
    mockList.mockRejectedValue(new Error('Failed to load'));
    const wrapper = factory();
    await flushPromises();
    expect(wrapper.find('.mock-empty').exists()).toBe(true);
  });

  it('shows empty state when no items', async () => {
    mockList.mockResolvedValue({ items: [] });
    const wrapper = factory();
    await flushPromises();
    expect(wrapper.find('.mock-empty').exists()).toBe(true);
  });

  it('renders setting items', async () => {
    mockList.mockResolvedValue({
      items: [
        {
          key: 'theme',
          value: 'dark',
          type: 'string',
          description: 'UI theme',
          isPublic: true,
          updatedBy: null,
          updatedAt: Date.now(),
        },
      ],
    });
    const wrapper = factory();
    await flushPromises();
    expect(wrapper.find('.mock-settings-panel').exists()).toBe(true);
    expect(wrapper.text()).toContain('theme');
    expect(wrapper.text()).toContain('UI theme');
  });

  it('calls update on save', async () => {
    mockList.mockResolvedValue({
      items: [
        {
          key: 'theme',
          value: 'dark',
          type: 'string',
          description: null,
          isPublic: true,
          updatedBy: null,
          updatedAt: Date.now(),
        },
      ],
    });
    mockUpdate.mockResolvedValue({});
    const wrapper = factory();
    await flushPromises();
    const btn = wrapper.find('.mock-save-btn');
    await btn.trigger('click');
    await flushPromises();
    expect(mockUpdate).toHaveBeenCalledWith({ theme: 'dark' });
  });

  it('handles save API error', async () => {
    mockList.mockResolvedValue({
      items: [
        {
          key: 'theme',
          value: 'dark',
          type: 'string',
          description: null,
          isPublic: true,
          updatedBy: null,
          updatedAt: Date.now(),
        },
      ],
    });
    mockUpdate.mockRejectedValue(new Error('Save failed'));
    const wrapper = factory();
    await flushPromises();
    const btn = wrapper.find('.mock-save-btn');
    await btn.trigger('click');
    await flushPromises();
    expect(mockUpdate).toHaveBeenCalled();
  });

  it('handles save API error with non-Error thrown value', async () => {
    mockList.mockResolvedValue({
      items: [
        {
          key: 'theme',
          value: 'dark',
          type: 'string',
          description: null,
          isPublic: true,
          updatedBy: null,
          updatedAt: Date.now(),
        },
      ],
    });
    mockUpdate.mockRejectedValue('just a string');
    const wrapper = factory();
    await flushPromises();
    const btn = wrapper.find('.mock-save-btn');
    await btn.trigger('click');
    await flushPromises();
    expect(mockUpdate).toHaveBeenCalled();
  });

  it('reloads settings on reload button click', async () => {
    mockList.mockResolvedValue({ items: [] });
    const wrapper = factory();
    await flushPromises();
    const reloadBtn = wrapper.findAll('button').find((b) => b.text().includes('Reload'));
    await reloadBtn?.trigger('click');
    await flushPromises();
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  it('retries load on retry button click after error', async () => {
    mockList.mockRejectedValueOnce(new Error('fail'));
    const wrapper = factory();
    await flushPromises();
    const retryBtn = wrapper.find('.mock-empty button');
    mockList.mockResolvedValueOnce({ items: [] });
    await retryBtn?.trigger('click');
    await flushPromises();
    expect(mockList).toHaveBeenCalledTimes(2);
  });
});
