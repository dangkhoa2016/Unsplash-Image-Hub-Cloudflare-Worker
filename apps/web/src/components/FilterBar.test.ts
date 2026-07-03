import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';

import FilterBar from './FilterBar.vue';

const messages = {
  en: {
    images: {
      search: 'Search images\u2026',
      all_licenses: 'All licenses',
    },
  },
};

const i18n = createI18n({ locale: 'en', messages, legacy: false });

describe('FilterBar', () => {
  it('renders search input and license select', () => {
    const wrapper = mount(FilterBar, {
      props: { q: '', license: '', licenses: ['CC0', 'MIT'] },
      global: { plugins: [i18n] },
    });
    expect(wrapper.find('input').exists()).toBe(true);
    expect(wrapper.find('select').exists()).toBe(true);
  });

  it('shows all licenses option', () => {
    const wrapper = mount(FilterBar, {
      props: { q: '', license: '', licenses: ['CC0', 'MIT'] },
      global: { plugins: [i18n] },
    });
    expect(wrapper.text()).toContain('All licenses');
  });

  it('renders license options', () => {
    const wrapper = mount(FilterBar, {
      props: { q: '', license: '', licenses: ['CC0', 'MIT'] },
      global: { plugins: [i18n] },
    });
    const options = wrapper.findAll('option');
    expect(options).toHaveLength(3);
    expect(options[0].text()).toBe('All licenses');
    expect(options[1].text()).toBe('CC0');
    expect(options[2].text()).toBe('MIT');
  });

  it('sets initial search value from q prop', () => {
    const wrapper = mount(FilterBar, {
      props: { q: 'test', license: '', licenses: ['CC0'] },
      global: { plugins: [i18n] },
    });
    const input = wrapper.find('input').element as HTMLInputElement;
    expect(input.value).toBe('test');
  });

  it('emits update:license on select change', async () => {
    const wrapper = mount(FilterBar, {
      props: { q: '', license: '', licenses: ['CC0', 'MIT'] },
      global: { plugins: [i18n] },
    });
    const select = wrapper.find('select');
    await select.setValue('CC0');
    expect(wrapper.emitted('update:license')).toBeTruthy();
    expect(wrapper.emitted('update:license')![0]).toEqual(['CC0']);
  });

  it('updates search input when q prop changes', async () => {
    const wrapper = mount(FilterBar, {
      props: { q: 'initial', license: '', licenses: ['CC0'] },
      global: { plugins: [i18n] },
    });
    const input = wrapper.find('input').element as HTMLInputElement;
    expect(input.value).toBe('initial');
    await wrapper.setProps({ q: 'updated' });
    expect(input.value).toBe('updated');
  });

  it('debounces search input emit', async () => {
    vi.useFakeTimers();
    const wrapper = mount(FilterBar, {
      props: { q: '', license: '', licenses: ['CC0'] },
      global: { plugins: [i18n] },
    });
    const input = wrapper.find('input');
    await input.setValue('test');
    expect(wrapper.emitted('update:q')).toBeUndefined();
    vi.advanceTimersByTime(300);
    expect(wrapper.emitted('update:q')).toBeTruthy();
    expect(wrapper.emitted('update:q')![0]).toEqual(['test']);
    vi.useRealTimers();
  });

  it('clears previous debounce timer on rapid input', async () => {
    vi.useFakeTimers();
    const wrapper = mount(FilterBar, {
      props: { q: '', license: '', licenses: ['CC0'] },
      global: { plugins: [i18n] },
    });
    const input = wrapper.find('input');
    await input.setValue('a');
    await input.setValue('ab');
    vi.advanceTimersByTime(300);
    expect(wrapper.emitted('update:q')).toBeTruthy();
    expect(wrapper.emitted('update:q')![0]).toEqual(['ab']);
    vi.useRealTimers();
  });
});
