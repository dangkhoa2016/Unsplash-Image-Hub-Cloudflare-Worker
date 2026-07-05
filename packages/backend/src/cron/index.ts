import { createDb } from '../db/client';
import { CronLogRepository } from '../repositories/cron-log.repository';
import { generateId } from '../lib/crypto';
import { cleanupExpiredTokens } from './cleanup.job';
import { generateStatistics } from './statistics.job';

interface CronJob {
  name: string;
  schedule: string;
  run(env: Record<string, unknown>, db: ReturnType<typeof createDb>): Promise<void>;
}

const JOBS: CronJob[] = [
  { name: 'cleanup-tokens', schedule: '0 * * * *', run: cleanupExpiredTokens },
  { name: 'generate-statistics', schedule: '0 2 * * *', run: generateStatistics },
];

export async function cronHandler(event: ScheduledEvent, env: Record<string, unknown>) {
  const db = createDb((env as any).DB as D1Database);
  const cronRepo = new CronLogRepository(db);

  for (const job of JOBS) {
    if (event.cron !== job.schedule) continue;

    const id = generateId();
    const startedAt = Date.now();

    try {
      await cronRepo.create({
        id,
        jobName: job.name,
        status: 'success',
        startedAt,
        message: 'Running...',
      });

      await job.run(env, db);

      await cronRepo.update(id, {
        status: 'success',
        message: 'Completed successfully',
        finishedAt: Date.now(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      await cronRepo.update(id, {
        status: 'failed',
        message,
        finishedAt: Date.now(),
      });
      console.error(`[CRON] ${job.name} failed:`, err);
    }
  }
}
