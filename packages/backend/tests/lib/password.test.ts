import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hashUserPassword, verifyUserPassword } from '../../src/lib/password';

describe('password', () => {
  let mockSalt: Uint8Array;

  beforeEach(() => {
    mockSalt = new Uint8Array(16);
    for (let i = 0; i < 16; i++) {
      mockSalt[i] = i + 1;
    }
    vi.spyOn(crypto, 'getRandomValues').mockReturnValue(mockSalt);
  });

  describe('hashUserPassword', () => {
    it('should produce a valid pbkdf2-sha256 hash string', async () => {
      const hash = await hashUserPassword('my_password');

      expect(crypto.getRandomValues).toHaveBeenCalledWith(new Uint8Array(16));
      expect(hash).toMatch(/^\$pbkdf2-sha256\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    });
  });

  describe('verifyUserPassword', () => {
    it('should return true for valid password', async () => {
      const hash = await hashUserPassword('my_password');
      const result = await verifyUserPassword('my_password', hash);
      expect(result).toBe(true);
    });

    it('should return false for wrong password', async () => {
      const hash = await hashUserPassword('my_password');
      const result = await verifyUserPassword('wrong_password', hash);
      expect(result).toBe(false);
    });

    it('should return false for unknown hash format', async () => {
      const result = await verifyUserPassword('password', '$argon2id$hash');
      expect(result).toBe(false);
    });

    it('should return false when crypto throws', async () => {
      vi.spyOn(crypto.subtle, 'importKey').mockRejectedValueOnce(new Error('bad key'));
      const result = await verifyUserPassword('password', '$pbkdf2-sha256$1$salt$hash');
      expect(result).toBe(false);
    });
  });
});
