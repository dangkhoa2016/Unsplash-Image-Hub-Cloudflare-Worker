import { eq, and, isNull } from 'drizzle-orm';
import type { DB } from '../db/client';
import { refreshTokens } from '../db/schema';

export class RefreshTokenRepository {
  constructor(private db: DB) {}

  async findByHash(hash: string) {
    return this.db.select().from(refreshTokens).where(eq(refreshTokens.tokenHash, hash)).get();
  }

  async revoke(id: string) {
    return this.db
      .update(refreshTokens)
      .set({ revokedAt: Date.now() })
      .where(eq(refreshTokens.id, id))
      .run();
  }

  async revokeFamily(familyId: string) {
    return this.db
      .update(refreshTokens)
      .set({ revokedAt: Date.now() })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)))
      .run();
  }

  async revokeAllForUser(userId: string) {
    return this.db
      .update(refreshTokens)
      .set({ revokedAt: Date.now() })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)))
      .run();
  }

  async create(data: Record<string, unknown>) {
    return this.db
      .insert(refreshTokens)
      .values(data as never)
      .run();
  }

  async deleteExpired(_before: number) {
    return this.db.delete(refreshTokens).run();
  }
}
