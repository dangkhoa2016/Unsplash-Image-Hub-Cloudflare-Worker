import { eq, gte } from 'drizzle-orm';
import type { DB } from '../db/client';
import { exportLogs } from '../db/schema';

export class ExportLogRepository {
  constructor(private db: DB) {}

  async create(data: typeof exportLogs.$inferInsert) {
    return this.db.insert(exportLogs).values(data).returning().get();
  }

  async findAll(limit = 50) {
    return this.db.select().from(exportLogs).orderBy(exportLogs.createdAt).limit(limit).all();
  }

  async findByUser(userId: string, limit = 20) {
    return this.db
      .select()
      .from(exportLogs)
      .where(eq(exportLogs.userId, userId))
      .orderBy(exportLogs.createdAt)
      .limit(limit)
      .all();
  }

  async deleteOlderThan(timestamp: number) {
    return this.db.delete(exportLogs).where(gte(exportLogs.createdAt, timestamp)).run();
  }
}
