/**
 * Tiny helpers for typed responses and error mapping.
 * Keeps the route bodies free of repetitive `c.json({ data: ... })`.
 */
import type { Context } from 'hono';

export const ok = <T>(c: Context, data: T) => c.json({ data });

export const err = (
  c: Context,
  status: 400 | 401 | 403 | 404 | 409 | 422 | 500 | 503,
  code: string,
  message: string,
  details?: unknown
) =>
  c.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    status
  );

export const parseMs = (s: string | undefined, fallback: number) => {
  if (!s) return fallback;
  const n = parseInt(s, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const nowMs = () => Date.now();
