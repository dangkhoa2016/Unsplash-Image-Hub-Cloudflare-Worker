/**
 * Global error → JSON envelope.
 */
import type { ErrorHandler } from 'hono';
import { err } from '../lib/response';

export const errorHandler: ErrorHandler = (e, c) => {
  console.error('[error]', e);
  return err(c, 500, 'internal_error', 'unexpected server error');
};
