import type { DB } from '../db/client';
import { ImageRepository } from '../repositories/image.repository';
import { ExportLogRepository } from '../repositories/export-log.repository';
import { getExportProvider } from './export/registry';
import { generateId } from '../lib/crypto';
import type { ExportRow } from '@app/shared';

export class ExportService {
  private imageRepo: ImageRepository;
  private logRepo: ExportLogRepository;

  constructor(_db: DB) {
    this.imageRepo = new ImageRepository(_db);
    this.logRepo = new ExportLogRepository(_db);
  }

  async exportImages(
    options: {
      format: string;
      license?: string;
      status?: string;
      tag?: string;
      limit: number;
    },
    userId?: string
  ) {
    const provider = getExportProvider(options.format);
    if (!provider) return null;

    const { items } = await this.imageRepo.findAll({
      license: options.license,
      status: options.status,
      tag: options.tag,
      page: 1,
      limit: options.limit,
      sort: 'newest',
    });

    const rows: ExportRow[] = items.map((img) => ({
      id: img.id,
      filename: img.filename,
      sourceUrl: img.sourceUrl,
      width: img.width,
      height: img.height,
      license: img.license,
      checksumSha256: img.checksumSha256,
    }));

    const result = provider.export(rows);

    await this.logRepo.create({
      id: generateId(),
      userId: userId ?? null,
      filterJson: JSON.stringify(options),
      imageCount: rows.length,
      format: options.format as 'json' | 'txt' | 'csv' | 'aria2',
    });

    return result;
  }
}
