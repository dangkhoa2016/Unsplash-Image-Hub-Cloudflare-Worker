import { describe, it, expect } from 'vitest';
import { Hono } from 'hono';
import { requestId } from '../../src/middleware/request-id';

function createApp() {
  const app = new Hono();
  app.use('*', requestId);
  app.get('/test', (c) => c.json({ requestId: c.get('requestId') }));
  return app;
}

describe('requestId middleware', () => {
  it('sets requestId on context', async () => {
    const app = createApp();
    const res = await app.request('/test');
    const body = await res.json();

    expect(body.requestId).toBeDefined();
    expect(typeof body.requestId).toBe('string');
    expect(body.requestId).toMatch(/^req_/);
  });

  it('sets X-Request-Id response header', async () => {
    const app = createApp();
    const res = await app.request('/test');

    expect(res.headers.get('X-Request-Id')).toBeDefined();
    expect(res.headers.get('X-Request-Id')).toMatch(/^req_/);
  });

  it('generates unique IDs for each request', async () => {
    const app = createApp();

    const res1 = await app.request('/test');
    const res2 = await app.request('/test');
    const res3 = await app.request('/test');

    const id1 = res1.headers.get('X-Request-Id');
    const id2 = res2.headers.get('X-Request-Id');
    const id3 = res3.headers.get('X-Request-Id');

    expect(id1).not.toBe(id2);
    expect(id2).not.toBe(id3);
    expect(id1).not.toBe(id3);
  });

  it('sets requestId that matches expected format', async () => {
    const app = createApp();
    const res = await app.request('/test');
    const body = await res.json();
    const headerId = res.headers.get('X-Request-Id');

    expect(body.requestId).toBe(headerId);
  });
});
