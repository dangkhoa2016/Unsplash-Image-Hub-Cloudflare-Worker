import { eq, and, lt } from 'drizzle-orm';
import type { DB } from '../db/client';
import { cronLogs } from '../db/schema';

export class CronLogRepository {
  constructor(private db: DB) {}

  async create(data: typeof cronLogs.$inferInsert) {
    return this.db.insert(cronLogs).values(data).returning().get();
  }

  async update(id: string, data: Partial<typeof cronLogs.$inferInsert>) {
    return this.db.update(cronLogs).set(data).where(eq(cronLogs.id, id)).run();
  }

  async deleteOlderThan(timestamp: number) {
    return this.db.delete(cronLogs).where(lt(cronLogs.finishedAt, timestamp)).run();
  }

  async getLastRun(jobName: string) {
    return this.db
      .select()
      .from(cronLogs)
      .where(and(eq(cronLogs.jobName, jobName), eq(cronLogs.status, 'success')))
      .orderBy(cronLogs.startedAt)
      .limit(1)
      .get();
  }
}
