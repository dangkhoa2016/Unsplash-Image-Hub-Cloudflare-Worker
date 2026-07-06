import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/auth.service';

vi.mock('../../src/repositories/user.repository', () => {
  const mockFindByEmail = vi.fn();
  const mockFindById = vi.fn();
  const mockUpdate = vi.fn();
  return {
    UserRepository: vi.fn().mockImplementation(() => ({
      findByEmail: mockFindByEmail,
      findById: mockFindById,
      update: mockUpdate,
    })),
    __mockFindByEmail: mockFindByEmail,
    __mockFindById: mockFindById,
    __mockUpdate: mockUpdate,
  };
});

vi.mock('../../src/repositories/refresh-token.repository', () => {
  const mockCreate = vi.fn();
  const mockFindByHash = vi.fn();
  const mockRevoke = vi.fn();
  const mockRevokeFamily = vi.fn();
  const mockRevokeAllForUser = vi.fn();
  return {
    RefreshTokenRepository: vi.fn().mockImplementation(() => ({
      create: mockCreate,
      findByHash: mockFindByHash,
      revoke: mockRevoke,
      revokeFamily: mockRevokeFamily,
      revokeAllForUser: mockRevokeAllForUser,
    })),
    __mockCreate: mockCreate,
    __mockFindByHash: mockFindByHash,
    __mockRevoke: mockRevoke,
    __mockRevokeFamily: mockRevokeFamily,
    __mockRevokeAllForUser: mockRevokeAllForUser,
  };
});

vi.mock('../../src/lib/jwt', () => ({
  signAccessToken: vi.fn().mockResolvedValue('access_token_123'),
}));

vi.mock('../../src/lib/refresh-token', () => ({
  generateRefreshToken: vi.fn().mockReturnValue('raw_refresh_token'),
  hashRefreshToken: vi.fn().mockResolvedValue('hashed_refresh_token'),
  getRefreshTokenExpiry: vi.fn().mockReturnValue(9999999999999),
}));

vi.mock('../../src/lib/password', () => ({
  verifyUserPassword: vi.fn().mockResolvedValue(true),
}));

vi.mock('../../src/lib/crypto', () => ({
  generateId: vi.fn().mockReturnValue('rt_1'),
}));

import {
  __mockFindByEmail,
  __mockFindById,
  __mockUpdate,
} from '../../src/repositories/user.repository';

import {
  __mockCreate,
  __mockFindByHash,
  __mockRevoke,
  __mockRevokeFamily,
  __mockRevokeAllForUser,
} from '../../src/repositories/refresh-token.repository';

import { verifyUserPassword } from '../../src/lib/password';

const mockUser = {
  id: 'user_1',
  email: 'test@example.com',
  username: 'testuser',
  passwordHash: 'hashed_pw',
  role: 'admin' as const,
  isActive: 1 as const,
  lastLoginAt: null,
  createdAt: 1000,
  updatedAt: 1000,
};

