import { describe, it, expect } from 'vitest';
import { Hono } from 'hono';
import { signAccessToken } from '../../src/lib/jwt';
import { requireAuth } from '../../src/middleware/auth.middleware';

const JWT_SECRET = 'test_secret_key_for_testing';

function createApp() {
  const app = new Hono();
  app.get('/test', requireAuth, (c) => c.json({ success: true }));
  return app;
}

describe('requireAuth middleware', () => {
  it('returns 401 when Authorization header is missing', async () => {
    const app = createApp();
    const res = await app.request('/test');
    expect(res.status).toBe(401);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toBe('Unauthorized');
    expect(body.errors).toContain('Missing or malformed Bearer token');
  });

  it('returns 401 when Authorization header is not Bearer', async () => {
    const app = createApp();
    const res = await app.request('/test', {
      headers: { Authorization: 'Basic token' },
    });
    expect(res.status).toBe(401);

    const body = await res.json();
    expect(body.errors).toContain('Missing or malformed Bearer token');
  });

  it('calls next and sets userId and userRole when token is valid', async () => {
    const token = await signAccessToken({ sub: 'user_1', role: 'admin' }, JWT_SECRET);

    const app = new Hono();
    app.get('/test', requireAuth, (c) => {
      return c.json({
        success: true,
        userId: c.get('userId'),
        userRole: c.get('userRole'),
      });
    });

    const res = await app.request(
      '/test',
      { headers: { Authorization: `Bearer ${token}` } },
      { JWT_SECRET }
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.userId).toBe('user_1');
    expect(body.userRole).toBe('admin');
  });

  it('returns 401 when token is expired or invalid', async () => {
    const app = createApp();
    const res = await app.request(
      '/test',
      { headers: { Authorization: 'Bearer invalid_token_here' } },
      { JWT_SECRET }
    );

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.message).toBe('Token expired or invalid');
    expect(body.errors).toContain('TOKEN_EXPIRED');
  });
});
