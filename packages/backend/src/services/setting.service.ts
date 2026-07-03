import type { DB } from '../db/client';
import { SettingRepository } from '../repositories/setting.repository';

export class SettingService {
  private repo: SettingRepository;

  constructor(db: DB) {
    this.repo = new SettingRepository(db);
  }

  async getPublic() {
    return this.repo.findAll(true);
  }

  async getAll() {
    return this.repo.findAll(false);
  }

  async getByKey(key: string) {
    return this.repo.findByKey(key);
  }

  async updateSingle(
    key: string,
    value: string,
    updatedBy?: string | null
  ) {
    return this.repo.upsert({ key, value, updatedBy });
  }

  async updateBulk(
    entries: { key: string; value: string }[],
    updatedBy?: string | null
  ) {
    await this.repo.bulkUpsert(entries, updatedBy);
    return this.repo.findAll(false);
  }
}
