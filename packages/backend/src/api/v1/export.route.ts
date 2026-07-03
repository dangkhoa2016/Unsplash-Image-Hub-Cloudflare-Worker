import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import type { AppContext } from '../../types';
import { ExportService } from '../../services/export.service';
import { createDb } from '../../db/client';
import { error } from '../../lib/response';
import { zodHook } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth.middleware';
import { ImageExportQueryV1 } from '@app/shared';

const exportRouter = new Hono<AppContext>();

exportRouter.get('/', requireAuth, zValidator('query', ImageExportQueryV1, zodHook), async (c) => {
  const query = c.req.valid('query');
  const db = createDb(c.env.DB);
  const service = new ExportService(db);

  const result = await service.exportImages(
    {
      format: query.format,
      license: query.license,
      status: query.status,
      tag: query.tag,
      limit: query.limit,
    },
    c.get('userId')
  );

  if (!result) {
    return error(c, `Unsupported export format: ${query.format}`, 400);
  }

  c.header('Content-Type', result.mimeType);
  c.header('Content-Disposition', `attachment; filename="${result.filename}"`);
  return c.body(result.content);
});

export default exportRouter;
