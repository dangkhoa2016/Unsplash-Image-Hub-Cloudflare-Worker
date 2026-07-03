import { createMiddleware } from 'hono/factory';

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

const LOGIN_LIMIT: RateLimitConfig = { windowMs: 15 * 60 * 1000, maxRequests: 5 };
const GENERAL_LIMIT: RateLimitConfig = { windowMs: 60 * 1000, maxRequests: 100 };

async function checkRateLimit(
  kv: KVNamespace,
  key: string,
  config: RateLimitConfig
): Promise<boolean> {
  const now = Date.now();
  const windowKey = `${key}:${Math.floor(now / config.windowMs)}`;
  const count = parseInt((await kv.get(windowKey)) || '0', 10);
  if (count >= config.maxRequests) return false;
  await kv.put(windowKey, (count + 1).toString(), {
    expirationTtl: Math.ceil(config.windowMs / 1000),
  });
  return true;
}

export function rateLimit(config: RateLimitConfig) {
  return createMiddleware(async (c, next) => {
    if (!c.env.KV) {
      await next();
      return;
    }

    const ip = c.req.header('CF-Connecting-IP') || 'unknown';
    const allowed = await checkRateLimit(c.env.KV, `ratelimit:${ip}`, config);
    if (!allowed) {
      return c.json(
        {
          success: false,
          message: 'Too many requests',
          data: null,
          errors: ['RATE_LIMITED'],
          requestId: '',
        },
        429
      );
    }
    await next();
  });
}

export { LOGIN_LIMIT, GENERAL_LIMIT };
