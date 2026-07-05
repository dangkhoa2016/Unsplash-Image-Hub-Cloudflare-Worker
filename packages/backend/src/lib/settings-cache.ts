interface CacheEntry {
  value: string;
  expiresAt: number;
}

export class SettingsCache {
  private cache = new Map<string, CacheEntry>();
  private defaultTtl: number;

  constructor(ttlMs = 60_000) {
    this.defaultTtl = ttlMs;
  }

  get(key: string): string | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: string, ttl?: number): void {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + (ttl ?? this.defaultTtl),
    });
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  getAll(): Record<string, string> {
    const result: Record<string, string> = {};
    const now = Date.now();
    for (const [key, entry] of this.cache) {
      if (now <= entry.expiresAt) {
        result[key] = entry.value;
      }
    }
    return result;
  }

  populate(entries: Array<{ key: string; value: string }>, ttl?: number): void {
    const expiresAt = Date.now() + (ttl ?? this.defaultTtl);
    for (const { key, value } of entries) {
      this.cache.set(key, { value, expiresAt });
    }
  }
}
