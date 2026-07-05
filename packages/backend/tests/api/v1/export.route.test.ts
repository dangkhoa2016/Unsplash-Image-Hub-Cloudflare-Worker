import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import exportRouter from '../../../src/api/v1/export.route';

vi.mock('../../../src/lib/jwt', () => ({
  verifyAccessToken: vi.fn().mockResolvedValue({ sub: 'user_1', role: 'admin' }),
}));

const mockExportImages = vi.fn();

vi.mock('../../../src/services/export.service', () => ({
  ExportService: vi.fn().mockImplementation(() => ({
    exportImages: mockExportImages,
  })),
}));

vi.mock('../../../src/db/client', () => ({
  createDb: vi.fn(() => ({})),
}));

const app = new Hono();
app.route('/v1/export', exportRouter);
const ENV = { JWT_SECRET: 'test_secret', DB: {}, KV: {}, ENVIRONMENT: 'test' };
const AUTH_HEADERS = { Authorization: 'Bearer token' };

describe('Export Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return export file for supported format', async () => {
    mockExportImages.mockResolvedValue({
      mimeType: 'application/json',
      filename: 'export.json',
      content: '{"items":[]}',
    });

    const res = await app.request(
      '/v1/export?format=json',
      { headers: AUTH_HEADERS },
      ENV
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/json');
    expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="export.json"');
  });

  it('should return 400 when export returns null for unsupported format', async () => {
    mockExportImages.mockResolvedValue(null);

    const res = await app.request(
      '/v1/export?format=json',
      { headers: AUTH_HEADERS },
      ENV
    );

    expect(res.status).toBe(400);
  });
});
