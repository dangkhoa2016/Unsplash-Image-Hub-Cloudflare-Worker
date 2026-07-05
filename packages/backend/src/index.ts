import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import type { AppContext } from './types';
import type { Env } from './env';
import { requestId } from './middleware/request-id';
import { errorHandler } from './middleware/error-handler';
import { success, error } from './lib/response';
import api from './api';
import { cronHandler } from './cron';

const app = new Hono<AppContext>();

app.use('*', logger());
app.use('*', requestId);
app.use(
  '*',
  cors({
    origin: (origin) => origin,
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['Content-Length', 'Content-Disposition'],
    maxAge: 600,
  })
);

app.get('/health', (c) => success(c, { status: 'ok' }));

app.route('/api', api);

app.notFound((c) => error(c, `Route not found: ${c.req.method} ${c.req.path}`, 404));

app.onError(errorHandler);

export default {
  fetch: app.fetch,
  async scheduled(event: ScheduledEvent, env: Env) {
    await cronHandler(event, env as unknown as Record<string, unknown>);
  },
};
