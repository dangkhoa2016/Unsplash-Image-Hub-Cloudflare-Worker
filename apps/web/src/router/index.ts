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
    path: '/images/:id',
    name: 'image-detail',
    component: () => import('@/pages/ImageDetail.vue'),
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/pages/Settings.vue'),
    meta: { admin: true },
  },
  {
    path: '/bulk-download',
    name: 'bulk-download',
    component: () => import('@/pages/BulkDownload.vue'),
  },
  {
    path: '/users',
    name: 'users',
    component: () => import('@/pages/Users.vue'),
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
