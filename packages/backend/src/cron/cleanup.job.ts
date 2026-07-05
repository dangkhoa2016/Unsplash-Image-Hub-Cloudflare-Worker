import { lt, isNotNull, and } from 'drizzle-orm';
import { refreshTokens, exportLogs } from '../db/schema';

export async function cleanupExpiredTokens(_env: Record<string, unknown>, db: any) {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;

  const deletedTokens = await db
    .delete(refreshTokens)
    .where(
      and(
        isNotNull(refreshTokens.revokedAt),
        lt(refreshTokens.revokedAt, thirtyDaysAgo)
      )
    )
    .run();

  const deletedLogs = await db
    .delete(exportLogs)
    .where(lt(exportLogs.createdAt, ninetyDaysAgo))
    .run();

  console.log(
    `[CRON] Cleanup: removed ${deletedTokens.meta?.changes ?? 0} expired tokens, ${deletedLogs.meta?.changes ?? 0} old export logs`
  );
}
