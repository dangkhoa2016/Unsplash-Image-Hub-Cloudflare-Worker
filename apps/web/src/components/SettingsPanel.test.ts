import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import SettingsPanel from './SettingsPanel.vue';

const messages = {
  en: {
    settings: {
      updated_at: 'Updated',
      value: 'Value',
      save: 'Save changes',
      invalid_json: 'Value must be valid JSON.',
      invalid_number: 'Value must be a valid number.',
    },
    common: { loading: 'Loading\u2026' },
  },
};

const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });

const baseItems = [
  {
    key: 'site_name',
    value: 'My Site',
    type: 'string' as const,
    description: 'Site name',
    isPublic: true,
    updatedBy: null,
    updatedAt: 1000,
  },
  {
    key: 'max_upload',
    value: '10',
    type: 'number' as const,
    description: null,
    isPublic: false,
    updatedBy: 'admin',
    updatedAt: 2000,
  },
  {
    key: 'enable_feature',
    value: 'true',
    type: 'boolean' as const,
    description: 'Enable feature',
    isPublic: true,
    updatedBy: null,
    updatedAt: 3000,
  },
  {
    key: 'config',
    value: '{"key":"val"}',
    type: 'json' as const,
    description: 'JSON config',
    isPublic: false,
    updatedBy: null,
    updatedAt: 4000,
  },
];

function factory(items = baseItems, saving?: Record<string, boolean>) {
  return mount(SettingsPanel, {
    props: { items, saving },
    global: {
      plugins: [i18n],
      stubs: {
        AppSpinner: { template: '<span class="mock-spinner" />' },
      },
    },
  });
}

describe('SettingsPanel', () => {
  it('renders all items', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('site_name');
    expect(wrapper.text()).toContain('max_upload');
    expect(wrapper.text()).toContain('enable_feature');
    expect(wrapper.text()).toContain('config');
  });

  it('renders descriptions', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Site name');
    expect(wrapper.text()).toContain('Enable feature');
    expect(wrapper.text()).toContain('JSON config');
  });

  it('uses text input for string type', () => {
    const wrapper = factory();
    const stringItem = wrapper.find('input[type="text"]');
    expect(stringItem.exists()).toBe(true);
  });

  it('uses number input for number type', () => {
    const wrapper = factory();
    const numberItem = wrapper.find('input[type="number"]');
    expect(numberItem.exists()).toBe(true);
  });

  it('uses checkbox for boolean type', () => {
    const wrapper = factory();
    const checkbox = wrapper.find('input[type="checkbox"]');
    expect(checkbox.exists()).toBe(true);
  });

  it('uses textarea for json type', () => {
    const wrapper = factory();
    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);
  });

  it('shows loading spinner when saving', () => {
    const wrapper = factory(baseItems, { site_name: true });
    const spinners = wrapper.findAll('.mock-spinner');
    expect(spinners.length).toBeGreaterThan(0);
  });

  it('emits save event on button click', async () => {
    const wrapper = factory();
    const btn = wrapper.findAll('button').find((b) => b.text().includes('Save changes'));
    await btn?.trigger('click');
    expect(wrapper.emitted('save')).toBeTruthy();
  });

  it('shows JSON validation error for invalid JSON', async () => {
    const wrapper = factory([baseItems[3]]); // config item (json type)
    const textarea = wrapper.find('textarea');
    await textarea.setValue('{invalid}');
    expect(wrapper.text()).toContain('Value must be valid JSON.');
  });

  it('shows number validation error for non-number', async () => {
    const wrapper = factory([baseItems[1]]); // max_upload item (number type)
    const input = wrapper.find('input[type="number"]');
    await input.setValue('');
    expect(wrapper.text()).toContain('Value must be a valid number.');
  });

  it('does not emit save when value is invalid', async () => {
    const wrapper = factory([baseItems[3]]); // config item (json type)
    const textarea = wrapper.find('textarea');
    await textarea.setValue('{invalid}');
    const btn = wrapper.find('button');
    await btn.trigger('click');
    expect(wrapper.emitted('save')).toBeFalsy();
  });

  it('shows false label when boolean checkbox is unchecked', async () => {
    const wrapper = factory([baseItems[2]]); // enable_feature (boolean type)
    const checkbox = wrapper.find('input[type="checkbox"]');
    expect(wrapper.text()).toContain('true');
    await checkbox.setValue(false);
    expect(wrapper.text()).toContain('false');
  });

  it('initializes editing for new items when props change', async () => {
    const wrapper = factory();
    await wrapper.setProps({
      items: [
        {
          key: 'new_item',
          value: '',
          type: 'string' as const,
          description: null,
          isPublic: true,
          updatedBy: null,
          updatedAt: 5000,
        },
      ],
    });
    expect(wrapper.text()).toContain('new_item');
  });
});
