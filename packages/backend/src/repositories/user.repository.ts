import { eq } from 'drizzle-orm';
import type { DB } from '../db/client';
import { users } from '../db/schema';

export class UserRepository {
  constructor(private db: DB) {}

  async findByEmail(email: string) {
    return this.db.select().from(users).where(eq(users.email, email)).get();
  }

  async findById(id: string) {
    return this.db.select().from(users).where(eq(users.id, id)).get();
  }

  async findByUsername(username: string) {
    return this.db.select().from(users).where(eq(users.username, username)).get();
  }

  async findAll() {
    return this.db.select().from(users).all();
  }

  async create(data: typeof users.$inferInsert) {
    return this.db.insert(users).values(data).returning().get();
  }

  async update(id: string, data: Record<string, unknown>) {
    return this.db
      .update(users)
      .set({ ...data, updatedAt: Date.now() })
      .where(eq(users.id, id))
      .returning()
      .get();
  }

  async delete(id: string) {
    return this.db.delete(users).where(eq(users.id, id)).run();
  }
}
