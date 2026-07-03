/**
 * Scheduled (cron) jobs.
 *
 * Wire more jobs by adding to JOBS. Each job:
 *  - writes a `cron_runs` row at start,
 *  - returns a summary (logged) and is updated at finish,
 *  - is wrapped in try/catch so one bad job doesn't poison the schedule.
 *
 * Per-job locking: not yet needed (single concurrent invocation per Worker),
 * but the table is shaped so we can add a `claimed_by` column later when a
 * higher-frequency schedule lands.
 */
import { nowMs } from '../lib/response';
import { countImagesWithLicenses } from '../routes/images';

export type JobResult = { summary: unknown };

interface CronEnv {
  DB: D1Database;
}

const recordStart = async (db: D1Database, jobName: string): Promise<number> => {
  const started_at = nowMs();
  const r = await db
    .prepare(`INSERT INTO cron_runs (job_name, started_at, status) VALUES (?, ?, 'running')`)
    .bind(jobName, started_at)
    .run();
  return Number(r.meta.last_row_id ?? 0);
};

const recordFinish = async (
  db: D1Database,
  id: number,
  status: 'success' | 'failed',
  error?: unknown,
  details?: unknown
) => {
  await db
    .prepare(
      `UPDATE cron_runs
        SET finished_at = ?, status = ?, error = ?, details = ?
      WHERE id = ?`
    )
    .bind(
      nowMs(),
      status,
      error ? String((error as Error).stack ?? error) : null,
      details ? JSON.stringify(details) : null,
      id
    )
    .run();
};

const withLogging = (name: string, env: CronEnv, fn: () => Promise<JobResult>) => {
  return (async () => {
    const id = await recordStart(env.DB, name);
    try {
      const result = await fn();
      await recordFinish(env.DB, id, 'success', undefined, result.summary);
      console.log(`[cron:${name}] ok`, JSON.stringify(result.summary));
      return result;
    } catch (e) {
      await recordFinish(env.DB, id, 'failed', e);
      console.error(`[cron:${name}] failed`, e);
      throw e;
    }
  })();
};

/* ---------- job bodies ---------- */

const refreshSourceCounts = async (env: CronEnv): Promise<JobResult> => {
  const grouping = await countImagesWithLicenses(env.DB);
  const total = grouping.results.reduce((acc, r) => acc + r.n, 0);
  return {
    summary: {
      total,
      byLicense: Object.fromEntries(grouping.results.map((r) => [r.license ?? 'unset', r.n])),
    },
  };
};

const expireRefreshTokens = async (env: CronEnv): Promise<JobResult> => {
  const res = await env.DB.prepare(
    `UPDATE refresh_tokens SET revoked = 1 WHERE expires_at < ? AND revoked = 0`
  )
    .bind(nowMs())
    .run();
  return { summary: { revoked: res.meta.changes ?? 0 } };
};

const pruneOldCronRuns = async (env: CronEnv): Promise<JobResult> => {
  const cutoff = nowMs() - 30 * 24 * 60 * 60 * 1000; // 30 days
  const res = await env.DB.prepare(
    `DELETE FROM cron_runs WHERE finished_at IS NOT NULL AND finished_at < ?`
  )
    .bind(cutoff)
    .run();
  return { summary: { removed: res.meta.changes ?? 0 } };
};

/* ---------- registration ---------- */

export const JOBS: Record<string, (env: CronEnv) => Promise<JobResult>> = {
  refresh_source_counts: refreshSourceCounts,
  expire_refresh_tokens: expireRefreshTokens,
  prune_old_cron_runs: pruneOldCronRuns,
};

/**
 * The default scheduled handler — runs every registered job.
 * Cloudflare passes `(controller, env, ctx)`; we dispatch accordingly.
 */
export const handleScheduled = async (
  _controller: ScheduledController,
  env: Env,
  _ctx: ExecutionContext
) => {
  // Honour the runtime toggle `cron.refresh_enabled` (defaulted to true).
  const flag = await env.DB.prepare(
    `SELECT value FROM settings WHERE key = 'cron.refresh_enabled' LIMIT 1`
  ).first<{ value: string }>();
  let enabled = true;
  try {
    enabled = flag ? Boolean(JSON.parse(flag.value)) : true;
  } catch {
    enabled = flag?.value === 'true';
  }
  if (!enabled) {
    console.log('[cron] globally disabled');
    return;
  }

  for (const [name, fn] of Object.entries(JOBS)) {
    try {
      await withLogging(name, env, () => fn(env));
    } catch (e) {
      // Errors already recorded; do not abort other jobs.
      console.error(`[cron] job ${name} failed`, e);
    }
  }
};
