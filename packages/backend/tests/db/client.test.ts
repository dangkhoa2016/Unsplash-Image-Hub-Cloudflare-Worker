import { describe, it, expect, vi } from 'vitest';

vi.mock('drizzle-orm/d1', () => ({
  drizzle: vi.fn(() => ({ mockDb: true })),
}));

vi.mock('../../src/db/schema', () => ({}));

import { createDb } from '../../src/db/client';
import { drizzle } from 'drizzle-orm/d1';

describe('createDb', () => {
  it('should return a drizzle instance', () => {
    const db = createDb({} as any);
    expect(db).toEqual({ mockDb: true });
    expect(drizzle).toHaveBeenCalled();
  });
});
