/**
 * Images routes — list, get, create, update, delete, and bulk URL export.
 *
 *   GET    /api/images            ?q=&license=&page=&page_size=&sort=&order=
 *   POST   /api/images            (admin) — create metadata record
 *   GET    /api/images/:id
 *   PATCH  /api/images/:id        (admin)
 *   DELETE /api/images/:id        (admin)
 *   GET    /api/images/export     ?format=txt|csv|json  → flat URL list
 *
 * Bulk download is intentionally NOT done inside the Worker — we just emit a
 * file that aria2c / rclone can consume directly:
 *   aria2c -i urls.txt           # txt (one URL per line, # comments allowed)
 *   rclone copyurl :http:... ... # via --files-from for csv/json
 */
import { Hono } from 'hono';
import { ImageCreateInput, ImageExportQuery, ImageListQuery, ImageUpdateInput } from '@app/shared';
import { auth } from '../middleware/auth';
import { err, ok, nowMs } from '../lib/response';
import { mapImageRow, safeJsonArray, stmt, type ImageRow } from '../lib/d1';

export const imageRoutes = new Hono();

imageRoutes.get('/', async (c) => {
  const parsed = ImageListQuery.safeParse(Object.fromEntries(new URL(c.req.url).searchParams));
  if (!parsed.success)
    return err(c, 422, 'invalid_query', 'invalid list query', parsed.error.flatten());

  const { q, license, page, page_size: ps, sort, order } = parsed.data;
  const where: string[] = [];
  const args: unknown[] = [];

  if (q) {
    where.push('(filename LIKE ? OR photographer LIKE ? OR tags LIKE ?)');
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (license) {
    where.push('license = ?');
    args.push(license);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total =
    (
      await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM images ${whereSql}`)
        .bind(...args)
        .first<{ n: number }>()
    )?.n ?? 0;

  const allowed = new Set(['created_at', 'filename', 'width', 'height', 'file_size']);
  const sortCol = allowed.has(sort) ? sort : 'created_at';
  const orderDir = order === 'asc' ? 'ASC' : 'DESC';

  const offset = (page - 1) * ps;
  const rows = await c.env.DB.prepare(
    `SELECT * FROM images ${whereSql} ORDER BY ${sortCol} ${orderDir} LIMIT ? OFFSET ?`
  )
    .bind(...args, ps, offset)
    .all<ImageRow>();

  return ok(c, {
    items: rows.results.map(mapImageRow),
    total,
    page,
    page_size: ps,
  });
});

imageRoutes.get('/export', async (c) => {
  const parsed = ImageExportQuery.safeParse(Object.fromEntries(new URL(c.req.url).searchParams));
  if (!parsed.success)
    return err(c, 422, 'invalid_query', 'invalid export query', parsed.error.flatten());

  const { q, license, format } = parsed.data;
  const where: string[] = ['source_url IS NOT NULL'];
  const args: unknown[] = [];
  if (q) {
    where.push('(filename LIKE ? OR photographer LIKE ? OR tags LIKE ?)');
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (license) {
    where.push('license = ?');
    args.push(license);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;

  const rows = await c.env.DB.prepare(
    `SELECT id, filename, source_url, license FROM images ${whereSql} ORDER BY created_at DESC`
  )
    .bind(...args)
    .all<{ id: string; filename: string; source_url: string | null; license: string | null }>();

  let body: string;
  let mime: string;
  if (format === 'json') {
    body = JSON.stringify(rows.results, null, 2);
    mime = 'application/json';
  } else if (format === 'csv') {
    const lines = ['id,filename,license,url'];
    for (const r of rows.results) {
      if (!r.source_url) continue;
      // RFC4180-ish: quote when comma / quote present, escape quotes by doubling.
      const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
      lines.push([r.id, esc(r.filename), r.license ?? '', r.source_url].join(','));
    }
    body = lines.join('\n');
    mime = 'text/csv';
  } else {
    body = rows.results
      .filter((r) => r.source_url)
      .map((r) => `${r.source_url}  # id=${r.id}  license=${r.license ?? ''}\n`)
      .join('');
    mime = 'text/plain';
  }

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': mime + '; charset=utf-8',
      'Content-Disposition': `attachment; filename="images.${format}"`,
      // already set by CORS middleware:
      'Cache-Control': 'no-store',
    },
  });
});

imageRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');
  const row = await stmt(
    c.env.DB,
    'SELECT * FROM images WHERE id = ? LIMIT 1',
    id
  ).first<ImageRow>();
  if (!row) return err(c, 404, 'not_found', 'image not found');
  return ok(c, mapImageRow(row));
});

imageRoutes.use('/', auth({ optional: false, adminOnly: true }));
imageRoutes.post('/', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = ImageCreateInput.safeParse(body);
  if (!parsed.success)
    return err(c, 422, 'invalid_input', 'invalid image payload', parsed.error.flatten());

  const id = crypto.randomUUID();
  const now = nowMs();
  const i = parsed.data;
  const tags = JSON.stringify(i.tags ?? []);
  const metadata = i.metadata ? JSON.stringify(i.metadata) : null;

  await c.env.DB.prepare(
    `INSERT INTO images
      (id, filename, mime_type, width, height, file_size, license, photographer,
       taken_at, source_url, tags, metadata, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      i.filename,
      i.mime_type,
      i.width,
      i.height,
      i.file_size,
      i.license,
      i.photographer,
      i.taken_at,
      i.source_url,
      tags,
      metadata,
      now,
      now
    )
    .run();

  const row = await stmt(c.env.DB, 'SELECT * FROM images WHERE id = ?', id).first<ImageRow>();
  return ok(c, mapImageRow(row!));
});

imageRoutes.use('/:id', auth({ optional: false, adminOnly: true }));
imageRoutes.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = ImageUpdateInput.safeParse(body);
  if (!parsed.success)
    return err(c, 422, 'invalid_input', 'invalid image payload', parsed.error.flatten());

  const existing = await stmt(c.env.DB, 'SELECT id FROM images WHERE id = ?', id).first();
  if (!existing) return err(c, 404, 'not_found', 'image not found');

  const fields: string[] = [];
  const values: unknown[] = [];

  const i = parsed.data;
  const col = (name: string, v: unknown) => {
    fields.push(`${name} = ?`);
    values.push(v);
  };
  if (i.filename !== undefined) col('filename', i.filename);
  if (i.mime_type !== undefined) col('mime_type', i.mime_type);
  if (i.width !== undefined) col('width', i.width);
  if (i.height !== undefined) col('height', i.height);
  if (i.file_size !== undefined) col('file_size', i.file_size);
  if (i.license !== undefined) col('license', i.license);
  if (i.photographer !== undefined) col('photographer', i.photographer);
  if (i.taken_at !== undefined) col('taken_at', i.taken_at);
  if (i.source_url !== undefined) col('source_url', i.source_url);
  if (i.tags !== undefined) col('tags', JSON.stringify(i.tags));
  if (i.metadata !== undefined) col('metadata', i.metadata ? JSON.stringify(i.metadata) : null);

  if (!fields.length) return err(c, 422, 'noop', 'no fields to update');

  fields.push('updated_at = ?');
  values.push(nowMs());
  values.push(id);

  await stmt(c.env.DB, `UPDATE images SET ${fields.join(', ')} WHERE id = ?`, ...values).run();
  const row = await stmt(c.env.DB, 'SELECT * FROM images WHERE id = ?', id).first<ImageRow>();
  return ok(c, mapImageRow(row!));
});

imageRoutes.delete('/:id', async (c) => {
  const id = c.req.param('id');
  const res = await stmt(c.env.DB, 'DELETE FROM images WHERE id = ?', id).run();
  if (!res.meta.changes) return err(c, 404, 'not_found', 'image not found');
  return ok(c, { deleted: id });
});

/**
 * Light helper for cron jobs that need to count rows.
 * (Not exposed as a public route — used by lib/cron.)
 */
export const countImagesWithLicenses = async (db: D1Database) => {
  return db
    .prepare('SELECT license, COUNT(*) AS n FROM images GROUP BY license')
    .all<{ license: string | null; n: number }>();
};
