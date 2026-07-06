<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import AppShell from '@/components/AppShell.vue';
import AppSpinner from '@/components/AppSpinner.vue';
import EmptyState from '@/components/EmptyState.vue';
import { api, type UserPublic } from '@/lib/api';
import { useToastStore } from '@/stores/toast';
import { useAsyncData } from '@/composables/useAsyncData';

const { t } = useI18n();
const toast = useToastStore();

const { data: users, loading, error, execute: load } = useAsyncData(() => api.users.list());
const showForm = ref(false);
const editingUser = ref<UserPublic | null>(null);
const deletingId = ref<string | null>(null);
const form = ref({ email: '', username: '', password: '', role: 'user' });
const saving = ref(false);

onMounted(load);

const roles: { value: string; label: string }[] = [
  { value: 'admin', label: t('users.roles.admin') },
  { value: 'user', label: t('users.roles.user') },
  { value: 'viewer', label: t('users.roles.viewer') },
];

function openCreate() {
  editingUser.value = null;
  form.value = { email: '', username: '', password: '', role: 'user' };
  showForm.value = true;
}

function openEdit(u: UserPublic) {
  editingUser.value = u;
  form.value = { email: u.email, username: u.username, password: '', role: u.role };
  showForm.value = true;
}

async function submitForm() {
  saving.value = true;
  try {
    if (editingUser.value) {
      const payload: { email?: string; username?: string; role?: string } = {
        email: form.value.email,
        username: form.value.username,
        role: form.value.role,
      };
      await api.users.update(editingUser.value.id, payload);
      toast.success(t('users.saved'));
    } else {
      await api.users.create({
        email: form.value.email,
        username: form.value.username,
        password: form.value.password,
        role: form.value.role,
      });
      toast.success(t('users.created'));
    }
    showForm.value = false;
    await load();
  } catch {
    toast.error(t('common.error'));
  } finally {
    saving.value = false;
  }
}

async function confirmDelete(id: string) {
  deletingId.value = id;
}

async function executeDelete(id: string) {
  try {
    await api.users.remove(id);
    toast.success(t('users.deleted'));
    deletingId.value = null;
    await load();
  } catch {
    toast.error(t('common.error'));
  }
}
</script>

<template>
  <AppShell>
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-semibold">{{ t('users.title') }}</h1>
      <button type="button" class="btn-primary text-sm" @click="openCreate">
        {{ t('users.new_user') }}
      </button>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <AppSpinner size="lg" :label="t('common.loading')" class="text-brand-500" />
    </div>

    <EmptyState v-else-if="error" :title="t('common.error')" :description="error">
      <template #action>
        <button
          type="button"
          class="text-sm px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700"
          @click="load"
        >
          {{ t('common.retry') }}
        </button>
      </template>
    </EmptyState>

    <template v-else-if="users">
      <div v-if="users.length === 0" class="py-12 text-center text-slate-400">
        {{ t('users.empty') }}
      </div>

      <div v-else class="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
        <table class="w-full text-sm">
          <thead class="bg-slate-50 dark:bg-slate-800/50 text-left">
            <tr>
              <th class="px-4 py-3 font-medium text-slate-500">{{ t('users.email') }}</th>
              <th class="px-4 py-3 font-medium text-slate-500">{{ t('users.username') }}</th>
              <th class="px-4 py-3 font-medium text-slate-500">{{ t('users.role') }}</th>
              <th class="px-4 py-3 font-medium text-slate-500">{{ t('users.created_at') }}</th>
              <th class="px-4 py-3" />
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
            <tr v-for="u in users" :key="u.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/30">
              <td class="px-4 py-3">{{ u.email }}</td>
              <td class="px-4 py-3 font-medium">{{ u.username }}</td>
              <td class="px-4 py-3">
                <span
                  class="inline-block px-2 py-0.5 text-xs rounded-full font-medium"
                  :class="{
                    'bg-purple-100 text-purple-700 dark:bg-purple-700/20 dark:text-purple-100':
                      u.role === 'admin',
                    'bg-blue-100 text-blue-700 dark:bg-blue-700/20 dark:text-blue-100':
                      u.role === 'user',
                    'bg-slate-100 text-slate-600 dark:bg-slate-700/30 dark:text-slate-300':
                      u.role === 'viewer',
                  }"
                >
                  {{ t(`users.roles.${u.role}`) }}
                </span>
              </td>
              <td class="px-4 py-3 text-slate-400 text-xs">
                {{ new Date(u.createdAt * 1000).toLocaleDateString() }}
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  type="button"
                  class="text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 mr-1"
                  @click="openEdit(u)"
                >
                  {{ t('common.edit') }}
                </button>
                <button
                  type="button"
                  class="text-xs px-2 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-700 dark:hover:bg-red-900/20"
                  @click="confirmDelete(u.id)"
                >
                  {{ t('common.delete') }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <Teleport to="body">
      <div
        v-if="showForm"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
        @click.self="showForm = false"
      >
        <form
          class="bg-white dark:bg-slate-900 rounded-xl shadow-xl max-w-md w-full mx-4 p-6 space-y-4"
          @submit.prevent="submitForm"
        >
          <h2 class="text-lg font-semibold">
            {{ editingUser ? t('users.edit_user') : t('users.new_user') }}
          </h2>

          <div>
            <label class="block text-sm font-medium mb-1">{{ t('users.email') }}</label>
            <input v-model="form.email" type="email" required class="input-field" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">{{ t('users.username') }}</label>
            <input v-model="form.username" required class="input-field" pattern="[a-z0-9_]{3,30}" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">{{ t('users.role') }}</label>
            <select v-model="form.role" class="input-field">
              <option v-for="r in roles" :key="r.value" :value="r.value">{{ r.label }}</option>
            </select>
          </div>
          <div v-if="!editingUser">
            <label class="block text-sm font-medium mb-1">{{ t('login.password') }}</label>
            <input
              v-model="form.password"
              type="password"
              required
              minlength="8"
              class="input-field"
            />
          </div>

          <div class="flex items-center gap-3 pt-2">
            <button type="submit" class="btn-primary flex-1" :disabled="saving">
              {{ saving ? t('common.loading') : editingUser ? t('users.save') : t('users.create') }}
            </button>
            <button type="button" class="btn-secondary" @click="showForm = false">
              {{ t('users.cancel') }}
            </button>
          </div>
        </form>
      </div>

      <div
        v-if="deletingId"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
        @click.self="deletingId = null"
      >
        <div
          class="bg-white dark:bg-slate-900 rounded-xl shadow-xl max-w-sm w-full mx-4 p-6 space-y-4"
        >
          <h2 class="text-lg font-semibold">{{ t('users.delete') }}</h2>
          <p class="text-sm text-slate-500">
            {{
              t('users.delete_confirm', {
                name: users?.find((u) => u.id === deletingId)?.username ?? '',
              })
            }}
          </p>
          <div class="flex items-center gap-3">
            <button
              type="button"
              class="btn-primary !bg-red-600 !hover:bg-red-700 flex-1"
              @click="executeDelete(deletingId)"
            >
              {{ t('common.delete') }}
            </button>
            <button type="button" class="btn-secondary" @click="deletingId = null">
              {{ t('common.cancel') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </AppShell>
</template>
