import type { Context } from 'hono';
import type { ZodError } from 'zod';
import { error } from '../lib/response';

export const zodHook = (
  result: { success: true; data: unknown } | { success: false; error: ZodError; data: unknown },
  c: Context
) => {
  if (!result.success) {
    return error(
      c,
      'Validation failed',
      400,
      result.error.issues.map((i) => i.message)
    );
  }
};
