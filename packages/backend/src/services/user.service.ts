import type { DB } from '../db/client';
import { UserRepository } from '../repositories/user.repository';
import { generateId } from '../lib/crypto';
import { hashUserPassword } from '../lib/password';

type PublicUser = {
  id: string;
  email: string;
  username: string;
  role: string;
  isActive: number;
  lastLoginAt: number | null;
  createdAt: number;
  updatedAt: number;
};

function toPublic(row: { passwordHash: string } & Record<string, unknown>): PublicUser {
  return {
    id: row.id as string,
    email: row.email as string,
    username: row.username as string,
    role: row.role as string,
    isActive: row.isActive as number,
    lastLoginAt: row.lastLoginAt as number | null,
    createdAt: row.createdAt as number,
    updatedAt: row.updatedAt as number,
  };
}

export class UserService {
  private repo: UserRepository;

  constructor(db: DB) {
    this.repo = new UserRepository(db);
  }

  async list() {
    const rows = await this.repo.findAll();
    return rows.map(toPublic);
  }

  async getById(id: string) {
    const user = await this.repo.findById(id);
    return user ? toPublic(user) : null;
  }

  async create(data: {
    email: string;
    username: string;
    password: string;
    role?: 'admin' | 'user' | 'viewer';
  }) {
    const existing = await this.repo.findByEmail(data.email);
    if (existing) return null;

    const passwordHash = await hashUserPassword(data.password);
    const row = await this.repo.create({
      id: generateId(),
      email: data.email,
      username: data.username,
      passwordHash,
      role: data.role ?? 'viewer',
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });

    return toPublic(row);
  }

  async update(
    id: string,
    data: { email?: string; username?: string; role?: string; isActive?: boolean }
  ) {
    const user = await this.repo.findById(id);
    if (!user) return null;

    const updateData: Record<string, unknown> = {};
    if (data.email !== undefined) updateData.email = data.email;
    if (data.username !== undefined) updateData.username = data.username;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    if (Object.keys(updateData).length === 0) {
      return toPublic(user);
    }

    const row = await this.repo.update(id, updateData);
    return toPublic(row!);
  }

  async delete(id: string) {
    const user = await this.repo.findById(id);
    if (!user) return false;
    await this.repo.delete(id);
    return true;
  }
}
