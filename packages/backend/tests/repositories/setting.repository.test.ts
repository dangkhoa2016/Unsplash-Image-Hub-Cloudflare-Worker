import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SettingRepository } from '../../src/repositories/setting.repository';

function createMockDb() {
  const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const get = vi.fn();
  const all = vi.fn();
  const returning = vi.fn(() => ({ get }));
  return {
    insert: vi.fn(() => ({
      values: vi.fn(() => ({ onConflictDoUpdate: vi.fn(() => ({ returning, run })) })),
    })),
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({ get, all })),
        all,
      })),
    })),
    _run: run,
    _get: get,
    _all: all,
  };
}

const mockSetting = {
  key: 'site_name',
  value: 'Image Hub',
  type: 'string' as const,
  description: null,
  isPublic: true,
  updatedBy: null,
  updatedAt: 1000,
};

describe('SettingRepository', () => {
  let repo: SettingRepository;
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = createMockDb();
    repo = new SettingRepository(mockDb as any);
  });

  describe('findByKey', () => {
    it('should find setting by key', async () => {
      mockDb._get.mockResolvedValue(mockSetting);
      const result = await repo.findByKey('site_name');
      expect(result).toEqual(mockSetting);
    });
  });

  describe('findAll', () => {
    it('should return all settings', async () => {
      mockDb._all.mockResolvedValue([mockSetting]);
      const result = await repo.findAll();
      expect(result).toHaveLength(1);
    });

    it('should return only public settings when isPublicOnly is true', async () => {
      mockDb._all.mockResolvedValue([mockSetting]);
      const result = await repo.findAll(true);
      expect(result).toHaveLength(1);
    });
  });

  describe('upsert', () => {
    it('should insert or update a setting', async () => {
      mockDb._get.mockResolvedValue(mockSetting);
      const result = await repo.upsert({ key: 'site_name', value: 'New Name' });
      expect(result).toEqual(mockSetting);
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });
  });

  describe('bulkUpsert', () => {
    it('should upsert multiple settings', async () => {
      await repo.bulkUpsert([
        { key: 'site_name', value: 'New Name' },
        { key: 'max_upload', value: '10' },
      ]);
      // Each entry calls insert().values().onConflictDoUpdate().run()
      expect(mockDb.insert).toHaveBeenCalledTimes(2);
    });

    it('should accept updatedBy parameter', async () => {
      await repo.bulkUpsert([{ key: 'site_name', value: 'New' }], 'admin_1');
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });
  });
});
