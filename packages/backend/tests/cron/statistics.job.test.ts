import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateStatistics } from '../../src/cron/statistics.job';

describe('generateStatistics', () => {
  let mockDb: any;

  beforeEach(() => {
    vi.clearAllMocks();
    let callCount = 0;
    mockDb = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          get: vi.fn(() => {
            const counts = [{ value: 3 }, { value: 42 }, { value: 15 }];
            const result = counts[callCount];
            callCount++;
            return result;
          }),
          where: vi.fn(() => ({
            get: vi.fn(() => ({ value: 15 })),
          })),
        })),
      })),
    };
  });

  it('should query users, images, and active tokens', async () => {
    await generateStatistics({}, mockDb);

    expect(mockDb.select).toHaveBeenCalledTimes(3);
  });

  it('should handle empty database', async () => {
    mockDb.select = vi.fn(() => ({
      from: vi.fn(() => ({
        get: vi.fn(() => null),
        where: vi.fn(() => ({
          get: vi.fn(() => null),
        })),
      })),
    }));

    await expect(generateStatistics({}, mockDb)).resolves.toBeUndefined();
  });
});
