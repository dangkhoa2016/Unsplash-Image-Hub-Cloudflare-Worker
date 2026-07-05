import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExportService } from '../../src/services/export.service';

vi.mock('../../src/repositories/image.repository', () => {
  const mockFindAll = vi.fn();
  return {
    ImageRepository: vi.fn().mockImplementation(() => ({
      findAll: mockFindAll,
    })),
    __mockFindAll: mockFindAll,
  };
});

vi.mock('../../src/repositories/export-log.repository', () => {
  const mockCreate = vi.fn();
  return {
    ExportLogRepository: vi.fn().mockImplementation(() => ({
      create: mockCreate,
    })),
    __mockCreate: mockCreate,
  };
});

vi.mock('../../src/services/export/registry', () => ({
  getExportProvider: vi.fn(),
}));

vi.mock('../../src/lib/crypto', () => ({
  generateId: vi.fn().mockReturnValue('export_1'),
}));

import { __mockFindAll as __mockImageFindAll } from '../../src/repositories/image.repository';
import { __mockCreate as __mockLogCreate } from '../../src/repositories/export-log.repository';
import { getExportProvider } from '../../src/services/export/registry';

const mockExportResult = { content: 'exported data', mimeType: 'application/json', filename: 'images.json' };

describe('ExportService', () => {
  let service: ExportService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ExportService({} as any);
  });

  describe('exportImages', () => {
    it('should return export result for supported format', async () => {
      (getExportProvider as ReturnType<typeof vi.fn>).mockReturnValue({
        export: vi.fn().mockReturnValue(mockExportResult),
      });
      __mockImageFindAll.mockResolvedValue({
        items: [{ id: 'img_1', filename: 'photo.jpg', sourceUrl: 'https://example.com/photo' }],
        total: 1,
      });

      const result = await service.exportImages({ format: 'json', limit: 50 });

      expect(result).toEqual(mockExportResult);
      expect(__mockLogCreate).toHaveBeenCalledTimes(1);
    });

    it('should return null for unsupported format', async () => {
      (getExportProvider as ReturnType<typeof vi.fn>).mockReturnValue(undefined);
      const result = await service.exportImages({ format: 'unknown', limit: 50 });
      expect(result).toBeNull();
      expect(__mockLogCreate).not.toHaveBeenCalled();
    });

    it('should pass userId to log entry', async () => {
      (getExportProvider as ReturnType<typeof vi.fn>).mockReturnValue({
        export: vi.fn().mockReturnValue(mockExportResult),
      });
      __mockImageFindAll.mockResolvedValue({ items: [], total: 0 });

      await service.exportImages({ format: 'csv', limit: 10 }, 'user_1');

      expect(__mockLogCreate).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user_1' })
      );
    });

    it('should handle empty image results', async () => {
      (getExportProvider as ReturnType<typeof vi.fn>).mockReturnValue({
        export: vi.fn().mockReturnValue({ content: '', mimeType: 'text/plain', filename: 'empty.txt' }),
      });
      __mockImageFindAll.mockResolvedValue({ items: [], total: 0 });

      const result = await service.exportImages({ format: 'txt', limit: 10 });

      expect(result).not.toBeNull();
      expect(__mockLogCreate).toHaveBeenCalledWith(
        expect.objectContaining({ imageCount: 0 })
      );
    });
  });
});
