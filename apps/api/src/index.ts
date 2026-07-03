/**
 * Cloudflare Worker entry — wires routes and the scheduled handler.
 *
 *   wrangler dev             — local D1 + secrets from .dev.vars
 *   wrangler deploy          — pushes to Cloudflare
 */
import './types';
import { Hono } from 'hono';
import { cors } from './middleware/cors';
import { errorHandler } from './middleware/error';
import { authRoutes } from './routes/auth';
import { imageRoutes } from './routes/images';
import { settingsRoutes } from './routes/settings';
import { healthRoutes } from './routes/health';
import { handleScheduled } from './cron/jobs';
import { err, ok } from './lib/response';

const app = new Hono();

app.use('*', cors());
app.onError(errorHandler);

// Health first (no auth, never blocked by maintenance)
app.route('/api', healthRoutes);

// Auth — login/refresh don't require auth; me/logout do (defined inside the router).
app.route('/api/auth', authRoutes);

// Everything else requires maintenance check.
app.use('/api/*', async (c, next) => {
  if (
    c.req.path.startsWith('/api/auth/') ||
    c.req.path === '/api/health' ||
    c.req.path === '/api/maintenance'
  ) {
    return next();
  }
  // Maintenance gate (non-admin get 503 when enabled).
  const row = await c.env.DB.prepare(
    `SELECT value FROM settings WHERE key = 'app.maintenance' LIMIT 1`
  ).first<{ value: string }>();
  let on = false;
  try {
    on = row ? Boolean(JSON.parse(row.value)) : false;
  } catch {
    on = row?.value === 'true';
  }
  if (!on) return next();
  const user = (() => {
    try {
      return c.get('user' as never);
    } catch {
      return null;
    }
  })();
  const isAdmin = user && (user as { role?: string }).role === 'admin';
  if (isAdmin) return next();
  return err(c, 503, 'maintenance', 'service is in maintenance mode');
});

app.route('/api/images', imageRoutes);
app.route('/api/settings', settingsRoutes);

app.get('/', (c) => ok(c, { name: 'cf-worker-api', api: '/api', health: '/api/health' }));

app.notFound((c) => err(c, 404, 'not_found', `no route for ${c.req.method} ${c.req.path}`));

export default {
  fetch: app.fetch,
  scheduled: handleScheduled,
} satisfies ExportedHandler<Env>;
