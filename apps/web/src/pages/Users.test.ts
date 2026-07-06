import { describe, it, expect, vi, beforeEach } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { setActivePinia, createPinia } from 'pinia';
import { ref, type Ref } from 'vue';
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
      dashboard: 'Dashboard',
      images: 'Images',
      bulk_download: 'Bulk Download',
      users: 'Users',
      settings: 'Settings',
    },
    login: { password: 'Password' },
  },
};

const mockUsers = [
  { id: '1', email: 'admin@test.com', username: 'admin', role: 'admin', createdAt: 1000 },
  { id: '2', email: 'user@test.com', username: 'user1', role: 'user', createdAt: 2000 },
];

const { mockUseAsyncData, mockCreateUser, mockUpdateUser, mockRemoveUser } = vi.hoisted(() => ({
  mockUseAsyncData: vi.fn<
    (...args: any[]) => {
      data: Ref<any>;
      loading: Ref<boolean>;
      error: Ref<string | null>;
      execute: (...args: any[]) => any;
    }
  >(() => ({
    data: ref(null),
    loading: ref(true),
    error: ref(null),
    execute: vi.fn(),
  })),
  mockCreateUser: vi.fn(),
  mockUpdateUser: vi.fn(),
  mockRemoveUser: vi.fn(),
}));

vi.mock('@/composables/useAsyncData', () => ({
  useAsyncData: mockUseAsyncData,
}));

vi.mock('@/lib/api', () => ({
  api: {
    users: {
      create: mockCreateUser,
      update: mockUpdateUser,
      remove: mockRemoveUser,
    },
  },
}));

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  const pinia = createPinia();
  const wrapper = shallowMount(Users, {
    global: {
      plugins: [i18n, pinia],
      stubs: {
        AppShell: { template: '<div><slot /></div>' },
        AppSpinner: { template: '<span class="mock-spinner" />' },
        EmptyState: { template: '<div class="mock-empty"><slot name="action" /></div>' },
        Teleport: { template: '<div><slot /></div>' },
      },
    },
  });
  return wrapper;
}

describe('Users', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
    vi.clearAllMocks();
    mockUseAsyncData.mockReturnValue({
      data: ref(null),
      loading: ref(true),
      error: ref(null),
      execute: vi.fn(),
    });
    mockCreateUser.mockReset();
    mockUpdateUser.mockReset();
    mockRemoveUser.mockReset();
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

  it('shows empty state on error', () => {
    mockUseAsyncData.mockReturnValue({
      data: ref(null),
      loading: ref(false),
      error: ref('Failed to load'),
      execute: vi.fn(),
    });

    const wrapper = factory();
    expect(wrapper.find('.mock-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('Retry');
  });

  it('shows user table when data loads', () => {
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    expect(wrapper.text()).toContain('admin@test.com');
    expect(wrapper.text()).toContain('user1');
  });

  it('shows empty message when no users', () => {
    mockUseAsyncData.mockReturnValue({
      data: ref([]),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    expect(wrapper.text()).toContain('No users yet');
  });

  it('opens create form modal', async () => {
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    expect(wrapper.find('form').exists()).toBe(false);
    await wrapper.find('button.btn-primary').trigger('click');
    expect(wrapper.find('form').exists()).toBe(true);
    expect(wrapper.text()).toContain('New user');
  });

  it('opens edit form modal', async () => {
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    const editBtn = wrapper.findAll('button').find((b) => b.text() === 'Edit');
    expect(editBtn).toBeDefined();
    await editBtn!.trigger('click');
    expect(wrapper.text()).toContain('Edit user');
  });

  it('cancels form modal', async () => {
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    await wrapper.find('button.btn-primary').trigger('click');
    expect(wrapper.find('form').exists()).toBe(true);

    const cancelBtn = wrapper.findAll('button').find((b) => b.text() === 'Cancel');
    expect(cancelBtn).toBeDefined();
    await cancelBtn!.trigger('click');
    expect(wrapper.find('form').exists()).toBe(false);
  });

  it('creates user via form submission', async () => {
    const execute = vi.fn();
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute,
    });
    mockCreateUser.mockResolvedValue(undefined);

    const wrapper = factory();
    await wrapper.find('button.btn-primary').trigger('click');

    await wrapper.find('input[type="email"]').setValue('new@test.com');
    await wrapper.find('input[pattern="[a-z0-9_]{3,30}"]').setValue('newuser');
    await wrapper.find('input[type="password"]').setValue('password123');

    await wrapper.find('form').trigger('submit.prevent');

    expect(mockCreateUser).toHaveBeenCalledWith({
      email: 'new@test.com',
      username: 'newuser',
      password: 'password123',
      role: 'user',
    });
    expect(execute).toHaveBeenCalled();
  });

  it('edits user via form submission', async () => {
    const execute = vi.fn();
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute,
    });

    const wrapper = factory();
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Edit')!
      .trigger('click');
    await wrapper.find('form').trigger('submit.prevent');

    expect(mockUpdateUser).toHaveBeenCalledWith('1', {
      email: 'admin@test.com',
      username: 'admin',
      role: 'admin',
    });
    expect(execute).toHaveBeenCalled();
  });

  it('shows delete confirmation', async () => {
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute: vi.fn(),
    });

    const wrapper = factory();
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Delete')!
      .trigger('click');
    expect(wrapper.text()).toContain('Are you sure you want to delete user "admin"?');
  });

  it('executes user deletion', async () => {
    const execute = vi.fn();
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute,
    });
    mockRemoveUser.mockResolvedValue(undefined);

    const wrapper = factory();
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Delete')!
      .trigger('click');

    const deleteButtonsAfter = wrapper.findAll('button').filter((b) => b.text() === 'Delete');
    expect(deleteButtonsAfter.length).toBeGreaterThan(1);
    await deleteButtonsAfter[deleteButtonsAfter.length - 1].trigger('click');

    expect(mockRemoveUser).toHaveBeenCalledWith('1');
    expect(execute).toHaveBeenCalled();
  });

  it('handles delete failure', async () => {
    const execute = vi.fn();
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute,
    });
    mockRemoveUser.mockRejectedValue(new Error('Delete failed'));

    const wrapper = factory();
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Delete')!
      .trigger('click');

    const deleteButtonsAfter = wrapper.findAll('button').filter((b) => b.text() === 'Delete');
    await deleteButtonsAfter[deleteButtonsAfter.length - 1].trigger('click');

    expect(mockRemoveUser).toHaveBeenCalledWith('1');
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('handles create failure', async () => {
    const execute = vi.fn();
    mockUseAsyncData.mockReturnValue({
      data: ref(mockUsers),
      loading: ref(false),
      error: ref(null),
      execute,
    });
    mockCreateUser.mockRejectedValue(new Error('API error'));

    const wrapper = factory();
    await wrapper.find('button.btn-primary').trigger('click');
    await wrapper.find('input[type="email"]').setValue('fail@test.com');
    await wrapper.find('input[pattern="[a-z0-9_]{3,30}"]').setValue('failuser');
    await wrapper.find('input[type="password"]').setValue('password123');
    await wrapper.find('form').trigger('submit.prevent');

    expect(mockCreateUser).toHaveBeenCalledWith({
      email: 'fail@test.com',
      username: 'failuser',
      password: 'password123',
      role: 'user',
    });
    expect(execute).toHaveBeenCalledTimes(1);
  });
});
