import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SettingService } from '../../src/services/setting.service';

vi.mock('../../src/repositories/setting.repository', () => {
  const mockFindAll = vi.fn();
  const mockFindByKey = vi.fn();
  const mockUpsert = vi.fn();
  const mockBulkUpsert = vi.fn();
  return {
    SettingRepository: vi.fn().mockImplementation(() => ({
      findAll: mockFindAll,
      findByKey: mockFindByKey,
      upsert: mockUpsert,
      bulkUpsert: mockBulkUpsert,
    })),
    __mockFindAll: mockFindAll,
    __mockFindByKey: mockFindByKey,
    __mockUpsert: mockUpsert,
    __mockBulkUpsert: mockBulkUpsert,
  };
});

import {
  __mockFindAll,
  __mockFindByKey,
  __mockUpsert,
  __mockBulkUpsert,
} from '../../src/repositories/setting.repository';

describe('SettingService', () => {
  let service: SettingService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new SettingService({} as any);
  });

  describe('getPublic', () => {
    it('should fetch public settings only', async () => {
      __mockFindAll.mockResolvedValue([{ key: 'site_name', value: 'Image Hub', isPublic: true }]);
      const result = await service.getPublic();
      expect(result).toHaveLength(1);
      expect(__mockFindAll).toHaveBeenCalledWith(true);
    });
  });

  describe('getAll', () => {
    it('should fetch all settings', async () => {
      __mockFindAll.mockResolvedValue([
        { key: 'site_name', value: 'Image Hub', isPublic: true },
        { key: 'secret_key', value: 'hidden', isPublic: false },
      ]);
      const result = await service.getAll();
      expect(result).toHaveLength(2);
      expect(__mockFindAll).toHaveBeenCalledWith(false);
    });
  });

  describe('getByKey', () => {
    it('should return setting by key', async () => {
      __mockFindByKey.mockResolvedValue({ key: 'site_name', value: 'Image Hub' });
      const result = await service.getByKey('site_name');
      expect(result).not.toBeNull();
      expect(result!.value).toBe('Image Hub');
    });

    it('should return null for missing key', async () => {
      __mockFindByKey.mockResolvedValue(undefined);
      const result = await service.getByKey('nonexistent');
      expect(result).toBeUndefined();
    });
  });

  describe('updateSingle', () => {
    it('should upsert a single setting', async () => {
      __mockUpsert.mockResolvedValue({ key: 'site_name', value: 'New Name' });
      const result = await service.updateSingle('site_name', 'New Name', 'admin_1');
      expect(__mockUpsert).toHaveBeenCalledWith({
        key: 'site_name',
        value: 'New Name',
        updatedBy: 'admin_1',
      });
      expect(result.value).toBe('New Name');
    });
  });

  describe('updateBulk', () => {
    it('should bulk upsert and return all settings', async () => {
      __mockBulkUpsert.mockResolvedValue(undefined);
      __mockFindAll.mockResolvedValue([
        { key: 'site_name', value: 'New Name' },
        { key: 'max_upload', value: '10' },
      ]);

      const entries = [
        { key: 'site_name', value: 'New Name' },
        { key: 'max_upload', value: '10' },
      ];
      const result = await service.updateBulk(entries, 'admin_1');

      expect(__mockBulkUpsert).toHaveBeenCalledWith(entries, 'admin_1');
      expect(result).toHaveLength(2);
    });
  });
});
