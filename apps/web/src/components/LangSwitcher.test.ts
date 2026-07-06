import { describe, it, expect, beforeEach, vi } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import LangSwitcher from './LangSwitcher.vue';

const { mockPersistLocale } = vi.hoisted(() => ({
  mockPersistLocale: vi.fn(),
}));

vi.mock('@/i18n', () => ({
  persistLocale: mockPersistLocale,
}));

const messages = {
  en: {},
  vi: {},
};

function factory(locale: 'en' | 'vi' = 'en') {
  const i18n = createI18n({ locale, messages, legacy: false, globalInjection: true });
  return shallowMount(LangSwitcher, {
    global: { plugins: [i18n] },
  });
}

describe('LangSwitcher', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders EN and VI buttons', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('EN');
    expect(wrapper.text()).toContain('VI');
  });

  it('highlights current locale', () => {
    const wrapper = factory('en');
    const buttons = wrapper.findAll('button');
    expect(buttons[0].classes()).toContain('bg-brand-500');
    expect(buttons[1].classes()).not.toContain('bg-brand-500');
  });

  it('highlights VI when locale is vi', () => {
    const wrapper = factory('vi');
    const buttons = wrapper.findAll('button');
    expect(buttons[1].classes()).toContain('bg-brand-500');
    expect(buttons[0].classes()).not.toContain('bg-brand-500');
  });

  it('clicking VI changes locale to vi', async () => {
    const wrapper = factory('en');
    const viBtn = wrapper.findAll('button')[1];
    await viBtn.trigger('click');
    expect(mockPersistLocale).toHaveBeenCalledWith('vi');
  });

  it('clicking EN changes locale to en', async () => {
    const wrapper = factory('vi');
    const enBtn = wrapper.findAll('button')[0];
    await enBtn.trigger('click');
    expect(mockPersistLocale).toHaveBeenCalledWith('en');
  });
});
