/**
 * Settings routes — runtime config editable from the FE.
 *
 *   GET    /api/settings                (auth)  → all settings as key/value record
 *   GET    /api/settings/:key           (auth)  → single setting
 *   PUT    /api/settings/:key           (admin) → upsert + audit log
 *   GET    /api/settings/:key/audit     (admin) → history of changes
 *
 * The body of `PUT` is validated by `SettingUpdateInput` (a JSON-serializable
 * object). Old/new values are JSON-stringified and stored in `settings_audit`.
 */
import { Hono } from 'hono';
import { SettingUpdateInput } from '@app/shared';
import { auth } from '../middleware/auth';
import { err, ok, nowMs } from '../lib/response';

interface SettingRow {
  key: string;
  value: string;
  description: string | null;
  updated_by: number | null;
  updated_at: number;
}

const listAll = async (db: D1Database) => {
  const r = await db.prepare('SELECT * FROM settings ORDER BY key ASC').all<SettingRow>();
  const out: Record<string, unknown> = {};
  for (const row of r.results) {
    try {
      out[row.key] = JSON.parse(row.value);
    } catch {
      out[row.key] = row.value;
    }
  }
  return out;
};

export const settingsRoutes = new Hono();

settingsRoutes.use('/*', auth({ optional: false }));

settingsRoutes.get('/', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM settings ORDER BY key ASC').all<SettingRow>();
  return ok(c, {
    items: rows.results.map((r) => ({
      key: r.key,
      value: safeParse(r.value),
      description: r.description,
      updated_by: r.updated_by,
      updated_at: r.updated_at,
    })),
  });
});

settingsRoutes.get('/keys/:key', async (c) => {
  const key = c.req.param('key');
  const row = await c.env.DB.prepare('SELECT * FROM settings WHERE key = ? LIMIT 1')
    .bind(key)
    .first<SettingRow>();
  if (!row) return err(c, 404, 'not_found', `setting '${key}' not found`);
  return ok(c, {
    key: row.key,
    value: safeParse(row.value),
    description: row.description,
    updated_by: row.updated_by,
    updated_at: row.updated_at,
  });
});

settingsRoutes.use('/keys/:key', auth({ adminOnly: true }));
settingsRoutes.put('/keys/:key', async (c) => {
  const key = c.req.param('key');
  const body = await c.req.json().catch(() => null);
  const parsed = SettingUpdateInput.safeParse(body);
  if (!parsed.success)
    return err(c, 422, 'invalid_input', 'invalid setting payload', parsed.error.flatten());

  const user = c.get('user') as { id: number } | null;
  const newValueText = JSON.stringify(parsed.data.value);
  const old = await c.env.DB.prepare('SELECT value FROM settings WHERE key = ? LIMIT 1')
    .bind(key)
    .first<{ value: string }>();

  const now = nowMs();
  if (old) {
    await c.env.DB.prepare(
      `UPDATE settings SET value = ?, description = ?, updated_by = ?, updated_at = ?
       WHERE key = ?`
    )
      .bind(newValueText, parsed.data.description ?? null, user?.id ?? null, now, key)
      .run();
  } else {
    await c.env.DB.prepare(
      `INSERT INTO settings (key, value, description, updated_by, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    )
      .bind(key, newValueText, parsed.data.description ?? null, user?.id ?? null, now)
      .run();
  }

  await c.env.DB.prepare(
    `INSERT INTO settings_audit (setting_key, old_value, new_value, changed_by, changed_at)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(key, old?.value ?? null, newValueText, user?.id ?? null, now)
    .run();

  return ok(c, { key, value: parsed.data.value, updated_at: now });
});

settingsRoutes.get('/keys/:key/audit', async (c) => {
  const key = c.req.param('key');
  const rows = await c.env.DB.prepare(
    `SELECT id, setting_key, old_value, new_value, changed_by, changed_at
       FROM settings_audit
      WHERE setting_key = ?
      ORDER BY changed_at DESC
      LIMIT 100`
  )
    .bind(key)
    .all();
  return ok(c, { items: rows.results });
});

/* -------------------------------------------------------------------------- */

const safeParse = (s: string): unknown => {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
};
