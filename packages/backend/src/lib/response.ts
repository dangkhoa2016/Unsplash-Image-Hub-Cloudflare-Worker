import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

let requestIdCounter = 0;

function generateRequestId(): string {
  requestIdCounter++;
  return `req_${Date.now().toString(36)}_${requestIdCounter.toString(36)}`;
}

export function success<T>(
  c: Context,
  data: T,
  message = 'OK',
  status: ContentfulStatusCode = 200
) {
  return c.json(
    {
      success: true,
      message,
      data,
      errors: null,
      requestId: generateRequestId(),
    } as const,
    status
  );
}

export function error(
  c: Context,
  message: string,
  status: ContentfulStatusCode = 400,
  errors: string[] | null = null
) {
  return c.json(
    {
      success: false,
      message,
      data: null,
      errors,
      requestId: generateRequestId(),
    } as const,
    status
  );
}
