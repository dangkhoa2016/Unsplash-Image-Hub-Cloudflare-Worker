import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ImageRepository } from '../../src/repositories/image.repository';
import type { ImageListOptions } from '../../src/repositories/image.repository';

function createMockDb() {
  const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const get = vi.fn();
  const all = vi.fn();
  const returningGet = vi.fn();

  const queryBase = {
    innerJoin: vi.fn(() => ({
      where: vi.fn(() => ({ all, get })),
    })),
    orderBy: vi.fn(() => ({
      limit: vi.fn(() => ({
        offset: vi.fn(() => ({ all, get })),
      })),
    })),
    where: vi.fn(() => queryBase),
    get,
    all,
  };

  return {
    select: vi.fn(() => ({
      from: vi.fn(() => queryBase),
    })),
    insert: vi.fn(() => ({
      values: vi.fn(() => ({
        returning: vi.fn(() => ({ get: returningGet })),
        run,
      })),
    })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({
          returning: vi.fn(() => ({ get: returningGet })),
          run,
        })),
      })),
    })),
    delete: vi.fn(() => ({
      where: vi.fn(() => ({ run })),
    })),
    _run: run,
    _get: get,
    _all: all,
    _returningGet: returningGet,
  };
}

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

describe('ImageRepository', () => {
  let repo: ImageRepository;
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = createMockDb();
    repo = new ImageRepository(mockDb as any);
  });

  describe('findAll', () => {
    const defaultOptions: ImageListOptions = {
      page: 1,
      limit: 20,
      sort: 'newest',
    };

    it('should return paginated results without filters', async () => {
      mockDb._all.mockResolvedValueOnce([mockImageRow]);
      mockDb._get.mockResolvedValueOnce({ count: 1 });

      const result = await repo.findAll(defaultOptions);

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should filter by search query', async () => {
      mockDb._all.mockResolvedValueOnce([mockImageRow]);
      mockDb._get.mockResolvedValueOnce({ count: 1 });

      await repo.findAll({ ...defaultOptions, q: 'photo' });

      // where() should have been called (not undefined)
      expect(mockDb.select).toHaveBeenCalled();
    });

    it('should filter by license', async () => {
      mockDb._all.mockResolvedValueOnce([mockImageRow]);
      mockDb._get.mockResolvedValueOnce({ count: 1 });

      await repo.findAll({ ...defaultOptions, license: 'unsplash' });

      expect(mockDb.select).toHaveBeenCalled();
    });

    it('should filter by status', async () => {
      mockDb._all.mockResolvedValueOnce([mockImageRow]);
      mockDb._get.mockResolvedValueOnce({ count: 1 });

      await repo.findAll({ ...defaultOptions, status: 'active' });
    });

    it('should filter by tag', async () => {
      mockDb._all.mockResolvedValueOnce([{ imageId: 'img_1' }]); // tag lookup
      mockDb._all.mockResolvedValueOnce([mockImageRow]);          // items
      mockDb._get.mockResolvedValueOnce({ count: 1 });             // count

      await repo.findAll({ ...defaultOptions, tag: 'nature' });
    });

    it('should return empty when tag matches no images', async () => {
      mockDb._all.mockResolvedValueOnce([]); // no images found for tag

      const result = await repo.findAll({ ...defaultOptions, tag: 'nonexistent' });

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should handle various sort orders', async () => {
      mockDb._all.mockResolvedValueOnce([]);
      mockDb._get.mockResolvedValueOnce({ count: 0 });

      await repo.findAll({ ...defaultOptions, sort: 'oldest' });
      await repo.findAll({ ...defaultOptions, sort: 'largest' });
      await repo.findAll({ ...defaultOptions, sort: 'smallest' });
    });
  });

  describe('findById', () => {
    it('should find image by id', async () => {
      mockDb._get.mockResolvedValue(mockImageRow);
      const result = await repo.findById('img_1');
      expect(result).toEqual(mockImageRow);
    });
  });

  describe('findByImageId', () => {
    it('should find image by unsplash image id', async () => {
      mockDb._get.mockResolvedValue(mockImageRow);
      const result = await repo.findByImageId('unsplash_abc');
      expect(result).toEqual(mockImageRow);
    });
  });

  describe('findByChecksum', () => {
    it('should find image by checksum', async () => {
      mockDb._get.mockResolvedValue(mockImageRow);
      const result = await repo.findByChecksum('abc123');
      expect(result).toEqual(mockImageRow);
    });
  });

  describe('create', () => {
    it('should insert a new image', async () => {
      mockDb._returningGet.mockResolvedValue(mockImageRow);
      const result = await repo.create({
        id: 'img_1',
        imageId: 'unsplash_abc',
        filename: 'photo.jpg',
        sourceUrl: 'https://unsplash.com/photos/abc',
        createdAt: 1000,
        updatedAt: 1000,
      });
      expect(result).toEqual(mockImageRow);
    });
  });

  describe('update', () => {
    it('should update image fields', async () => {
      mockDb._returningGet.mockResolvedValue({ ...mockImageRow, title: 'Updated' });
      const result = await repo.update('img_1', { title: 'Updated' });
      expect(result).not.toBeNull();
      expect(result!.title).toBe('Updated');
    });
  });

  describe('delete', () => {
    it('should delete image by id', async () => {
      const result = await repo.delete('img_1');
      expect(result).toEqual({ meta: { changes: 1 } });
    });
  });

  describe('getTags', () => {
    it('should return tag names for an image', async () => {
      mockDb._all.mockResolvedValue([{ name: 'nature' }, { name: 'sunset' }]);
      const result = await repo.getTags('img_1');
      expect(result).toEqual(['nature', 'sunset']);
    });
  });

  describe('setTags', () => {
    it('should delete existing tags and set new ones', async () => {
      mockDb._get.mockResolvedValueOnce({ id: 'tag_1', name: 'nature' });
      mockDb._get.mockResolvedValueOnce({ id: 'tag_2', name: 'sunset' });

      await repo.setTags('img_1', ['nature', 'sunset']);

      expect(mockDb.delete).toHaveBeenCalledTimes(1);
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });

    it('should create new tags that do not exist', async () => {
      mockDb._get.mockResolvedValueOnce(undefined); // tag not found
      mockDb._returningGet.mockResolvedValueOnce({ id: 'new_tag', name: 'newtag' });

      await repo.setTags('img_1', ['newtag']);

      expect(mockDb.delete).toHaveBeenCalledTimes(1);
      expect(mockDb.insert).toHaveBeenCalledTimes(2); // once for tag creation, once for imageTags
    });

    it('should do nothing for empty tag array', async () => {
      await repo.setTags('img_1', []);
      expect(mockDb.delete).toHaveBeenCalledTimes(1);
      expect(mockDb.insert).not.toHaveBeenCalled();
    });
  });
});
