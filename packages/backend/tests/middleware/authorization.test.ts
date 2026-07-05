import { describe, it, expect } from 'vitest';
import { Hono } from 'hono';
import { requireRole, requireAdmin } from '../../src/middleware/authorization';

function createRoleApp(userRole?: string) {
  const app = new Hono();
  app.use('*', async (c, next) => {
    if (userRole) c.set('userRole', userRole as any);
    await next();
  });
  app.get('/admin', requireRole('admin'), (c) => c.json({ ok: true }));
  return app;
}

function createAdminApp(userRole?: string) {
  const app = new Hono();
  app.use('*', async (c, next) => {
    if (userRole) c.set('userRole', userRole as any);
    await next();
  });
  app.get('/admin', requireAdmin, (c) => c.json({ ok: true }));
  return app;
}

describe('requireRole middleware', () => {
  it('returns 403 when userRole is not set', async () => {
    const app = createRoleApp();
    const res = await app.request('/admin');
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toBe('Forbidden');
    expect(body.errors).toContain('INSUFFICIENT_PERMISSIONS');
  });

  it('returns 403 when userRole does not match required roles', async () => {
    const app = createRoleApp('user');
    const res = await app.request('/admin');
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.errors).toContain('INSUFFICIENT_PERMISSIONS');
  });

  it('calls next when userRole matches a required role', async () => {
    const app = createRoleApp('admin');
    const res = await app.request('/admin');
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.ok).toBe(true);
  });

  it('requireAdmin only allows admin role', async () => {
    const appUser = createAdminApp('user');
    const resUser = await appUser.request('/admin');
    expect(resUser.status).toBe(403);

    const appViewer = createAdminApp('viewer');
    const resViewer = await appViewer.request('/admin');
    expect(resViewer.status).toBe(403);

    const appAdmin = createAdminApp('admin');
    const resAdmin = await appAdmin.request('/admin');
    expect(resAdmin.status).toBe(200);
  });
});
