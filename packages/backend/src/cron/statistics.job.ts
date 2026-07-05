import { count, isNull } from 'drizzle-orm';
import { users, images, refreshTokens } from '../db/schema';

export async function generateStatistics(_env: Record<string, unknown>, db: any) {
  const userCount = await db.select({ value: count() }).from(users).get();
  const imageCount = await db.select({ value: count() }).from(images).get();
  const tokenCount = await db
    .select({ value: count() })
    .from(refreshTokens)
    .where(isNull(refreshTokens.revokedAt))
    .get();

  console.log(
    `[CRON] Statistics: ${userCount?.value ?? 0} users, ${imageCount?.value ?? 0} images, ${tokenCount?.value ?? 0} active tokens`
  );
}
