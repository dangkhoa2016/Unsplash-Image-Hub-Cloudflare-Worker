import { describe, it, expect, vi, beforeEach } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import { ref, type Ref } from 'vue';
import Dashboard from './Dashboard.vue';

const { mockList, mockUseAsyncData } = vi.hoisted(() => ({
  mockList: vi.fn(),
  mockUseAsyncData: vi.fn<
    (...args: any[]) => {
      data: Ref<any>;
      loading: Ref<boolean>;
      error: Ref<string | null>;
      execute: (...args: any[]) => any;
    }
  >(() => ({
    data: ref(null),
    loading: ref(true),
    error: ref(null),
    execute: vi.fn(),
  })),
}));

vi.mock('@/lib/api', () => ({
  api: {
    images: {
      list: mockList,
    },
  },
}));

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

vi.mock('@/composables/useAsyncData', () => ({
  useAsyncData: mockUseAsyncData,
}));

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
    vi.clearAllMocks();
    mockUseAsyncData.mockReturnValue({
      data: ref(null),
      loading: ref(true),
      error: ref(null),
      execute: vi.fn(),
    });
  });

  it('renders page title', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Dashboard');
  });

  it('shows spinner while loading', () => {
    const wrapper = factory();
    expect(wrapper.find('.mock-spinner').exists()).toBe(true);
  });

  it('shows stats cards when data loads', () => {
    mockUseAsyncData.mockReturnValue({
      data: ref({ images: 42, admins: 3, refresh_tokens: 15 }),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    expect(wrapper.text()).toContain('42');
    expect(wrapper.text()).toContain('3');
    expect(wrapper.text()).toContain('15');
  });

  it('shows fallback values when stats is null', () => {
    mockUseAsyncData.mockReturnValue({
      data: ref(null),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    expect(wrapper.text()).toContain('—');
  });

  it('shows empty state and retry button on error', () => {
    const execute = vi.fn();
    mockUseAsyncData.mockReturnValue({
      data: ref(null),
      loading: ref(false),
      error: ref('Network error'),
      execute,
    });

    const wrapper = factory();
    expect(wrapper.find('.mock-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('Retry');
  });
});
