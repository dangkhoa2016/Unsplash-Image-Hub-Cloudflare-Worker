/**
 * JWT bearer auth middleware.
 *
 *   app.use('/api/*', auth({ optional: false }))
 *   app.use('/api/public/*', auth({ optional: true }))
 *
 * Sets `c.var.user = { id, role }` if verified.
 */
import type { MiddlewareHandler } from 'hono';
import { verifyAccessToken } from '../lib/jwt';
import { err } from '../lib/response';

export interface AuthOpts {
  optional?: boolean;
  adminOnly?: boolean;
}

export interface AuthVar {
  user: { id: number; role: 'admin' | 'user' } | null;
}

export const auth = (opts: AuthOpts = {}): MiddlewareHandler => {
  return async (c, next) => {
    const header = c.req.header('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    c.set('user', null as unknown as never);

    if (scheme !== 'Bearer' || !token) {
      if (opts.optional) return next();
      return err(c, 401, 'unauthorized', 'missing or malformed Bearer token');
    }

    try {
      const payload = await verifyAccessToken(token, c.env.JWT_ACCESS_SECRET);
      const id = parseInt(payload.sub, 10);
      if (!Number.isFinite(id)) throw new Error('bad sub');
      c.set('user', { id, role: payload.role });

      if (opts.adminOnly && payload.role !== 'admin') {
        return err(c, 403, 'forbidden', 'admin role required');
      }
      return next();
    } catch {
      return err(c, 401, 'unauthorized', 'invalid or expired token');
    }
  };
};