describe('AuthService', () => {
  let service: AuthService;
  let mockDb: ReturnType<typeof createMockDb>;

  function createMockDb() {
    const get = vi.fn();
    return {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({ get })),
        })),
      })),
      _get: get,
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = createMockDb();
    service = new AuthService(mockDb as any, 'jwt_secret');
  });

  describe('login', () => {
    it('should return null for non-existent user', async () => {
      __mockFindByEmail.mockResolvedValue(null);
      const result = await service.login('test@example.com', 'password');
      expect(result).toBeNull();
    });

    it('should return null for inactive user', async () => {
      __mockFindByEmail.mockResolvedValue({ ...mockUser, isActive: 0 as const });
      const result = await service.login('test@example.com', 'password');
      expect(result).toBeNull();
    });

    it('should return null for wrong password', async () => {
      __mockFindByEmail.mockResolvedValue(mockUser);
      (verifyUserPassword as ReturnType<typeof vi.fn>).mockResolvedValueOnce(false);
      const result = await service.login('test@example.com', 'wrong');
      expect(result).toBeNull();
    });

    it('should return tokens and user on success', async () => {
      __mockFindByEmail.mockResolvedValue(mockUser);
      const result = await service.login('test@example.com', 'password');
      expect(result).not.toBeNull();
      expect(result!.accessToken).toBe('access_token_123');
      expect(result!.refreshToken).toBe('raw_refresh_token');
      expect(result!.user.email).toBe('test@example.com');
      expect(__mockUpdate).toHaveBeenCalled();
    });

    it('should pass deviceInfo and ip to token pair', async () => {
      __mockFindByEmail.mockResolvedValue(mockUser);
      const result = await service.login('test@example.com', 'password', 'Mozilla', '127.0.0.1');
      expect(result).not.toBeNull();
      expect(__mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ deviceInfo: 'Mozilla', ip: '127.0.0.1' })
      );
    });
  });

  describe('issueTokenPair', () => {
    it('should create access token and persist refresh token', async () => {
      const result = await service.issueTokenPair({ id: 'user_1', role: 'admin' });
      expect(result.accessToken).toBe('access_token_123');
      expect(result.refreshToken).toBe('raw_refresh_token');
      expect(__mockCreate).toHaveBeenCalledTimes(1);
    });
  });

  describe('rotateRefreshToken', () => {
    it('should throw INVALID_REFRESH_TOKEN when token not found', async () => {
      mockDb._get.mockResolvedValue(undefined);
      await expect(service.rotateRefreshToken('old_token')).rejects.toThrow(
        'INVALID_REFRESH_TOKEN'
      );
    });

    it('should throw TOKEN_REUSE_DETECTED and revoke family when token revoked', async () => {
      mockDb._get.mockResolvedValue({
        id: 'rt_1',
        revokedAt: 1000,
        familyId: 'fam_1',
        userId: 'user_1',
        expiresAt: 9999999999999,
      });
      await expect(service.rotateRefreshToken('old_token')).rejects.toThrow('TOKEN_REUSE_DETECTED');
      expect(__mockRevokeFamily).toHaveBeenCalledWith('fam_1');
    });

    it('should throw USER_INACTIVE when user is inactive', async () => {
      mockDb._get.mockResolvedValue({
        id: 'rt_1',
        revokedAt: null,
        familyId: 'fam_1',
        userId: 'user_1',
        expiresAt: 9999999999999,
        deviceInfo: null,
        ip: null,
      });
      __mockFindById.mockResolvedValue({ ...mockUser, isActive: 0 as const });
      await expect(service.rotateRefreshToken('old_token')).rejects.toThrow('USER_INACTIVE');
    });

    it('should rotate tokens and revoke old one', async () => {
      mockDb._get.mockResolvedValue({
        id: 'rt_1',
        revokedAt: null,
        familyId: 'fam_1',
        userId: 'user_1',
        expiresAt: 9999999999999,
        deviceInfo: null,
        ip: null,
      });
      __mockFindById.mockResolvedValue(mockUser);

      const result = await service.rotateRefreshToken('old_token');

      expect(result.accessToken).toBe('access_token_123');
      expect(result.refreshToken).toBe('raw_refresh_token');
      expect(__mockRevoke).toHaveBeenCalledWith('rt_1');
      expect(__mockCreate).toHaveBeenCalledTimes(1);
    });
  });

  describe('revokeToken', () => {
    it('should revoke existing token by hash', async () => {
      __mockFindByHash.mockResolvedValue({ id: 'rt_1', revokedAt: null });
      await service.revokeToken('some_token');
      expect(__mockRevoke).toHaveBeenCalledWith('rt_1');
    });

    it('should not revoke if token not found', async () => {
      __mockFindByHash.mockResolvedValue(undefined);
      await service.revokeToken('some_token');
      expect(__mockRevoke).not.toHaveBeenCalled();
    });

    it('should not revoke already revoked token', async () => {
      __mockFindByHash.mockResolvedValue({ id: 'rt_1', revokedAt: 1000 });
      await service.revokeToken('some_token');
      expect(__mockRevoke).not.toHaveBeenCalled();
    });
  });

  describe('revokeAllUserTokens', () => {
    it('should revoke all tokens for a user', async () => {
      await service.revokeAllUserTokens('user_1');
      expect(__mockRevokeAllForUser).toHaveBeenCalledWith('user_1');
    });
  });
});
