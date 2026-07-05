import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from '../../src/lib/refresh-token';

describe('refresh-token', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-01-01T00:00:00Z'));
  });

  describe('generateRefreshToken', () => {
    it('should return a hex string of correct length', () => {
      const mockBytes = new Uint8Array(32);
      for (let i = 0; i < 32; i++) {
        mockBytes[i] = i + 1;
      }
      vi.spyOn(crypto, 'getRandomValues').mockReturnValue(mockBytes);

      const token = generateRefreshToken();

      expect(crypto.getRandomValues).toHaveBeenCalledWith(new Uint8Array(32));
      expect(token).toHaveLength(64);
      expect(token).toMatch(/^[0-9a-f]{64}$/);
    });

    it('should convert bytes to zero-padded hex', () => {
      const mockBytes = new Uint8Array([0, 15, 16, 255]);
      vi.spyOn(crypto, 'getRandomValues').mockReturnValue(mockBytes);

      const token = generateRefreshToken();

      expect(token.startsWith('000f10ff')).toBe(true);
    });
  });

  describe('hashRefreshToken', () => {
    it('should return SHA-256 hex hash', async () => {
      const mockHashBuffer = new Uint8Array(32);
      for (let i = 0; i < 32; i++) {
        mockHashBuffer[i] = i + 1;
      }
      vi.spyOn(crypto.subtle, 'digest').mockResolvedValue(mockHashBuffer.buffer as ArrayBuffer);

      const hash = await hashRefreshToken('some_token');

      expect(crypto.subtle.digest).toHaveBeenCalledWith(
        'SHA-256',
        new TextEncoder().encode('some_token')
      );
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });
  });

  describe('getRefreshTokenExpiry', () => {
    it('should return timestamp 30 days in future', () => {
      const now = Date.now();
      const expiry = getRefreshTokenExpiry();

      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      expect(expiry).toBe(now + thirtyDaysMs);
    });
  });
});
