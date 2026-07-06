import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CronLogRepository } from '../../src/repositories/cron-log.repository';

function createMockDb() {
  const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const get = vi.fn();
  return {
    insert: vi.fn(() => ({ values: vi.fn(() => ({ returning: vi.fn(() => ({ get })) })) })),
    update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn(() => ({ run })) })) })),
    delete: vi.fn(() => ({ where: vi.fn(() => ({ run })) })),
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          orderBy: vi.fn(() => ({
            limit: vi.fn(() => ({ get, all: vi.fn() })),
          })),
        })),
      })),
    })),
    _run: run,
    _get: get,
  };
}

describe('CronLogRepository', () => {
  let repo: CronLogRepository;
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = createMockDb();
    repo = new CronLogRepository(mockDb as any);
  });

  describe('create', () => {
    it('should insert a cron log entry', async () => {
      const entry = {
        id: 'log_1',
        jobName: 'cleanup',
        status: 'success' as const,
        startedAt: 1000,
        message: 'Running...',
      };
      mockDb._get.mockResolvedValue(entry);

      const result = await repo.create(entry);

      expect(result).toEqual(entry);
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('should update a cron log status', async () => {
      await repo.update('log_1', { status: 'failed' as const, message: 'Error', finishedAt: 2000 });

      expect(mockDb.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('deleteOlderThan', () => {
    it('should delete logs finished before timestamp', async () => {
      await repo.deleteOlderThan(1000);

      expect(mockDb.delete).toHaveBeenCalledTimes(1);
    });
  });

  describe('getLastRun', () => {
    it('should get the last successful run', async () => {
      const entry = {
        id: 'log_1',
        jobName: 'cleanup',
        status: 'success' as const,
        startedAt: 1000,
      };
      mockDb._get.mockResolvedValue(entry);

      const result = await repo.getLastRun('cleanup');

      expect(result).toEqual(entry);
    });
  });
});
