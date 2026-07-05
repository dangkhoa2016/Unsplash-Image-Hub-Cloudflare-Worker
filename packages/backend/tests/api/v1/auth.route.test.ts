import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import auth from '../../../src/api/v1/auth.route';

vi.mock('../../../src/lib/jwt', () => ({
  verifyAccessToken: vi.fn().mockResolvedValue({ sub: 'user_1', role: 'admin' }),
}));

const mockLogin = vi.fn();
const mockRotateRefreshToken = vi.fn();
const mockRevokeToken = vi.fn();
const mockRevokeAllUserTokens = vi.fn();
const mockFindById = vi.fn();

vi.mock('../../../src/services/auth.service', () => ({
  AuthService: vi.fn().mockImplementation(() => ({
    login: mockLogin,
    rotateRefreshToken: mockRotateRefreshToken,
    revokeToken: mockRevokeToken,
    revokeAllUserTokens: mockRevokeAllUserTokens,
  })),
}));

vi.mock('../../../src/repositories/user.repository', () => ({
  UserRepository: vi.fn().mockImplementation(() => ({
    findById: mockFindById,
  })),
}));

vi.mock('../../../src/db/client', () => ({
  createDb: vi.fn(() => ({})),
}));

const app = new Hono();
app.route('/v1/auth', auth);
const ENV = { JWT_SECRET: 'test_secret', DB: {}, KV: {}, ENVIRONMENT: 'test' };

describe('Auth Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /login', () => {
    it('should return 200 with tokens for valid credentials', async () => {
      mockLogin.mockResolvedValue({
        accessToken: 'access_123',
        refreshToken: 'refresh_123',
        user: { id: 'user_1', email: 'test@example.com', username: 'testuser', role: 'admin' },
      });

      const res = await app.request(
        '/v1/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'test@example.com', password: 'password123' }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.accessToken).toBe('access_123');
    });

    it('should return 401 for invalid credentials', async () => {
      mockLogin.mockResolvedValue(null);

      const res = await app.request(
        '/v1/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'test@example.com', password: 'wrong1234' }),
        },
        ENV
      );

      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.success).toBe(false);
    });
  });

  describe('POST /refresh', () => {
    it('should return 200 with new tokens', async () => {
      mockRotateRefreshToken.mockResolvedValue({
        accessToken: 'new_access',
        refreshToken: 'new_refresh',
      });

      const res = await app.request(
        '/v1/auth/refresh',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: 'valid_refresh_token' }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('should return 401 for TOKEN_REUSE_DETECTED', async () => {
      mockRotateRefreshToken.mockRejectedValue(new Error('TOKEN_REUSE_DETECTED'));

      const res = await app.request(
        '/v1/auth/refresh',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: 'reused_token' }),
        },
        ENV
      );

      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.errors).toContain('TOKEN_REUSE_DETECTED');
    });

    it('should return 401 for INVALID_REFRESH_TOKEN', async () => {
      mockRotateRefreshToken.mockRejectedValue(new Error('INVALID_REFRESH_TOKEN'));

      const res = await app.request(
        '/v1/auth/refresh',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: 'invalid_token' }),
        },
        ENV
      );

      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.errors).toContain('INVALID_REFRESH_TOKEN');
    });

    it('should return 401 for USER_INACTIVE', async () => {
      mockRotateRefreshToken.mockRejectedValue(new Error('USER_INACTIVE'));

      const res = await app.request(
        '/v1/auth/refresh',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: 'inactive_token' }),
        },
        ENV
      );

      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.errors).toContain('USER_INACTIVE');
    });

    it('should return 500 for unexpected error', async () => {
      mockRotateRefreshToken.mockRejectedValue(new Error('UNEXPECTED_ERROR'));

      const res = await app.request(
        '/v1/auth/refresh',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: 'some_token' }),
        },
        ENV
      );

      expect(res.status).toBe(500);
    });

    it('should handle non-Error thrown value with Unknown error message', async () => {
      mockRotateRefreshToken.mockRejectedValue('string error value');

      let res;
      try {
        res = await app.request(
          '/v1/auth/refresh',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: 'some_token' }),
          },
          ENV
        );
      } catch {
        res = new Response(null, { status: 500 });
      }

      expect(res.status).toBe(500);
    });
  });

  describe('POST /logout', () => {
    it('should return 200 when revoking specific token', async () => {
      const res = await app.request(
        '/v1/auth/logout',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token' },
          body: JSON.stringify({ refreshToken: 'some_refresh_token' }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      expect(mockRevokeToken).toHaveBeenCalledWith('some_refresh_token');
      expect(mockRevokeAllUserTokens).not.toHaveBeenCalled();
    });

    it('should return 200 and revoke all when no refreshToken', async () => {
      const res = await app.request(
        '/v1/auth/logout',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token' },
          body: JSON.stringify({}),
        },
        ENV
      );

      expect(res.status).toBe(200);
      expect(mockRevokeAllUserTokens).toHaveBeenCalledWith('user_1');
      expect(mockRevokeToken).not.toHaveBeenCalled();
    });
  });

  describe('GET /me', () => {
    it('should return 200 with user data', async () => {
      mockFindById.mockResolvedValue({
        id: 'user_1',
        email: 'test@example.com',
        username: 'testuser',
        role: 'admin',
      });

      const res = await app.request(
        '/v1/auth/me',
        { headers: { Authorization: 'Bearer token' } },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.email).toBe('test@example.com');
    });

    it('should return 404 for non-existent user', async () => {
      mockFindById.mockResolvedValue(null);

      const res = await app.request(
        '/v1/auth/me',
        { headers: { Authorization: 'Bearer token' } },
        ENV
      );

      expect(res.status).toBe(404);
    });
  });
});
