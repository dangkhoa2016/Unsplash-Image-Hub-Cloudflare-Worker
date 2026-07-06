import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { createPinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import AppShell from './AppShell.vue';
import { useAuthStore } from '@/stores/auth';

const messages = {
  en: {
    app: { title: 'App', logout: 'Sign out' },
    nav: {
      dashboard: 'Dashboard',
      images: 'Images',
      bulk_download: 'Bulk Download',
      users: 'Users',
      settings: 'Settings',
    },
  },
};

function factory(admin = false) {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  const auth = useAuthStore(pinia);
  auth.user = admin ? { id: '1', email: 'a@b.com', username: 'admin', role: 'admin' } : null;

  const router = createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: { template: '<div />' } },
      { path: '/images', name: 'images', component: { template: '<div />' } },
      { path: '/bulk-download', name: 'bulk-download', component: { template: '<div />' } },
      { path: '/users', name: 'users', component: { template: '<div />' } },
      { path: '/settings', name: 'settings', component: { template: '<div />' } },
      { path: '/login', name: 'login', component: { template: '<div />' } },
    ],
  });

  return mount(AppShell, {
    global: {
      plugins: [i18n, pinia, router],
      stubs: {
        LangSwitcher: { template: '<div class="mock-lang" />' },
      },
    },
  });
}

describe('AppShell', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders app title', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('App');
  });

  it('shows desktop nav for admin', () => {
    const wrapper = factory(true);
    const links = wrapper.findAll('a');
    expect(links.length).toBe(5);
    expect(links[0].text()).toBe('Dashboard');
    expect(links[1].text()).toBe('Images');
    expect(links[2].text()).toBe('Bulk Download');
    expect(links[3].text()).toBe('Users');
    expect(links[4].text()).toBe('Settings');
  });

  it('hides admin links for non-admin', () => {
    const wrapper = factory(false);
    const links = wrapper.findAll('a');
    expect(links.length).toBe(3);
  });

  it('hamburger button toggles mobile menu', async () => {
    const wrapper = factory(true);
    const btn = wrapper.find('button[aria-label="Toggle navigation menu"]');
    expect(btn.exists()).toBe(true);

    await btn.trigger('click');
    expect((wrapper.vm as any).mobileOpen).toBe(true);

    await btn.trigger('click');
    expect((wrapper.vm as any).mobileOpen).toBe(false);
  });

  it('closes mobile menu on nav item click', async () => {
    const wrapper = factory(true);
    (wrapper.vm as any).mobileOpen = true;

    (wrapper.vm as any).onNavClick();
    expect((wrapper.vm as any).mobileOpen).toBe(false);
  });

  it('closes mobile menu on Escape key', async () => {
    const wrapper = factory(true);
    (wrapper.vm as any).mobileOpen = true;

    await wrapper.trigger('keydown', { key: 'Escape' });
    expect((wrapper.vm as any).mobileOpen).toBe(false);
  });

  it('closes mobile menu on logout', async () => {
    const wrapper = factory(true);
    (wrapper.vm as any).mobileOpen = true;

    await (wrapper.vm as any).onLogout();
    expect((wrapper.vm as any).mobileOpen).toBe(false);
  });

  it('shows username for authenticated user', () => {
    const wrapper = factory(true);
    expect(wrapper.text()).toContain('admin');
  });
});
