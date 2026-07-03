import { createMiddleware } from 'hono/factory';
import { verifyAccessToken } from '../lib/jwt';
import type { AppContext } from '../types';

export const requireAuth = createMiddleware<AppContext>(async (c, next) => {
  const header = c.req.header('Authorization');
  if (!header?.startsWith('Bearer ')) {
    return c.json(
      {
        success: false,
        message: 'Unauthorized',
        data: null,
        errors: ['Missing or malformed Bearer token'],
        requestId: c.get('requestId') || '',
      },
      401
    );
  }

  try {
    const payload = await verifyAccessToken(header.slice(7), c.env.JWT_SECRET);
    c.set('userId', payload.sub);
    c.set('userRole', payload.role);
    await next();
  } catch {
    return c.json(
      {
        success: false,
        message: 'Token expired or invalid',
        data: null,
        errors: ['TOKEN_EXPIRED'],
        requestId: c.get('requestId') || '',
      },
      401
    );
  }
});
