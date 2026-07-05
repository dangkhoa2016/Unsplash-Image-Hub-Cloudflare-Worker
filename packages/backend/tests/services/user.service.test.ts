import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserService } from '../../src/services/user.service';

vi.mock('../../src/repositories/user.repository', () => {
  const mockFindAll = vi.fn();
  const mockFindById = vi.fn();
  const mockFindByEmail = vi.fn();
  const mockCreate = vi.fn();
  const mockUpdate = vi.fn();
  const mockDelete = vi.fn();

  return {
    UserRepository: vi.fn().mockImplementation(() => ({
      findAll: mockFindAll,
      findById: mockFindById,
      findByEmail: mockFindByEmail,
      create: mockCreate,
      update: mockUpdate,
      delete: mockDelete,
    })),
    __mockFindAll: mockFindAll,
    __mockFindById: mockFindById,
    __mockFindByEmail: mockFindByEmail,
    __mockCreate: mockCreate,
    __mockUpdate: mockUpdate,
    __mockDelete: mockDelete,
  };
});

vi.mock('../../src/lib/password', () => ({
  hashUserPassword: vi.fn().mockResolvedValue('hashed_password'),
}));

vi.mock('../../src/lib/crypto', () => ({
  generateId: vi.fn().mockReturnValue('user_123'),
}));

import {
  UserRepository,
  __mockFindAll,
  __mockFindById,
  __mockFindByEmail,
  __mockCreate,
  __mockUpdate,
  __mockDelete,
} from '../../src/repositories/user.repository';

const mockUserRow = {
  id: 'user_1',
  email: 'test@example.com',
  username: 'testuser',
  passwordHash: 'supersecret',
  role: 'admin',
  isActive: 1,
  lastLoginAt: null,
  createdAt: 1000,
  updatedAt: 1000,
};

describe('UserService', () => {
  let service: UserService;

  beforeEach(() => {
    vi.clearAllMocks();
    const mockDb = {} as any;
    service = new UserService(mockDb);
  });

  describe('list', () => {
    it('should return users without passwordHash', async () => {
      __mockFindAll.mockResolvedValue([mockUserRow]);
      const result = await service.list();
      expect(result).toHaveLength(1);
      expect(result[0]).not.toHaveProperty('passwordHash');
      expect(result[0].email).toBe('test@example.com');
    });
  });

  describe('getById', () => {
    it('should return user without passwordHash', async () => {
      __mockFindById.mockResolvedValue(mockUserRow);
      const result = await service.getById('user_1');
      expect(result).not.toBeNull();
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should return null for missing user', async () => {
      __mockFindById.mockResolvedValue(null);
      const result = await service.getById('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a new user', async () => {
      __mockFindByEmail.mockResolvedValue(null);
      __mockCreate.mockResolvedValue(mockUserRow);

      const result = await service.create({
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        role: 'admin',
      });

      expect(result).not.toBeNull();
      expect(result).not.toHaveProperty('passwordHash');
      expect(__mockCreate).toHaveBeenCalledTimes(1);
    });

    it('should return null for duplicate email', async () => {
      __mockFindByEmail.mockResolvedValue(mockUserRow);
      const result = await service.create({
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
      });
      expect(result).toBeNull();
      expect(__mockCreate).not.toHaveBeenCalled();
    });

    it('should use default role when not specified', async () => {
      __mockFindByEmail.mockResolvedValue(null);
      __mockCreate.mockResolvedValue(mockUserRow);

      await service.create({
        email: 'new@example.com',
        username: 'newuser',
        password: 'password123',
      });

      expect(__mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'viewer' })
      );
    });
  });

  describe('update', () => {
    it('should update user fields', async () => {
      __mockFindById.mockResolvedValue(mockUserRow);
      __mockUpdate.mockResolvedValue({ ...mockUserRow, username: 'updated' });

      const result = await service.update('user_1', { username: 'updated' });
      expect(result).not.toBeNull();
      expect(result).not.toHaveProperty('passwordHash');
      expect(__mockUpdate).toHaveBeenCalledWith('user_1', { username: 'updated' });
    });

    it('should return null for missing user', async () => {
      __mockFindById.mockResolvedValue(null);
      const result = await service.update('nonexistent', { email: 'new@test.com' });
      expect(result).toBeNull();
    });

    it('should skip update when no fields change', async () => {
      __mockFindById.mockResolvedValue(mockUserRow);
      const result = await service.update('user_1', {});
      expect(result).not.toBeNull();
      expect(__mockUpdate).not.toHaveBeenCalled();
    });

    it('should update all fields when provided', async () => {
      __mockFindById.mockResolvedValue(mockUserRow);
      __mockUpdate.mockResolvedValue({
        ...mockUserRow,
        email: 'new@test.com',
        username: 'newuser',
        role: 'viewer',
        isActive: 0,
      });

      const result = await service.update('user_1', {
        email: 'new@test.com',
        username: 'newuser',
        role: 'viewer',
        isActive: false,
      });

      expect(result).not.toBeNull();
      expect(__mockUpdate).toHaveBeenCalledWith('user_1', {
        email: 'new@test.com',
        username: 'newuser',
        role: 'viewer',
        isActive: false,
      });
    });
  });

  describe('delete', () => {
    it('should delete existing user', async () => {
      __mockFindById.mockResolvedValue(mockUserRow);
      const result = await service.delete('user_1');
      expect(result).toBe(true);
      expect(__mockDelete).toHaveBeenCalledWith('user_1');
    });

    it('should return false for missing user', async () => {
      __mockFindById.mockResolvedValue(null);
      const result = await service.delete('nonexistent');
      expect(result).toBe(false);
      expect(__mockDelete).not.toHaveBeenCalled();
    });
  });
});
