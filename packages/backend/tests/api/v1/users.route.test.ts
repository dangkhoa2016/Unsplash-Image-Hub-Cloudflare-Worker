import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import usersRouter from '../../../src/api/v1/users.route';

vi.mock('../../../src/lib/jwt', () => ({
  verifyAccessToken: vi.fn().mockResolvedValue({ sub: 'user_1', role: 'admin' }),
}));

const mockList = vi.fn();
const mockGetById = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();

vi.mock('../../../src/services/user.service', () => ({
  UserService: vi.fn().mockImplementation(() => ({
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
app.route('/v1/users', usersRouter);
const ENV = { JWT_SECRET: 'test_secret', DB: {}, KV: {}, ENVIRONMENT: 'test' };
const AUTH_HEADERS = { Authorization: 'Bearer token', 'Content-Type': 'application/json' };

const mockUser = {
  id: 'user_1',
  email: 'test@example.com',
  username: 'testuser',
  role: 'admin',
  isActive: 1,
  lastLoginAt: null,
  createdAt: 1000,
  updatedAt: 1000,
};

describe('Users Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /', () => {
    it('should list users', async () => {
      mockList.mockResolvedValue([mockUser]);

      const res = await app.request(
        '/v1/users',
        { headers: { Authorization: 'Bearer token' } },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(1);
    });
  });

  describe('GET /:id', () => {
    it('should return user by id', async () => {
      mockGetById.mockResolvedValue(mockUser);

      const res = await app.request(
        '/v1/users/user_1',
        { headers: { Authorization: 'Bearer token' } },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.id).toBe('user_1');
    });

    it('should return 404 for missing user', async () => {
      mockGetById.mockResolvedValue(null);

      const res = await app.request(
        '/v1/users/nonexistent',
        { headers: { Authorization: 'Bearer token' } },
        ENV
      );

      expect(res.status).toBe(404);
    });
  });

  describe('POST /', () => {
    it('should create a new user', async () => {
      mockCreate.mockResolvedValue(mockUser);

      const res = await app.request(
        '/v1/users',
        {
          method: 'POST',
          headers: AUTH_HEADERS,
          body: JSON.stringify({
            email: 'test@example.com',
            username: 'testuser',
            password: 'password123',
          }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('should return 409 for duplicate email', async () => {
      mockCreate.mockResolvedValue(null);

      const res = await app.request(
        '/v1/users',
        {
          method: 'POST',
          headers: AUTH_HEADERS,
          body: JSON.stringify({
            email: 'test@example.com',
            username: 'testuser',
            password: 'password123',
          }),
        },
        ENV
      );

      expect(res.status).toBe(409);
    });
  });

  describe('PATCH /:id', () => {
    it('should update a user', async () => {
      mockUpdate.mockResolvedValue({ ...mockUser, username: 'updated' });

      const res = await app.request(
        '/v1/users/user_1',
        {
          method: 'PATCH',
          headers: AUTH_HEADERS,
          body: JSON.stringify({ username: 'updated' }),
        },
        ENV
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('should return 404 for missing user', async () => {
      mockUpdate.mockResolvedValue(null);

      const res = await app.request(
        '/v1/users/nonexistent',
        {
          method: 'PATCH',
          headers: AUTH_HEADERS,
          body: JSON.stringify({ username: 'updated' }),
        },
        ENV
      );

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /:id', () => {
    it('should delete a user', async () => {
      mockDelete.mockResolvedValue(true);

      const res = await app.request(
        '/v1/users/user_1',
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

    it('should return 404 for missing user', async () => {
      mockDelete.mockResolvedValue(false);

      const res = await app.request(
        '/v1/users/nonexistent',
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
