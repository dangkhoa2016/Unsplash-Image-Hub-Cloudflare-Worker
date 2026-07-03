import type { ErrorHandler } from 'hono';

export const errorHandler: ErrorHandler = (err, c) => {
  console.error(`[ERROR] ${err.message}`, err.stack);
  return c.json(
    {
      success: false,
      message: c.env.ENVIRONMENT === 'development' ? err.message : 'Internal server error',
      data: null,
      errors: c.env.ENVIRONMENT === 'development' ? [err.stack || ''] : null,
      requestId: c.get('requestId') || '',
    },
    500
  );
};
