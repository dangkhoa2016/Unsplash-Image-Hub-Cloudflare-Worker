import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sign, verify } from 'hono/utils/jwt/jwt';
import { signAccessToken, verifyAccessToken, ACCESS_TOKEN_TTL } from '../../src/lib/jwt';

vi.mock('hono/utils/jwt/jwt', () => ({
  sign: vi.fn().mockResolvedValue('signed_token'),
  verify: vi.fn().mockResolvedValue({ sub: 'user_1', role: 'admin', exp: 9999999999 }),
}));

describe('jwt', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-01-01T00:00:00Z'));
  });

  describe('signAccessToken', () => {
    it('should create token with correct payload and TTL', async () => {
      const token = await signAccessToken({ sub: 'user_1', role: 'admin' }, 'secret123');

      expect(token).toBe('signed_token');
      const exp = Math.floor(Date.now() / 1000) + ACCESS_TOKEN_TTL;
      expect(sign).toHaveBeenCalledWith(
        { sub: 'user_1', role: 'admin', exp },
        'secret123',
        'HS256'
      );
    });

    it('should use custom TTL when specified', async () => {
      await signAccessToken({ sub: 'user_1', role: 'user' }, 'secret456', 3600);

      const exp = Math.floor(Date.now() / 1000) + 3600;
      expect(sign).toHaveBeenCalledWith(
        { sub: 'user_1', role: 'user', exp },
        'secret456',
        'HS256'
      );
    });
  });

  describe('verifyAccessToken', () => {
    it('should return decoded payload', async () => {
      const result = await verifyAccessToken('some_token', 'secret123');

      expect(verify).toHaveBeenCalledWith('some_token', 'secret123', 'HS256');
      expect(result).toEqual({ sub: 'user_1', role: 'admin', exp: 9999999999 });
    });
  });
});
