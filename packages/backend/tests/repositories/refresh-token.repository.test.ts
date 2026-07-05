import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RefreshTokenRepository } from '../../src/repositories/refresh-token.repository';

function createMockDb() {
  const run = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const get = vi.fn();
  return {
    insert: vi.fn(() => ({ values: vi.fn(() => ({ run })) })),
    update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn(() => ({ run })) })) })),
    delete: vi.fn(() => ({ run })),
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({ get })),
      })),
    })),
    _run: run,
    _get: get,
  };
}

describe('RefreshTokenRepository', () => {
  let repo: RefreshTokenRepository;
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = createMockDb();
    repo = new RefreshTokenRepository(mockDb as any);
  });

  describe('findByHash', () => {
    it('should find token by hash', async () => {
      const token = { id: 'rt_1', tokenHash: 'abc', userId: 'user_1' };
      mockDb._get.mockResolvedValue(token);
      const result = await repo.findByHash('abc');
      expect(result).toEqual(token);
    });
  });

  describe('revoke', () => {
    it('should set revokedAt on token', async () => {
      await repo.revoke('rt_1');
      expect(mockDb.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('revokeFamily', () => {
    it('should revoke all tokens in family', async () => {
      await repo.revokeFamily('fam_1');
      expect(mockDb.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('revokeAllForUser', () => {
    it('should revoke all tokens for user', async () => {
      await repo.revokeAllForUser('user_1');
      expect(mockDb.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('create', () => {
    it('should insert a refresh token', async () => {
      await repo.create({ id: 'rt_1', userId: 'user_1', tokenHash: 'abc' });
      expect(mockDb.insert).toHaveBeenCalledTimes(1);
    });
  });

  describe('deleteExpired', () => {
    it('should delete all expired tokens', async () => {
      await repo.deleteExpired(Date.now());
      expect(mockDb.delete).toHaveBeenCalledTimes(1);
    });
  });
});
