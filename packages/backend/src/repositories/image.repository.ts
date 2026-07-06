import { eq, and, or, like, desc, asc, sql, type SQL } from 'drizzle-orm';
import type { DB } from '../db/client';
import { images, imageTags, tags } from '../db/schema';

export interface ImageListOptions {
  q?: string;
  license?: string;
  status?: string;
  tag?: string;
  page: number;
  limit: number;
  sort: 'newest' | 'oldest' | 'largest' | 'smallest';
}

const IMAGE_STATUS_ENUM = ['active', 'archived', 'pending'] as const;

export class ImageRepository {
  constructor(private db: DB) {}

  async findAll(options: ImageListOptions) {
    const conditions: SQL[] = [];

    if (options.q) {
      conditions.push(
        or(like(images.filename, `%${options.q}%`), like(images.title, `%${options.q}%`))!
      );
    }

    if (options.license) {
      conditions.push(eq(images.license, options.license));
    }

    if (options.status && options.status !== 'all') {
      const status = options.status as (typeof IMAGE_STATUS_ENUM)[number];
      conditions.push(eq(images.status, status));
    }

    if (options.tag) {
      const tagged = await this.db
        .select({ imageId: imageTags.imageId })
        .from(imageTags)
        .innerJoin(tags, eq(imageTags.tagId, tags.id))
        .where(eq(tags.name, options.tag))
        .all();
      const imageIds = tagged.map((r) => r.imageId);
      if (imageIds.length === 0) {
        return { items: [], total: 0 };
      }
      conditions.push(sql`${images.id} IN ${imageIds}`);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const orderBy = (() => {
      switch (options.sort) {
        case 'newest':
          return desc(images.createdAt);
        case 'oldest':
          return asc(images.createdAt);
        case 'largest':
          return desc(images.sizeBytes);
        case 'smallest':
          return asc(images.sizeBytes);
      }
    })();

    const items = await this.db
      .select()
      .from(images)
      .where(where)
      .orderBy(orderBy)
      .limit(options.limit)
      .offset((options.page - 1) * options.limit)
      .all();

    const countResult = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(images)
      .where(where)
      .get();

    return { items, total: countResult?.count ?? 0 };
  }

  async findById(id: string) {
    return this.db.select().from(images).where(eq(images.id, id)).get();
  }

  async findByImageId(imageId: string) {
    return this.db.select().from(images).where(eq(images.imageId, imageId)).get();
  }

  async findByChecksum(sha256: string) {
    return this.db.select().from(images).where(eq(images.checksumSha256, sha256)).get();
  }

  async create(data: typeof images.$inferInsert) {
    return this.db.insert(images).values(data).returning().get();
  }

  async update(id: string, data: Record<string, unknown>) {
    return this.db
      .update(images)
      .set({ ...data, updatedAt: Date.now() })
      .where(eq(images.id, id))
      .returning()
      .get();
  }

  async delete(id: string) {
    return this.db.delete(images).where(eq(images.id, id)).run();
  }

  async getTags(imageId: string): Promise<string[]> {
    const rows = await this.db
      .select({ name: tags.name })
      .from(imageTags)
      .innerJoin(tags, eq(imageTags.tagId, tags.id))
      .where(eq(imageTags.imageId, imageId))
      .all();
    return rows.map((r) => r.name);
  }

  async setTags(imageId: string, tagNames: string[]) {
    await this.db.delete(imageTags).where(eq(imageTags.imageId, imageId)).run();

    if (tagNames.length === 0) return;

    const values = await Promise.all(
      tagNames.map(async (name) => {
        let tag = await this.db.select().from(tags).where(eq(tags.name, name)).get();
        if (!tag) {
          tag = await this.db
            .insert(tags)
            .values({ id: crypto.randomUUID(), name })
            .returning()
            .get();
        }
        return { imageId, tagId: tag.id };
      })
    );

    await this.db.insert(imageTags).values(values).run();
  }
}
