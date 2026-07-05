import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from '../../src/api/index';

vi.mock('../../src/services/image.service', () => {
  const mockList = vi.fn();
  return {
    ImageService: vi.fn().mockImplementation(() => ({
      list: mockList,
    })),
    __mockList: mockList,
  };
});

vi.mock('../../src/services/auth.service', () => ({
  AuthService: vi.fn().mockImplementation(() => ({
    login: vi.fn(),
    rotateRefreshToken: vi.fn(),
    revokeToken: vi.fn(),
    revokeAllUserTokens: vi.fn(),
  })),
}));

vi.mock('../../src/services/export.service', () => ({
  ExportService: vi.fn().mockImplementation(() => ({
    exportImages: vi.fn(),
  })),
}));

vi.mock('../../src/services/setting.service', () => ({
  SettingService: vi.fn().mockImplementation(() => ({
    getPublic: vi.fn(),
    getAll: vi.fn(),
    updateBulk: vi.fn(),
  })),
}));

vi.mock('../../src/services/user.service', () => ({
  UserService: vi.fn().mockImplementation(() => ({
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  })),
}));

vi.mock('../../src/lib/jwt', () => ({
  verifyAccessToken: vi.fn().mockResolvedValue({ sub: 'user_1', role: 'admin' }),
}));

vi.mock('../../src/db/client', () => ({
  createDb: vi.fn(() => ({})),
}));

vi.mock('../../src/repositories/user.repository', () => ({
  UserRepository: vi.fn().mockImplementation(() => ({
    findById: vi.fn(),
  })),
}));

import { __mockList } from '../../src/services/image.service';

describe('API Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /v1/images returns 200', async () => {
    __mockList.mockResolvedValue({ items: [], total: 0 });
    const env = { JWT_SECRET: 'test', DB: {}, KV: {}, ENVIRONMENT: 'test' };
    const res = await api.request('/v1/images', {}, env);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('returns 404 for nonexistent route', async () => {
    const res = await api.request('/v1/nonexistent');
    expect(res.status).toBe(404);
  });
});
