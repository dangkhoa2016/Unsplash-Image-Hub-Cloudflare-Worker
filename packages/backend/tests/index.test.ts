import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

vi.mock('../src/api', () => {
  const mockApi = new Hono();
  mockApi.get('/v1/test', (c) => c.json({ success: true, data: {} }));
  return { default: mockApi };
});

vi.mock('../src/cron', () => ({
  cronHandler: vi.fn(),
}));

import { cronHandler } from '../src/cron';
import appModule from '../src/index';

const app = appModule;
const ENV = { JWT_SECRET: 'test_secret', DB: {}, KV: {}, ENVIRONMENT: 'test' };

describe('App Entry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /health returns 200 with ok status', async () => {
    const res = await app.fetch(new Request('http://localhost/health'), ENV);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe('ok');
  });

  it('returns 404 for nonexistent route', async () => {
    const res = await app.fetch(new Request('http://localhost/nonexistent'), ENV);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.message).toContain('Route not found');
  });

  it('scheduled handler calls cronHandler', async () => {
    const event = { cron: '0 * * * *', type: 'scheduled' } as ScheduledEvent;
    await app.scheduled(event, ENV as any);
    expect(cronHandler).toHaveBeenCalledWith(event, ENV);
  });
});
