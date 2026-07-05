import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SettingsCache } from '../../src/lib/settings-cache';

describe('SettingsCache', () => {
  let cache: SettingsCache;

  beforeEach(() => {
    vi.useFakeTimers();
    cache = new SettingsCache(60_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('constructor', () => {
    it('should create an empty cache with default TTL', () => {
      expect(cache.getAll()).toEqual({});
    });

    it('should accept custom TTL', () => {
      const c = new SettingsCache(5000);
      c.set('key', 'value');
      vi.advanceTimersByTime(4999);
      expect(c.get('key')).toBe('value');
      vi.advanceTimersByTime(2);
      expect(c.get('key')).toBeUndefined();
    });
  });

  describe('get', () => {
    it('should return undefined for missing key', () => {
      expect(cache.get('nonexistent')).toBeUndefined();
    });

    it('should return value for existing key', () => {
      cache.set('site_name', 'Image Hub');
      expect(cache.get('site_name')).toBe('Image Hub');
    });

    it('should return undefined after TTL expiry', () => {
      cache.set('site_name', 'Image Hub');
      vi.advanceTimersByTime(60_001);
      expect(cache.get('site_name')).toBeUndefined();
    });

    it('should remove expired entries on get', () => {
      cache.set('site_name', 'Image Hub');
      vi.advanceTimersByTime(60_001);
      cache.get('site_name');
      expect(cache.getAll()).toEqual({});
    });
  });

  describe('set', () => {
    it('should store a value', () => {
      cache.set('key', 'value');
      expect(cache.get('key')).toBe('value');
    });

    it('should overwrite existing value', () => {
      cache.set('key', 'old');
      cache.set('key', 'new');
      expect(cache.get('key')).toBe('new');
    });

    it('should accept custom TTL per entry', () => {
      cache.set('key', 'value', 10_000);
      vi.advanceTimersByTime(9_999);
      expect(cache.get('key')).toBe('value');
      vi.advanceTimersByTime(2);
      expect(cache.get('key')).toBeUndefined();
    });
  });

  describe('delete', () => {
    it('should remove a key from cache', () => {
      cache.set('key', 'value');
      cache.delete('key');
      expect(cache.get('key')).toBeUndefined();
    });

    it('should do nothing for missing key', () => {
      cache.delete('nonexistent');
      expect(cache.getAll()).toEqual({});
    });
  });

  describe('clear', () => {
    it('should remove all entries', () => {
      cache.set('a', '1');
      cache.set('b', '2');
      cache.clear();
      expect(cache.getAll()).toEqual({});
    });

    it('should work on empty cache', () => {
      cache.clear();
      expect(cache.getAll()).toEqual({});
    });
  });

  describe('getAll', () => {
    it('should return all non-expired entries', () => {
      cache.set('a', '1');
      cache.set('b', '2');
      vi.advanceTimersByTime(30_000);
      cache.set('c', '3');
      const all = cache.getAll();
      expect(all).toEqual({ a: '1', b: '2', c: '3' });
    });

    it('should exclude expired entries', () => {
      cache.set('a', '1', 10_000);
      cache.set('b', '2', 60_000);
      vi.advanceTimersByTime(10_001);
      const all = cache.getAll();
      expect(all).toEqual({ b: '2' });
    });

    it('should return empty object for empty cache', () => {
      expect(cache.getAll()).toEqual({});
    });
  });

  describe('populate', () => {
    it('should populate multiple entries at once', () => {
      cache.populate([
        { key: 'a', value: '1' },
        { key: 'b', value: '2' },
      ]);
      expect(cache.get('a')).toBe('1');
      expect(cache.get('b')).toBe('2');
    });

    it('should accept custom TTL for all entries', () => {
      cache.populate([{ key: 'a', value: '1' }], 10_000);
      vi.advanceTimersByTime(10_001);
      expect(cache.get('a')).toBeUndefined();
    });
  });
});
