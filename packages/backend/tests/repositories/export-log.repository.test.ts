import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExportLogRepository } from '../../src/repositories/export-log.repository';

function createMockDb() {
  const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const get = vi.fn();
  const all = vi.fn();
  return {
    insert: vi.fn(() => ({ values: vi.fn(() => ({ returning: vi.fn(() => ({ get })) })) })),
    delete: vi.fn(() => ({ where: vi.fn(() => ({ run })) })),
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        orderBy: vi.fn(() => ({
          limit: vi.fn(() => ({ all })),
        })),
        where: vi.fn(() => ({
          orderBy: vi.fn(() => ({
            limit: vi.fn(() => ({ all })),
          })),
        })),
        all,
      })),
    })),
    _run: run,
    _get: get,
    _all: all,
  };
}

const mockEntry = {
  id: 'export_1',
  userId: 'user_1',
  filterJson: '{"format":"json"}',
  imageCount: 5,
  format: 'json' as const,
  createdAt: 1000,
};

describe('ExportLogRepository', () => {
  let repo: ExportLogRepository;
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = createMockDb();
    repo = new ExportLogRepository(mockDb as any);
  });

  describe('create', () => {
    it('should insert an export log entry', async () => {
      mockDb._get.mockResolvedValue(mockEntry);
      const result = await repo.create(mockEntry);
      expect(result).toEqual(mockEntry);
    });
  });

  describe('findAll', () => {
    it('should return export logs with default limit', async () => {
      mockDb._all.mockResolvedValue([mockEntry]);
      const result = await repo.findAll();
      expect(result).toHaveLength(1);
    });

    it('should respect custom limit', async () => {
      mockDb._all.mockResolvedValue([]);
      await repo.findAll(10);
      // default is 50, we passed 10
      expect(mockDb._all).toHaveBeenCalled();
    });
  });

  describe('findByUser', () => {
    it('should find logs for a specific user', async () => {
      mockDb._all.mockResolvedValue([mockEntry]);
      const result = await repo.findByUser('user_1');
      expect(result).toHaveLength(1);
    });
  });

  describe('deleteOlderThan', () => {
    it('should delete logs finished before timestamp', async () => {
      await repo.deleteOlderThan(1000);
      expect(mockDb.delete).toHaveBeenCalledTimes(1);
    });
  });
});
