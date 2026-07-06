import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserRepository } from '../../src/repositories/user.repository';

function createMockDb() {
  const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const get = vi.fn();
  const all = vi.fn();
  return {
    insert: vi.fn(() => ({ values: vi.fn(() => ({ returning: vi.fn(() => ({ get })) })) })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({ where: vi.fn(() => ({ returning: vi.fn(() => ({ get })) })) })),
    })),
    delete: vi.fn(() => ({ where: vi.fn(() => ({ run })) })),
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({ get, all })),
        all,
      })),
    })),
    _run: run,
    _get: get,
    _all: all,
  };
}

const mockUser = {
  id: 'user_1',
  email: 'test@example.com',
  username: 'testuser',
  passwordHash: 'hash',
  role: 'admin',
  isActive: 1,
  lastLoginAt: null,
  createdAt: 1000,
  updatedAt: 1000,
};

describe('UserRepository', () => {
  let repo: UserRepository;
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = createMockDb();
    repo = new UserRepository(mockDb as any);
  });

  describe('findByEmail', () => {
    it('should find user by email', async () => {
      mockDb._get.mockResolvedValue(mockUser);
      const result = await repo.findByEmail('test@example.com');
      expect(result).toEqual(mockUser);
    });

    it('should return undefined for missing email', async () => {
      mockDb._get.mockResolvedValue(undefined);
      const result = await repo.findByEmail('missing@example.com');
      expect(result).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should find user by id', async () => {
      mockDb._get.mockResolvedValue(mockUser);
      const result = await repo.findById('user_1');
      expect(result).toEqual(mockUser);
    });
  });

  describe('findByUsername', () => {
    it('should find user by username', async () => {
      mockDb._get.mockResolvedValue(mockUser);
      const result = await repo.findByUsername('testuser');
      expect(result).toEqual(mockUser);
    });
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      mockDb._all.mockResolvedValue([mockUser]);
      const result = await repo.findAll();
      expect(result).toHaveLength(1);
    });
  });

  describe('create', () => {
    it('should insert a new user', async () => {
      mockDb._get.mockResolvedValue(mockUser);
      const result = await repo.create({
        id: 'user_1',
        email: 'test@example.com',
        username: 'testuser',
        passwordHash: 'hash',
        role: 'admin',
      });
      expect(result).toEqual(mockUser);
    });
  });

  describe('update', () => {
    it('should update user fields', async () => {
      mockDb._get.mockResolvedValue({ ...mockUser, username: 'updated' });
      const result = await repo.update('user_1', { username: 'updated' });
      expect(result).not.toBeNull();
      expect(result!.username).toBe('updated');
    });
  });

  describe('delete', () => {
    it('should delete user by id', async () => {
      const result = await repo.delete('user_1');
      expect(result).toEqual({ meta: { changes: 1 } });
    });
  });
});
