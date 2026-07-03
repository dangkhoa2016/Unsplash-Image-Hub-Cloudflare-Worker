/**
 * Row mappers: D1 returns camelCase-insensitive snake_case as you write it.
 * Use these to project a row into the typed shape shared with the FE.
 */
import type { ImageRecord } from '@app/shared';

export interface ImageRow {
  id: string;
  filename: string;
  mime_type: string;
  width: number;
  height: number;
  resolution: string;
  file_size: number;
  license: string | null;
  photographer: string | null;
  taken_at: number | null;
  source_url: string | null;
  tags: string;
  metadata: string | null;
  created_at: number;
  updated_at: number;
}

export const mapImageRow = (r: ImageRow): ImageRecord => ({
  id: r.id,
  filename: r.filename,
  mime_type: r.mime_type,
  width: r.width,
  height: r.height,
  resolution: r.resolution,
  file_size: r.file_size,
  license: (r.license as ImageRecord['license']) ?? null,
  photographer: r.photographer,
  taken_at: r.taken_at,
  source_url: r.source_url,
  tags: safeJsonArray(r.tags),
  metadata: r.metadata ? JSON.parse(r.metadata) : null,
  created_at: r.created_at,
  updated_at: r.updated_at,
});

export const safeJsonArray = (s: string): string[] => {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};

/**
 * Tiny SELECT * builder with bound params.
 * Returns D1's PreparedQuery so .all()/.first()/.run() are still available.
 */
export const stmt = (db: D1Database, sql: string, ...params: unknown[]) =>
  db.prepare(sql).bind(...params);

export const tx = async <T>(db: D1Database, fn: () => Promise<T>): Promise<T> => {
  // D1 has no explicit transactions yet; each call is implicitly atomic at the
  // row level. We keep this wrapper so callers can be migrated when D1 ships
  // native batch transactions.
  return fn();
};
