import type { DB } from '../db/client';
import { ImageRepository } from '../repositories/image.repository';
import { generateId } from '../lib/crypto';

export class ImageService {
  private repo: ImageRepository;

  constructor(db: DB) {
    this.repo = new ImageRepository(db);
  }

  async list(options: Parameters<ImageRepository['findAll']>[0]) {
    const { items, total } = await this.repo.findAll(options);

    const enriched = await Promise.all(
      items.map(async (item) => {
        const tags = await this.repo.getTags(item.id);
        return { ...item, tags };
      })
    );

    return { items: enriched, total };
  }

  async getById(id: string) {
    const item = await this.repo.findById(id);
    if (!item) return null;
    const tags = await this.repo.getTags(item.id);
    return { ...item, tags };
  }

  async getByImageId(imageId: string) {
    const item = await this.repo.findByImageId(imageId);
    if (!item) return null;
    const tags = await this.repo.getTags(item.id);
    return { ...item, tags };
  }

  async create(data: {
    imageId: string;
    filename: string;
    title?: string | null;
    description?: string | null;
    width?: number | null;
    height?: number | null;
    resolution?: string | null;
    mimeType?: string | null;
    license?: string | null;
    photographer?: string | null;
    sourceUrl: string;
    storageKey?: string | null;
    checksumSha256?: string | null;
    sizeBytes?: number | null;
    status?: string;
    tags?: string[];
  }) {
    const { tags: tagNames, ...imageData } = data;

    const existing = await this.repo.findByChecksum(data.checksumSha256 || '');
    if (existing) return null;

    const id = generateId();
    const now = Date.now();

    const row = await this.repo.create({
      id,
      imageId: imageData.imageId,
      filename: imageData.filename,
      title: imageData.title ?? null,
      description: imageData.description ?? null,
      width: imageData.width ?? null,
      height: imageData.height ?? null,
      resolution: imageData.resolution ?? null,
      mimeType: imageData.mimeType ?? null,
      license: imageData.license ?? null,
      photographer: imageData.photographer ?? null,
      sourceUrl: imageData.sourceUrl,
      storageKey: imageData.storageKey ?? null,
      checksumSha256: imageData.checksumSha256 ?? null,
      sizeBytes: imageData.sizeBytes ?? null,
      status: (imageData.status as 'active' | 'archived' | 'pending') ?? 'active',
      createdAt: now,
      updatedAt: now,
    });

    if (tagNames && tagNames.length > 0) {
      await this.repo.setTags(row.id, tagNames);
    }

    const tags = await this.repo.getTags(row.id);
    return { ...row, tags };
  }

  async update(
    id: string,
    data: {
      filename?: string;
      title?: string | null;
      description?: string | null;
      width?: number | null;
      height?: number | null;
      resolution?: string | null;
      mimeType?: string | null;
      license?: string | null;
      photographer?: string | null;
      sourceUrl?: string;
      storageKey?: string | null;
      checksumSha256?: string | null;
      sizeBytes?: number | null;
      status?: string;
      tags?: string[];
    }
  ) {
    const item = await this.repo.findById(id);
    if (!item) return null;

    const { tags: tagNames, ...updateData } = data;

    const updateFields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        updateFields[key] = value === null ? null : value;
      }
    }

    if (Object.keys(updateFields).length > 0) {
      await this.repo.update(id, updateFields);
    }

    if (tagNames !== undefined) {
      await this.repo.setTags(id, tagNames);
    }

    const row = await this.repo.findById(id);
    const tags = await this.repo.getTags(id);
    return { ...row!, tags };
  }

  async delete(id: string) {
    const item = await this.repo.findById(id);
    if (!item) return false;
    await this.repo.delete(id);
    return true;
  }
}
