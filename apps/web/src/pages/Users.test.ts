import { describe, it, expect, beforeEach } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import Users from './Users.vue';

const messages = {
  en: {
    users: {
      title: 'Users',
      new_user: 'New user',
      edit_user: 'Edit user',
      email: 'Email',
      username: 'Username',
      role: 'Role',
      roles: { admin: 'Admin', user: 'User', viewer: 'Viewer' },
      created_at: 'Created',
      updated_at: 'Updated',
      create: 'Create',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete user',
      delete_confirm: 'Are you sure you want to delete user "{name}"?',
      deleted: 'User deleted.',
      saved: 'User saved.',
      created: 'User created.',
      empty: 'No users yet.',
      no_matches: 'No users match your search.',
    },
    common: {
      loading: 'Loading…',
      error: 'Something went wrong.',
      retry: 'Retry',
      delete: 'Delete',
      edit: 'Edit',
      cancel: 'Cancel',
    },
    app: { title: 'App', logout: 'Sign out', language: 'Language' },
    nav: {
      dashboard: 'Dashboard', images: 'Images',
      bulk_download: 'Bulk Download', users: 'Users', settings: 'Settings',
    },
    login: { password: 'Password' },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  return shallowMount(Users, {
    global: {
      plugins: [i18n, pinia],
      stubs: {
        AppShell: { template: '<div><slot /></div>' },
        AppSpinner: { template: '<span class="mock-spinner" />' },
        EmptyState: { template: '<div class="mock-empty"><slot name="action" /></div>' },
      },
    },
  });
}

describe('Users', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
  });

  it('renders page title', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('Users');
  });

  it('shows spinner while loading', () => {
    const wrapper = factory();
    expect(wrapper.find('.mock-spinner').exists()).toBe(true);
  });

  it('renders new user button', () => {
    const wrapper = factory();
    expect(wrapper.text()).toContain('New user');
  });
});
