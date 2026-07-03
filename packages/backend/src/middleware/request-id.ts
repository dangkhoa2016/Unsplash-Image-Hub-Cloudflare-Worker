import { createMiddleware } from 'hono/factory';
import type { AppContext } from '../types';

let counter = 0;

export const requestId = createMiddleware<AppContext>(async (c, next) => {
  counter++;
  const id = `req_${Date.now().toString(36)}_${counter.toString(36)}`;
  c.set('requestId', id);
  c.header('X-Request-Id', id);
  await next();
});
