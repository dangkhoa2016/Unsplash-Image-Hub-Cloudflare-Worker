import { describe, it, expect, beforeEach } from 'vitest';
import { persistLocale } from './index';

const STORAGE_KEY = 'cf-worker:locale';

// We import detectInitial dynamically to avoid module instantiation side effects
// and to allow per-test manipulation of globalThis.localStorage

describe('detectInitial', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns en when navigator is undefined (SSR)', async () => {
    const origNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    delete (globalThis as any).navigator;
    const mod = await import('./index');
    expect(mod.detectInitial()).toBe('en');
    if (origNav) {
      Object.defineProperty(globalThis, 'navigator', origNav as PropertyDescriptor);
    }
  });

  it('returns en when localStorage is undefined (SSR)', async () => {
    const origLS = globalThis.localStorage;
    delete (globalThis as any).localStorage;
    const mod = await import('./index');
    expect(mod.detectInitial()).toBe('en');
    (globalThis as any).localStorage = origLS;
  });

  it('returns saved locale from localStorage', async () => {
    localStorage.setItem(STORAGE_KEY, 'vi');
    const mod = await import('./index');
    expect(mod.detectInitial()).toBe('vi');
  });

  it('returns en when saved locale is unknown', async () => {
    localStorage.setItem(STORAGE_KEY, 'fr');
    const mod = await import('./index');
    expect(mod.detectInitial()).toBe('en');
  });

  it('returns vi when navigator.language starts with vi', async () => {
    const origLang = Object.getOwnPropertyDescriptor(navigator, 'language');
    Object.defineProperty(navigator, 'language', { value: 'vi-VN', configurable: true });

    const mod = await import('./index');
    expect(mod.detectInitial()).toBe('vi');

    if (origLang) {
      Object.defineProperty(navigator, 'language', origLang);
    }
  });

  it('returns en as default when no saved locale and not Vietnamese', async () => {
    const origLang = Object.getOwnPropertyDescriptor(navigator, 'language');
    Object.defineProperty(navigator, 'language', { value: 'en-US', configurable: true });

    const mod = await import('./index');
    expect(mod.detectInitial()).toBe('en');

    if (origLang) {
      Object.defineProperty(navigator, 'language', origLang);
    }
  });
});

describe('persistLocale', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves locale to localStorage', () => {
    persistLocale('vi');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('vi');
  });

  it('overwrites previous value', () => {
    localStorage.setItem(STORAGE_KEY, 'en');
    persistLocale('vi');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('vi');
  });
});
