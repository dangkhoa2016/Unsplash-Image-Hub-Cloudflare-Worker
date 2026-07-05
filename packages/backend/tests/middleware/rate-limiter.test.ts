import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { rateLimit, LOGIN_LIMIT, GENERAL_LIMIT } from '../../src/middleware/rate-limiter';

function createApp(kv?: any) {
  const app = new Hono();
  app.get('/test', rateLimit(LOGIN_LIMIT), (c) => c.json({ success: true }));
  return app;
}

describe('rateLimit middleware', () => {
  let mockKv: { get: ReturnType<typeof vi.fn>; put: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockKv = {
      get: vi.fn(),
      put: vi.fn(),
    };
  });

  it('calls next when KV is not available', async () => {
    const app = createApp();
    const res = await app.request('/test', undefined, {} as any);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('allows request within rate limit', async () => {
    mockKv.get.mockResolvedValue('0');
    const app = createApp(mockKv);

    const res = await app.request('/test', undefined, { KV: mockKv } as any);
    expect(res.status).toBe(200);

    expect(mockKv.put).toHaveBeenCalledTimes(1);
  });

  it('returns 429 when rate limit exceeded', async () => {
    mockKv.get.mockResolvedValue('5');
    const app = createApp(mockKv);

    const res = await app.request('/test', undefined, { KV: mockKv } as any);
    expect(res.status).toBe(429);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.message).toBe('Too many requests');
    expect(body.errors).toContain('RATE_LIMITED');
  });

  it('increments counter for each request within limit', async () => {
    mockKv.get.mockResolvedValue('2');
    const app = createApp(mockKv);

    await app.request('/test', undefined, { KV: mockKv } as any);
    expect(mockKv.put).toHaveBeenCalledWith(
      expect.stringContaining('ratelimit:'),
      '3',
      expect.objectContaining({ expirationTtl: expect.any(Number) })
    );

    mockKv.get.mockResolvedValue('3');
    await app.request('/test', undefined, { KV: mockKv } as any);
    expect(mockKv.put).toHaveBeenLastCalledWith(
      expect.stringContaining('ratelimit:'),
      '4',
      expect.objectContaining({ expirationTtl: expect.any(Number) })
    );
  });

  it('handles missing KV value gracefully', async () => {
    mockKv.get.mockResolvedValue(null);
    const app = createApp(mockKv);

    const res = await app.request('/test', undefined, { KV: mockKv } as any);
    expect(res.status).toBe(200);

    expect(mockKv.put).toHaveBeenCalledWith(
      expect.stringContaining('ratelimit:'),
      '1',
      expect.objectContaining({ expirationTtl: expect.any(Number) })
    );
  });

  it('exports LOGIN_LIMIT and GENERAL_LIMIT constants', () => {
    expect(LOGIN_LIMIT).toEqual({ windowMs: 15 * 60 * 1000, maxRequests: 5 });
    expect(GENERAL_LIMIT).toEqual({ windowMs: 60 * 1000, maxRequests: 100 });
  });
});
