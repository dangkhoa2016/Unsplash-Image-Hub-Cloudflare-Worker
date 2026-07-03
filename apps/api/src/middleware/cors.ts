/**
 * CORS middleware driven by `ALLOWED_ORIGINS` (comma-separated env var).
 * The origin must be an exact match; "*" works for fully public APIs but we
 * avoid it here since the API uses Bearer tokens.
 */
import type { MiddlewareHandler } from 'hono';

const split = (env: string | undefined) =>
  (env ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const cors = (): MiddlewareHandler => {
  return async (c, next) => {
    const allowed = new Set(split(c.env.ALLOWED_ORIGINS));
    const origin = c.req.header('origin') ?? '';

    const headers: Record<string, string> = {
      Vary: 'Origin',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept-Language',
      'Access-Control-Expose-Headers': 'Content-Disposition',
      'Access-Control-Max-Age': '86400',
    };

    if (origin && allowed.has(origin)) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Access-Control-Allow-Credentials'] = 'true';
    }

    if (c.req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }
    await next();
    // Add CORS headers to the actual response as well.
    for (const [k, v] of Object.entries(headers)) c.header(k, v);
  };
};
