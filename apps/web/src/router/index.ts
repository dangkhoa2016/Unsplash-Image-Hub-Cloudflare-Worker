/**
 * Router config. Routes are lazy so the login bundle stays small.
 * Guard: every route except /login requires an authenticated user.
 */
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/Login.vue'),
    meta: { public: true },
  },
  { path: '/', redirect: { name: 'dashboard' } },
  { path: '/dashboard', name: 'dashboard', component: () => import('@/pages/Dashboard.vue') },
  { path: '/images', name: 'images', component: () => import('@/pages/Images.vue') },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/pages/Settings.vue'),
    meta: { admin: true },
  },
  { path: '/:pathMatch(.*)*', redirect: { name: 'dashboard' } },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.initialized) await auth.restore();

  if (to.meta.public) return true;
  if (!auth.isAuthenticated) return { name: 'login', query: { next: to.fullPath } };
  if (to.meta.admin && !auth.isAdmin) return { name: 'dashboard' };
  return true;
});
