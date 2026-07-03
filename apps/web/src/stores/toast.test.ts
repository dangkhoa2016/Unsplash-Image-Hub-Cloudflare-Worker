import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useToastStore } from './toast';

beforeEach(() => {
  setActivePinia(createPinia());
  vi.useFakeTimers();
});

describe('useToastStore', () => {
  it('adds a toast', () => {
    const store = useToastStore();
    store.addToast('success', 'Done');
    expect(store.toasts).toHaveLength(1);
    expect(store.toasts[0].type).toBe('success');
    expect(store.toasts[0].title).toBe('Done');
    expect(store.toasts[0].id).toBeTruthy();
  });

  it('removes a toast by id', () => {
    const store = useToastStore();
    store.addToast('info', 'Hello');
    const id = store.toasts[0].id;
    store.removeToast(id);
    expect(store.toasts).toHaveLength(0);
  });

  it('auto-removes toast after duration', () => {
    const store = useToastStore();
    store.addToast('warning', 'Watch out', { duration: 3000 });
    expect(store.toasts).toHaveLength(1);
    vi.advanceTimersByTime(3000);
    expect(store.toasts).toHaveLength(0);
  });

  it('does not auto-remove when duration is 0', () => {
    const store = useToastStore();
    store.addToast('error', 'Sticky', { duration: 0 });
    vi.advanceTimersByTime(99999);
    expect(store.toasts).toHaveLength(1);
  });

  it('limits toasts to 5', () => {
    const store = useToastStore();
    for (let i = 0; i < 7; i++) {
      store.addToast('info', `Toast ${i}`);
    }
    expect(store.toasts).toHaveLength(5);
    expect(store.toasts[0].title).toBe('Toast 2');
  });

  it('shorthand: success()', () => {
    const store = useToastStore();
    store.success('OK', { message: 'detail', duration: 1000 });
    expect(store.toasts[0].type).toBe('success');
    expect(store.toasts[0].title).toBe('OK');
    expect(store.toasts[0].message).toBe('detail');
  });

  it('shorthand: error()', () => {
    const store = useToastStore();
    store.error('Fail');
    expect(store.toasts[0].type).toBe('error');
  });

  it('shorthand: info()', () => {
    const store = useToastStore();
    store.info('FYI');
    expect(store.toasts[0].type).toBe('info');
  });

  it('shorthand: warning()', () => {
    const store = useToastStore();
    store.warning('Caution');
    expect(store.toasts[0].type).toBe('warning');
  });
});
