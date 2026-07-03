import { z } from 'zod';

/* ============================================================================
 * Auth
 * ========================================================================== */

export const LoginInput = z.object({
  username: z.string().min(3).max(64),
  password: z.string().min(8).max(128),
});
export type LoginInput = z.infer<typeof LoginInput>;

export const TokenPair = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.literal('Bearer'),
  expires_in: z.number().int().positive(),
});
export type TokenPair = z.infer<typeof TokenPair>;

export const RefreshInput = z.object({
  refresh_token: z.string().min(10),
});
export type RefreshInput = z.infer<typeof RefreshInput>;

export const UserPublic = z.object({
  id: z.number().int(),
  username: z.string(),
  role: z.enum(['admin', 'user']),
});
export type UserPublic = z.infer<typeof UserPublic>;

/* ============================================================================
 * Images
 * ========================================================================== */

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

/**
 * Returned by GET /api/images/export — a flat line-per-image URL list
 * suitable to feed into `aria2c -i` or `rclone copyurl --files-from`.
 */
export const ImageExportFormat = z.enum(['txt', 'csv', 'json']);
export type ImageExportFormat = z.infer<typeof ImageExportFormat>;

export const ImageExportQuery = z.object({
  format: ImageExportFormat.default('txt'),
  license: ImageLicense.optional(),
  q: z.string().optional(),
});
export type ImageExportQuery = z.infer<typeof ImageExportQuery>;

/* ============================================================================
 * Settings
 * ========================================================================== */

export const SettingValue = z.record(z.string(), z.unknown());
export type SettingValue = z.infer<typeof SettingValue>;

export const Setting = z.object({
  key: z.string().min(1).max(64),
  value: SettingValue,
  description: z.string().nullable(),
  updated_by: z.number().int().nullable(),
  updated_at: z.number(),
});
export type Setting = z.infer<typeof Setting>;

export const SettingUpdateInput = z.object({
  value: SettingValue,
  description: z.string().max(512).nullable().optional(),
});
export type SettingUpdateInput = z.infer<typeof SettingUpdateInput>;

/* ============================================================================
 * Generic
 * ========================================================================== */

export const ApiError = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;

export const OkResponse = <T extends z.ZodTypeAny>(data: T) => z.object({ data });

export const Locale = z.enum(['en', 'vi']);
export type Locale = z.infer<typeof Locale>;
