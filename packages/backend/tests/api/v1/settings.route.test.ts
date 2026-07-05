import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import settingsRouter from '../../../src/api/v1/settings.route';

vi.mock('../../../src/lib/jwt', () => ({
  verifyAccessToken: vi.fn().mockResolvedValue({ sub: 'user_1', role: 'admin' }),
}));

const mockGetPublic = vi.fn();
const mockGetAll = vi.fn();
const mockUpdateBulk = vi.fn();

vi.mock('../../../src/services/setting.service', () => ({
  SettingService: vi.fn().mockImplementation(() => ({
    getPublic: mockGetPublic,
    getAll: mockGetAll,
    updateBulk: mockUpdateBulk,
  })),
}));

vi.mock('../../../src/db/client', () => ({
  createDb: vi.fn(() => ({})),
}));

const app = new Hono();
app.route('/v1/settings', settingsRouter);
const ENV = { JWT_SECRET: 'test_secret', DB: {}, KV: {}, ENVIRONMENT: 'test' };

const mockSettings = [
  { key: 'site_name', value: 'Image Hub', isPublic: 1 },
  { key: 'max_upload_size', value: '10485760', isPublic: 0 },
];

describe('Settings Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /', () => {
    it('should return public settings', async () => {
      mockGetPublic.mockResolvedValue([mockSettings[0]]);

      const res = await app.request('/v1/settings', {}, ENV);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(mockGetPublic).toHaveBeenCalled();
    });

    it('should return all settings when admin=true', async () => {
      mockGetAll.mockResolvedValue(mockSettings);

      const res = await app.request('/v1/settings?admin=true', {}, ENV);

      expect(res.status).toBe(200);
      expect(mockGetAll).toHaveBeenCalled();
    });
  });

  describe('PATCH /', () => {
    it('should update settings with admin role', async () => {
      mockUpdateBulk.mockResolvedValue(mockSettings);

      const res = await app.request(
        '/v1/settings',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token' },
          body: JSON.stringify({
            settings: [{ key: 'site_name', value: 'New Name' }],
          }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(mockUpdateBulk).toHaveBeenCalledWith(
        [{ key: 'site_name', value: 'New Name' }],
        'user_1'
      );
    });
  });
});
