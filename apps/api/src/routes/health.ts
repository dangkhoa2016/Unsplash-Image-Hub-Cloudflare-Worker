/**
 * Health and maintenance endpoints.
 *
 *   GET /api/health    → 200 always (used by uptime checks, ignores maintenance)
 *   GET /api/maintenance → reflects current setting
 */
import { Hono } from 'hono';
import { ok } from '../lib/response';

export const healthRoutes = new Hono();

healthRoutes.get('/health', (c) => ok(c, { status: 'ok', env: c.env.ENV ?? 'unknown' }));

healthRoutes.get('/maintenance', async (c) => {
  const row = await c.env.DB.prepare(
    `SELECT value FROM settings WHERE key = 'app.maintenance' LIMIT 1`
  ).first<{ value: string }>();

  let enabled = false;
  try {
    enabled = row ? Boolean(JSON.parse(row.value)) : false;
  } catch {
    enabled = row?.value === 'true';
  }
  return ok(c, { maintenance: enabled });
});
