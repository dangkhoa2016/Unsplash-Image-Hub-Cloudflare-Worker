import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import imagesRouter from '../../../src/api/v1/images.route';

vi.mock('../../../src/lib/jwt', () => ({
  verifyAccessToken: vi.fn().mockResolvedValue({ sub: 'user_1', role: 'admin' }),
}));

const mockList = vi.fn();
const mockGetById = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();

vi.mock('../../../src/services/image.service', () => ({
  ImageService: vi.fn().mockImplementation(() => ({
    list: mockList,
    getById: mockGetById,
    create: mockCreate,
    update: mockUpdate,
    delete: mockDelete,
  })),
}));

vi.mock('../../../src/db/client', () => ({
  createDb: vi.fn(() => ({})),
}));

const app = new Hono();
app.route('/v1/images', imagesRouter);
const ENV = { JWT_SECRET: 'test_secret', DB: {}, KV: {}, ENVIRONMENT: 'test' };
const AUTH_HEADERS = { Authorization: 'Bearer token', 'Content-Type': 'application/json' };

const mockImage = {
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
  status: 'active',
  createdAt: 1000,
  updatedAt: 1000,
  tags: ['nature'],
};

describe('Images Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /', () => {
    it('should list images', async () => {
      mockList.mockResolvedValue({ items: [mockImage], total: 1 });

      const res = await app.request('/v1/images', {}, ENV);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.items).toHaveLength(1);
    });
  });

  describe('GET /:id', () => {
    it('should return image by id', async () => {
      mockGetById.mockResolvedValue(mockImage);

      const res = await app.request('/v1/images/img_1', {}, ENV);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.id).toBe('img_1');
    });

    it('should return 404 for missing image', async () => {
      mockGetById.mockResolvedValue(null);

      const res = await app.request('/v1/images/nonexistent', {}, ENV);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /', () => {
    it('should create a new image', async () => {
      mockCreate.mockResolvedValue(mockImage);

      const res = await app.request(
        '/v1/images',
        {
          method: 'POST',
          headers: AUTH_HEADERS,
          body: JSON.stringify({
            imageId: 'unsplash_abc',
            filename: 'photo.jpg',
            width: 1920,
            height: 1080,
            mimeType: 'image/jpeg',
            sourceUrl: 'https://unsplash.com/photos/abc',
            sizeBytes: 500000,
          }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('should return 409 for duplicate', async () => {
      mockCreate.mockResolvedValue(null);

      const res = await app.request(
        '/v1/images',
        {
          method: 'POST',
          headers: AUTH_HEADERS,
          body: JSON.stringify({
            imageId: 'unsplash_abc',
            filename: 'photo.jpg',
            width: 1920,
            height: 1080,
            mimeType: 'image/jpeg',
            sourceUrl: 'https://unsplash.com/photos/abc',
            sizeBytes: 500000,
          }),
        },
        ENV
      );

      expect(res.status).toBe(409);
    });
  });

  describe('PATCH /:id', () => {
    it('should update an image', async () => {
      mockUpdate.mockResolvedValue({ ...mockImage, title: 'Updated' });

      const res = await app.request(
        '/v1/images/img_1',
        {
          method: 'PATCH',
          headers: AUTH_HEADERS,
          body: JSON.stringify({ title: 'Updated' }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('should return 404 for missing image', async () => {
      mockUpdate.mockResolvedValue(null);

      const res = await app.request(
        '/v1/images/nonexistent',
        {
          method: 'PATCH',
          headers: AUTH_HEADERS,
          body: JSON.stringify({ title: 'Updated' }),
        },
        ENV
      );

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /:id', () => {
    it('should delete an image', async () => {
      mockDelete.mockResolvedValue(true);

      const res = await app.request(
        '/v1/images/img_1',
        {
          method: 'DELETE',
          headers: { Authorization: 'Bearer token' },
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.deleted).toBe(true);
    });

    it('should return 404 for missing image', async () => {
      mockDelete.mockResolvedValue(false);

      const res = await app.request(
        '/v1/images/nonexistent',
        {
          method: 'DELETE',
          headers: { Authorization: 'Bearer token' },
        },
        ENV
      );

      expect(res.status).toBe(404);
    });
  });
});
