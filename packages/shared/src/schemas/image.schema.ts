import { z } from 'zod';

// ─── Existing (v0) — backward compatible ─────────────────
export const ImageLicense = z.enum([
  'CC0',
  'CC-BY',
  'CC-BY-SA',
  'CC-BY-NC',
  'Royalty-Free',
  'Editorial',
  'Other',
]);
export type ImageLicense = z.infer<typeof ImageLicense>;

export const ImageRecord = z.object({
  id: z.string(),
  filename: z.string(),
  mime_type: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  resolution: z.string(),
  file_size: z.number().int().nonnegative(),
  license: ImageLicense.nullable(),
  photographer: z.string().nullable(),
  taken_at: z.number().nullable(),
  source_url: z.string().url().nullable(),
  tags: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  created_at: z.number(),
  updated_at: z.number(),
});
export type ImageRecord = z.infer<typeof ImageRecord>;

export const ImageCreateInput = z.object({
  filename: z.string().min(1).max(256),
  mime_type: z.string().min(1).max(64),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  file_size: z.number().int().nonnegative(),
  license: ImageLicense.nullable().default(null),
  photographer: z.string().max(128).nullable().default(null),
  taken_at: z.number().int().nullable().default(null),
  source_url: z.string().url().nullable().default(null),
  tags: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.unknown()).nullable().default(null),
});
export type ImageCreateInput = z.infer<typeof ImageCreateInput>;

export const ImageUpdateInput = ImageCreateInput.partial();
export type ImageUpdateInput = z.infer<typeof ImageUpdateInput>;

export const ImageListQuery = z.object({
  q: z.string().optional(),
  license: ImageLicense.optional(),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['created_at', 'filename', 'width', 'height', 'file_size']).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
export type ImageListQuery = z.infer<typeof ImageListQuery>;

export const ImageListResponse = z.object({
  items: z.array(ImageRecord),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
});
export type ImageListResponse = z.infer<typeof ImageListResponse>;

export const ImageExportFormat = z.enum(['txt', 'csv', 'json']);
export type ImageExportFormat = z.infer<typeof ImageExportFormat>;

export const ImageExportQuery = z.object({
  format: ImageExportFormat.default('txt'),
  license: ImageLicense.optional(),
  q: z.string().optional(),
});
export type ImageExportQuery = z.infer<typeof ImageExportQuery>;

// ─── New (v1) — Clean Architecture ────────────────────────
export const ImageRecordV1 = z.object({
  id: z.string(),
  imageId: z.string(),
  filename: z.string(),
  title: z.string().nullable(),
  description: z.string().nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  resolution: z.string().nullable(),
  mimeType: z.string().nullable(),
  license: ImageLicense.nullable(),
  photographer: z.string().nullable(),
  sourceUrl: z.string().url(),
  storageKey: z.string().nullable(),
  checksumSha256: z.string().nullable(),
  sizeBytes: z.number().int().nonnegative().nullable(),
  status: z.enum(['active', 'archived', 'pending']),
  createdAt: z.number(),
  updatedAt: z.number(),
  tags: z.array(z.string()).default([]),
});
export type ImageRecordV1 = z.infer<typeof ImageRecordV1>;

export const ImageCreateInputV1 = z.object({
  imageId: z.string().min(1).max(64),
  filename: z.string().min(1).max(256),
  title: z.string().max(256).nullable().default(null),
  description: z.string().max(1024).nullable().default(null),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  mimeType: z.string().min(1).max(64),
  license: ImageLicense.nullable().default(null),
  photographer: z.string().max(128).nullable().default(null),
  sourceUrl: z.string().url(),
  storageKey: z.string().nullable().default(null),
  checksumSha256: z.string().nullable().default(null),
  sizeBytes: z.number().int().nonnegative(),
  status: z.enum(['active', 'archived', 'pending']).default('active'),
});
export type ImageCreateInputV1 = z.infer<typeof ImageCreateInputV1>;

export const ImageUpdateInputV1 = ImageCreateInputV1.partial();
export type ImageUpdateInputV1 = z.infer<typeof ImageUpdateInputV1>;

export const ImageListQueryV1 = z.object({
  q: z.string().optional(),
  license: ImageLicense.optional(),
  status: z.enum(['active', 'archived', 'pending', 'all']).default('all'),
  tag: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  sort: z.enum(['newest', 'oldest', 'largest', 'smallest']).default('newest'),
});
export type ImageListQueryV1 = z.infer<typeof ImageListQueryV1>;

export const ImageExportFormatV1 = z.enum(['txt', 'csv', 'json', 'aria2']);
export type ImageExportFormatV1 = z.infer<typeof ImageExportFormatV1>;

export const ImageExportQueryV1 = z.object({
  format: ImageExportFormatV1.default('txt'),
  license: ImageLicense.optional(),
  status: z.enum(['active', 'archived', 'pending', 'all']).default('active'),
  tag: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(10000).default(1000),
});
export type ImageExportQueryV1 = z.infer<typeof ImageExportQueryV1>;
