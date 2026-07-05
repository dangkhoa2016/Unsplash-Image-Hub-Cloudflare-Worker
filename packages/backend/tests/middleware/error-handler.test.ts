import { describe, it, expect, vi } from 'vitest';
import { Hono } from 'hono';
import { errorHandler } from '../../src/middleware/error-handler';

function createApp(environment: string) {
  const app = new Hono();
  app.onError(errorHandler);
  app.get('/error', () => {
    throw new Error('Test error message');
  });
  return app;
}

describe('errorHandler middleware', () => {
  it('returns 500 with generic error message in non-development environment', async () => {
    const app = createApp('production');
    const res = await app.request('/error', undefined, { ENVIRONMENT: 'production' } as any);
    expect(res.status).toBe(500);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toBe('Internal server error');
    expect(body.data).toBeNull();
    expect(body.errors).toBeNull();
  });

  it('returns 500 with error details in development environment', async () => {
    const app = createApp('development');
    const res = await app.request('/error', undefined, { ENVIRONMENT: 'development' } as any);
    expect(res.status).toBe(500);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toBe('Test error message');
    expect(body.data).toBeNull();
    expect(body.errors).not.toBeNull();
    expect(body.errors![0]).toContain('Error: Test error message');
  });

  it('includes requestId in response when set', async () => {
    const app = new Hono();
    app.use('*', async (c, next) => {
      c.set('requestId', 'test_req_id');
      await next();
    });
    app.onError(errorHandler);
    app.get('/error', () => {
      throw new Error('Test error');
    });

    const res = await app.request('/error', undefined, { ENVIRONMENT: 'production' } as any);
    const body = await res.json();
    expect(body.requestId).toBe('test_req_id');
  });

  it('handles error without stack trace in development mode', async () => {
    const app = new Hono();
    app.onError(errorHandler);
    app.get('/error', () => {
      const err = new Error('Test error');
      delete err.stack;
      throw err;
    });

    const res = await app.request('/error', undefined, { ENVIRONMENT: 'development' } as any);
    expect(res.status).toBe(500);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.errors).toEqual(['']);
  });
});
