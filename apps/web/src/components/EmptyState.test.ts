import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import EmptyState from './EmptyState.vue';

describe('EmptyState', () => {
  it('renders title', () => {
    const wrapper = mount(EmptyState, { props: { title: 'No items' } });
    expect(wrapper.text()).toContain('No items');
  });

  it('renders description when provided', () => {
    const wrapper = mount(EmptyState, {
      props: { title: 'Empty', description: 'Try adding some data.' },
    });
    expect(wrapper.text()).toContain('Try adding some data.');
  });

  it('does not render description when omitted', () => {
    const wrapper = mount(EmptyState, { props: { title: 'Empty' } });
    expect(wrapper.find('p.text-sm').exists()).toBe(false);
  });

  it('renders action slot content', () => {
    const wrapper = mount(EmptyState, {
      props: { title: 'Empty' },
      slots: { action: '<button>Retry</button>' },
    });
    expect(wrapper.find('button').exists()).toBe(true);
    expect(wrapper.find('button').text()).toBe('Retry');
  });

  it('does not render action container when slot is empty', () => {
    const wrapper = mount(EmptyState, { props: { title: 'Empty' } });
    expect(wrapper.find('.mt-4').exists()).toBe(false);
  });
});
