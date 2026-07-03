import { eq } from 'drizzle-orm';
import type { DB } from '../db/client';
import { settings } from '../db/schema';

export class SettingRepository {
  constructor(private db: DB) {}

  async findByKey(key: string) {
    return this.db.select().from(settings).where(eq(settings.key, key)).get();
  }

  async findAll(isPublicOnly = false) {
    if (isPublicOnly) {
      return this.db.select().from(settings).where(eq(settings.isPublic, true)).all();
    }
    return this.db.select().from(settings).all();
  }

  async upsert(data: {
    key: string;
    value: string;
    type?: string;
    description?: string | null;
    isPublic?: boolean;
    updatedBy?: string | null;
  }) {
    const now = Date.now();
    return this.db
      .insert(settings)
      .values({
        key: data.key,
        value: data.value,
        type: (data.type as 'string' | 'number' | 'boolean' | 'json') ?? 'string',
        description: data.description ?? null,
        isPublic: data.isPublic ?? false,
        updatedBy: data.updatedBy ?? null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: settings.key,
        set: {
          value: data.value,
          type: (data.type as 'string' | 'number' | 'boolean' | 'json') ?? 'string',
          description: data.description ?? null,
          isPublic: data.isPublic ?? false,
          updatedBy: data.updatedBy ?? null,
          updatedAt: now,
        },
      })
      .returning()
      .get();
  }

  async bulkUpsert(
    entries: { key: string; value: string }[],
    updatedBy?: string | null
  ) {
    const now = Date.now();
    for (const entry of entries) {
      await this.db
        .insert(settings)
        .values({
          key: entry.key,
          value: entry.value,
          updatedBy: updatedBy ?? null,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: {
            value: entry.value,
            updatedBy: updatedBy ?? null,
            updatedAt: now,
          },
        })
        .run();
    }
  }
}
