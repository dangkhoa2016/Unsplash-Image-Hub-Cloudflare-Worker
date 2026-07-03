import { createMiddleware } from 'hono/factory';
import type { AppContext } from '../types';

export const requireRole = (...roles: string[]) =>
  createMiddleware<AppContext>(async (c, next) => {
    const userRole = c.get('userRole');
    if (!userRole || !roles.includes(userRole)) {
      return c.json(
        {
          success: false,
          message: 'Forbidden',
          data: null,
          errors: ['INSUFFICIENT_PERMISSIONS'],
          requestId: c.get('requestId') || '',
        },
        403
      );
    }
    await next();
  });

export const requireAdmin = requireRole('admin');
