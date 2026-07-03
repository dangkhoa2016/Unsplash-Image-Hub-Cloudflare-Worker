import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import { useToastStore } from '@/stores/toast';
import AppToast from './AppToast.vue';

beforeEach(() => {
  setActivePinia(createPinia());
  document.body.innerHTML = '';
});

describe('AppToast', () => {
  it('renders toast container', () => {
    mount(AppToast);
    expect(document.body.querySelector('[role="region"]')).toBeTruthy();
  });

  it('renders no toast items when store is empty', () => {
    mount(AppToast);
    expect(document.body.querySelectorAll('.pointer-events-auto').length).toBe(0);
  });

  it('renders toasts from the store', () => {
    const store = useToastStore();
    store.success('Completed');
    store.error('Failed');

    mount(AppToast);
    const items = document.body.querySelectorAll('.pointer-events-auto');
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('Completed');
    expect(items[1].textContent).toContain('Failed');
  });

  it('renders title and message for each toast', () => {
    const store = useToastStore();
    store.info('Info', { message: 'Here are details' });

    mount(AppToast);
    expect(document.body.textContent).toContain('Info');
    expect(document.body.textContent).toContain('Here are details');
  });

  it('dismiss button removes toast', async () => {
    const store = useToastStore();
    store.warning('Careful');

    mount(AppToast);
    expect(store.toasts).toHaveLength(1);

    const btn = document.body.querySelector('.pointer-events-auto button') as HTMLButtonElement;
    btn.click();
    expect(store.toasts).toHaveLength(0);
  });

  it('has correct aria-label on region', () => {
    mount(AppToast);
    expect(document.body.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe(
      'notifications'
    );
  });
});
