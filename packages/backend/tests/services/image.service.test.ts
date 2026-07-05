import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ImageService } from '../../src/services/image.service';

vi.mock('../../src/repositories/image.repository', () => {
  const mockFindAll = vi.fn();
  const mockFindById = vi.fn();
  const mockFindByImageId = vi.fn();
  const mockFindByChecksum = vi.fn();
  const mockCreate = vi.fn();
  const mockUpdate = vi.fn();
  const mockDelete = vi.fn();
  const mockGetTags = vi.fn();
  const mockSetTags = vi.fn();
  return {
    ImageRepository: vi.fn().mockImplementation(() => ({
      findAll: mockFindAll,
      findById: mockFindById,
      findByImageId: mockFindByImageId,
      findByChecksum: mockFindByChecksum,
      create: mockCreate,
      update: mockUpdate,
      delete: mockDelete,
      getTags: mockGetTags,
      setTags: mockSetTags,
    })),
    __mockFindAll: mockFindAll,
    __mockFindById: mockFindById,
    __mockFindByImageId: mockFindByImageId,
    __mockFindByChecksum: mockFindByChecksum,
    __mockCreate: mockCreate,
    __mockUpdate: mockUpdate,
    __mockDelete: mockDelete,
    __mockGetTags: mockGetTags,
    __mockSetTags: mockSetTags,
  };
});

vi.mock('../../src/lib/crypto', () => ({
  generateId: vi.fn().mockReturnValue('img_123'),
}));

import {
  __mockFindAll,
  __mockFindById,
  __mockFindByImageId,
  __mockFindByChecksum,
  __mockCreate,
  __mockUpdate,
  __mockDelete,
  __mockGetTags,
  __mockSetTags,
} from '../../src/repositories/image.repository';

const mockImageRow = {
  id: 'img_1',
  imageId: 'unsplash_abc',
  filename: 'photo.jpg',
  title: 'Test Photo',
  description: null,
  width: 1920,
  height: 1080,
  resolution: '1920x1080',
  mimeType: 'image/jpeg',
  license: 'unsplash',
  photographer: null,
  sourceUrl: 'https://unsplash.com/photos/abc',
  storageKey: null,
  checksumSha256: 'abc123',
  sizeBytes: 500000,
  status: 'active' as const,
  createdAt: 1000,
  updatedAt: 1000,
};

