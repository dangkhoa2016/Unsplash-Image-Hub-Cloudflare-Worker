import { z } from 'zod';

// ─── Existing (v0) — backward compatible ─────────────────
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

// ─── New (v1) — Clean Architecture ────────────────────────
export const SettingType = z.enum(['string', 'number', 'boolean', 'json']);
export type SettingType = z.infer<typeof SettingType>;

export const SettingV1 = z.object({
  key: z.string().min(1).max(64),
  value: z.string(),
  type: SettingType,
  description: z.string().nullable(),
  isPublic: z.boolean(),
  updatedBy: z.string().nullable(),
  updatedAt: z.number(),
});
export type SettingV1 = z.infer<typeof SettingV1>;

export const SettingBulkUpdateInput = z.object({
  settings: z.array(
    z.object({
      key: z.string().min(1).max(64),
      value: z.union([z.string(), z.number(), z.boolean()]),
    })
  ),
});
export type SettingBulkUpdateInput = z.infer<typeof SettingBulkUpdateInput>;
