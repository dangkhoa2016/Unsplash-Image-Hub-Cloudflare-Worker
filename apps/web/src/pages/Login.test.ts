import { describe, it, expect, beforeEach, vi } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import Login from './Login.vue';

const { mockPush, mockUseRoute, mockLogin } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockUseRoute: vi.fn(() => ({ query: {} })),
  mockLogin: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: mockUseRoute,
  useRouter: vi.fn(() => ({ replace: mockPush, push: mockPush })),
}));

vi.mock('@/stores/auth', () => ({
  useAuthStore: vi.fn(() => ({
    login: mockLogin,
  })),
}));

const messages = {
  en: {
    login: {
      title: 'Sign in',
      subtitle: 'Enter your credentials',
      username: 'Username',
      password: 'Password',
      submitting: 'Signing in\u2026',
      submit: 'Sign in',
      errors: { required: 'Username and password are required', invalid: 'Invalid credentials' },
    },
    app: { title: 'App' },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  return shallowMount(Login, {
    global: {
      plugins: [i18n, pinia],
      stubs: {
        LangSwitcher: { template: '<div class="mock-lang" />' },
      },
    },
  });
}

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
  });

  it('renders username and password inputs', () => {
    const wrapper = factory();
    expect(wrapper.find('input[type="text"]').exists()).toBe(true);
    expect(wrapper.find('input[type="password"]').exists()).toBe(true);
  });

  it('renders submit button', () => {
    const wrapper = factory();
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true);
  });

  it('shows error when form submitted empty', async () => {
    const wrapper = factory();
    await wrapper.find('form').trigger('submit.prevent');
    expect(wrapper.text()).toContain('Username and password are required');
  });

  it('calls auth.login on submit and navigates to dashboard', async () => {
    mockLogin.mockResolvedValue(undefined);
    const wrapper = factory();
    await wrapper.find('input[type="text"]').setValue('admin');
    await wrapper.find('input[type="password"]').setValue('secret');
    await wrapper.find('form').trigger('submit.prevent');
    expect(mockLogin).toHaveBeenCalledWith('admin', 'secret');
    expect(mockPush).toHaveBeenCalledWith('/dashboard');
  });

  it('navigates to next query param if present', async () => {
    mockUseRoute.mockReturnValue({ query: { next: '/admin' } });
    mockLogin.mockResolvedValue(undefined);
    const wrapper = factory();
    await wrapper.find('input[type="text"]').setValue('admin');
    await wrapper.find('input[type="password"]').setValue('secret');
    await wrapper.find('form').trigger('submit.prevent');
    expect(mockPush).toHaveBeenCalledWith('/admin');
  });

  it('shows error message on failed login', async () => {
    mockLogin.mockRejectedValue(new Error('auth failed'));
    const wrapper = factory();
    await wrapper.find('input[type="text"]').setValue('admin');
    await wrapper.find('input[type="password"]').setValue('secret');
    await wrapper.find('form').trigger('submit.prevent');
    expect(wrapper.text()).toContain('Invalid credentials');
  });
});
