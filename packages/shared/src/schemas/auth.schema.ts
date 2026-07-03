import { z } from 'zod';

// ─── Existing (v0) — backward compatible ─────────────────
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

// ─── New (v1) — Clean Architecture ────────────────────────
export const LoginInputV1 = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});
export type LoginInputV1 = z.infer<typeof LoginInputV1>;

export const RefreshInputV1 = z.object({
  refreshToken: z.string().min(10),
});
export type RefreshInputV1 = z.infer<typeof RefreshInputV1>;

export const UserPublicV1 = z.object({
  id: z.string(),
  email: z.string(),
  username: z.string(),
  role: z.enum(['admin', 'user', 'viewer']),
});
export type UserPublicV1 = z.infer<typeof UserPublicV1>;
