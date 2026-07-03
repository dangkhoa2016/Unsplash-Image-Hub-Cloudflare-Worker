import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// ─── Users ────────────────────────────────────────────────────────────────
export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull().unique(),
    username: text('username').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ['admin', 'user', 'viewer'] })
      .notNull()
      .default('viewer'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    lastLoginAt: integer('last_login_at'),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    updatedAt: integer('updated_at')
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => ({
    emailIdx: index('users_email_idx').on(table.email),
    roleIdx: index('users_role_idx').on(table.role),
  })
);

// ─── Refresh Tokens ───────────────────────────────────────────────────────
export const refreshTokens = sqliteTable(
  'refresh_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    familyId: text('family_id').notNull(),
    deviceInfo: text('device_info'),
    ip: text('ip'),
    expiresAt: integer('expires_at').notNull(),
    revokedAt: integer('revoked_at'),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => ({
    hashIdx: uniqueIndex('rt_hash_idx').on(table.tokenHash),
    familyIdx: index('rt_family_idx').on(table.familyId),
    userIdIdx: index('rt_user_id_idx').on(table.userId),
    expiresIdx: index('rt_expires_idx').on(table.expiresAt),
  })
);

// ─── Images ───────────────────────────────────────────────────────────────
export const images = sqliteTable(
  'images',
  {
    id: text('id').primaryKey(),
    imageId: text('image_id').notNull().unique(),
    filename: text('filename').notNull(),
    title: text('title'),
    description: text('description'),
    width: integer('width'),
    height: integer('height'),
    resolution: text('resolution'),
    mimeType: text('mime_type'),
    license: text('license'),
    photographer: text('photographer'),
    sourceUrl: text('source_url').notNull(),
    storageKey: text('storage_key'),
    checksumSha256: text('checksum_sha256'),
    sizeBytes: integer('size_bytes'),
    status: text('status', { enum: ['active', 'archived', 'pending'] })
      .notNull()
      .default('active'),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    updatedAt: integer('updated_at')
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => ({
    imageIdIdx: uniqueIndex('img_image_id_idx').on(table.imageId),
    checksumIdx: uniqueIndex('img_checksum_idx').on(table.checksumSha256),
    statusIdx: index('img_status_idx').on(table.status),
    licenseIdx: index('img_license_idx').on(table.license),
    createdIdx: index('img_created_idx').on(table.createdAt),
  })
);

// ─── Tags ─────────────────────────────────────────────────────────────────
export const tags = sqliteTable(
  'tags',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull().unique(),
  },
  (table) => ({
    nameIdx: uniqueIndex('tags_name_idx').on(table.name),
  })
);

// ─── Image-Tags (M:N) ─────────────────────────────────────────────────────
export const imageTags = sqliteTable(
  'image_tags',
  {
    imageId: text('image_id')
      .notNull()
      .references(() => images.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (table) => ({
    pk: uniqueIndex('img_tag_pk').on(table.imageId, table.tagId),
    tagIdx: index('img_tag_tag_idx').on(table.tagId),
  })
);

// ─── Settings ─────────────────────────────────────────────────────────────
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  type: text('type', { enum: ['string', 'number', 'boolean', 'json'] })
    .notNull()
    .default('string'),
  description: text('description'),
  isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(false),
  updatedBy: text('updated_by').references(() => users.id),
  updatedAt: integer('updated_at')
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

// ─── Export Logs ──────────────────────────────────────────────────────────
export const exportLogs = sqliteTable(
  'export_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id),
    filterJson: text('filter_json'),
    imageCount: integer('image_count'),
    format: text('format', { enum: ['txt', 'csv', 'json', 'aria2'] }),
    createdAt: integer('created_at')
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => ({
    userIdIdx: index('el_user_id_idx').on(table.userId),
    createdIdx: index('el_created_idx').on(table.createdAt),
  })
);

// ─── Cron Logs ────────────────────────────────────────────────────────────
export const cronLogs = sqliteTable(
  'cron_logs',
  {
    id: text('id').primaryKey(),
    jobName: text('job_name').notNull(),
    status: text('status', { enum: ['success', 'failed'] }).notNull(),
    message: text('message'),
    startedAt: integer('started_at').notNull(),
    finishedAt: integer('finished_at'),
  },
  (table) => ({
    jobIdx: index('cl_job_idx').on(table.jobName),
  })
);