describe('ImageService', () => {
  let service: ImageService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ImageService({} as any);
  });

  describe('list', () => {
    it('should return paginated images with tags', async () => {
      const items = [mockImageRow, { ...mockImageRow, id: 'img_2' }];
      __mockFindAll.mockResolvedValue({ items, total: 2 });
      __mockGetTags.mockResolvedValue(['nature', 'sunset']);

      const result = await service.list({ page: 1, limit: 20, sort: 'newest' });

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.items[0].tags).toEqual(['nature', 'sunset']);
      expect(__mockGetTags).toHaveBeenCalledTimes(2);
    });

    it('should return empty list when no images', async () => {
      __mockFindAll.mockResolvedValue({ items: [], total: 0 });
      const result = await service.list({ page: 1, limit: 20, sort: 'newest' });
      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('getById', () => {
    it('should return image with tags', async () => {
      __mockFindById.mockResolvedValue(mockImageRow);
      __mockGetTags.mockResolvedValue(['nature']);

      const result = await service.getById('img_1');
      expect(result).not.toBeNull();
      expect(result!.tags).toEqual(['nature']);
      expect(result!.filename).toBe('photo.jpg');
    });

    it('should return null for missing image', async () => {
      __mockFindById.mockResolvedValue(null);
      const result = await service.getById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('getByImageId', () => {
    it('should return image by unsplash ID with tags', async () => {
      __mockFindByImageId.mockResolvedValue(mockImageRow);
      __mockGetTags.mockResolvedValue(['nature']);

      const result = await service.getByImageId('unsplash_abc');
      expect(result).not.toBeNull();
      expect(result!.tags).toEqual(['nature']);
    });

    it('should return null for missing unsplash ID', async () => {
      __mockFindByImageId.mockResolvedValue(null);
      const result = await service.getByImageId('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a new image with tags', async () => {
      __mockFindByChecksum.mockResolvedValue(null);
      __mockCreate.mockResolvedValue(mockImageRow);
      __mockGetTags.mockResolvedValue(['nature', 'ocean']);

      const result = await service.create({
        imageId: 'unsplash_abc',
        filename: 'photo.jpg',
        sourceUrl: 'https://unsplash.com/photos/abc',
        tags: ['nature', 'ocean'],
      });

      expect(result).not.toBeNull();
      expect(result!.tags).toEqual(['nature', 'ocean']);
      expect(__mockCreate).toHaveBeenCalledTimes(1);
      expect(__mockSetTags).toHaveBeenCalledWith('img_1', ['nature', 'ocean']);
    });

    it('should return null for duplicate checksum', async () => {
      __mockFindByChecksum.mockResolvedValue(mockImageRow);
      const result = await service.create({
        imageId: 'unsplash_abc',
        filename: 'photo.jpg',
        sourceUrl: 'https://unsplash.com/photos/abc',
        checksumSha256: 'abc123',
      });
      expect(result).toBeNull();
      expect(__mockCreate).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update image fields and return updated image', async () => {
      __mockFindById.mockResolvedValue(mockImageRow);
      __mockUpdate.mockResolvedValue(undefined);
      __mockGetTags.mockResolvedValue(['updated-tag']);

      const updatedFind = { ...mockImageRow, title: 'Updated Title' };
      __mockFindById.mockResolvedValueOnce(mockImageRow); // first call - exists check
      __mockFindById.mockResolvedValueOnce(updatedFind);  // after update re-fetch

      const result = await service.update('img_1', { title: 'Updated Title' });

      expect(result).not.toBeNull();
      expect(result!.title).toBe('Updated Title');
      expect(__mockUpdate).toHaveBeenCalledWith('img_1', { title: 'Updated Title' });
    });

    it('should return null for missing image', async () => {
      __mockFindById.mockResolvedValue(null);
      const result = await service.update('nonexistent', { title: 'New' });
      expect(result).toBeNull();
      expect(__mockUpdate).not.toHaveBeenCalled();
    });

    it('should skip update when no fields change', async () => {
      __mockFindById.mockResolvedValue(mockImageRow);

      const result = await service.update('img_1', {});

      expect(result).not.toBeNull();
      expect(__mockUpdate).not.toHaveBeenCalled();
    });

    it('should handle null field values', async () => {
      __mockFindById.mockResolvedValue(mockImageRow);
      __mockFindById.mockResolvedValueOnce(mockImageRow);
      __mockFindById.mockResolvedValueOnce({ ...mockImageRow, title: null });
      __mockGetTags.mockResolvedValue([]);

      const result = await service.update('img_1', { title: null });

      expect(result).not.toBeNull();
      expect(__mockUpdate).toHaveBeenCalledWith('img_1', { title: null });
    });

    it('should set tags when provided', async () => {
      __mockFindById.mockResolvedValue(mockImageRow);
      __mockFindById.mockResolvedValueOnce(mockImageRow);
      __mockFindById.mockResolvedValueOnce(mockImageRow);
      __mockGetTags.mockResolvedValue(['tag1', 'tag2']);

      const result = await service.update('img_1', { tags: ['tag1', 'tag2'] });

      expect(result).not.toBeNull();
      expect(__mockSetTags).toHaveBeenCalledWith('img_1', ['tag1', 'tag2']);
    });
  });

  describe('delete', () => {
    it('should delete existing image and return true', async () => {
      __mockFindById.mockResolvedValue(mockImageRow);
      const result = await service.delete('img_1');
      expect(result).toBe(true);
      expect(__mockDelete).toHaveBeenCalledWith('img_1');
    });

    it('should return false for missing image', async () => {
      __mockFindById.mockResolvedValue(null);
      const result = await service.delete('nonexistent');
      expect(result).toBe(false);
      expect(__mockDelete).not.toHaveBeenCalled();
    });
  });
});
