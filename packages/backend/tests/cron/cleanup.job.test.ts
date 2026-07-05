import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanupExpiredTokens } from '../../src/cron/cleanup.job';

describe('cleanupExpiredTokens', () => {
  let mockDb: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = {
      delete: vi.fn(() => ({
        where: vi.fn(() => ({
          run: vi.fn().mockResolvedValue({ meta: { changes: 5 } }),
        })),
      })),
    };
  });

  it('should delete expired tokens and old export logs', async () => {
    await cleanupExpiredTokens({}, mockDb);

    expect(mockDb.delete).toHaveBeenCalledTimes(2);
  });

  it('should handle zero deletions gracefully', async () => {
    mockDb.delete = vi.fn(() => ({
      where: vi.fn(() => ({
        run: vi.fn().mockResolvedValue({ meta: { changes: 0 } }),
      })),
    }));

    await expect(cleanupExpiredTokens({}, mockDb)).resolves.toBeUndefined();
  });

  it('should not throw when meta is missing', async () => {
    mockDb.delete = vi.fn(() => ({
      where: vi.fn(() => ({
        run: vi.fn().mockResolvedValue({}),
      })),
    }));

    await expect(cleanupExpiredTokens({}, mockDb)).resolves.toBeUndefined();
  });
});
