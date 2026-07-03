import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import AppSpinner from './AppSpinner.vue';

describe('AppSpinner', () => {
  it('renders with default md size', () => {
    const wrapper = mount(AppSpinner);
    const svg = wrapper.find('svg');
    expect(svg.exists()).toBe(true);
    expect(svg.classes()).toContain('w-6');
    expect(svg.classes()).toContain('h-6');
  });

  it('renders sm size', () => {
    const wrapper = mount(AppSpinner, { props: { size: 'sm' } });
    const svg = wrapper.find('svg');
    expect(svg.classes()).toContain('w-4');
    expect(svg.classes()).toContain('h-4');
  });

  it('renders lg size', () => {
    const wrapper = mount(AppSpinner, { props: { size: 'lg' } });
    const svg = wrapper.find('svg');
    expect(svg.classes()).toContain('w-10');
    expect(svg.classes()).toContain('h-10');
  });

  it('sets aria-label when label prop is provided', () => {
    const wrapper = mount(AppSpinner, { props: { label: 'Loading data' } });
    expect(wrapper.find('svg').attributes('aria-label')).toBe('Loading data');
  });

  it('has role="status" for accessibility', () => {
    const wrapper = mount(AppSpinner);
    expect(wrapper.find('svg').attributes('role')).toBe('status');
  });

  it('has animate-spin class', () => {
    const wrapper = mount(AppSpinner);
    expect(wrapper.find('svg').classes()).toContain('animate-spin');
  });
});
