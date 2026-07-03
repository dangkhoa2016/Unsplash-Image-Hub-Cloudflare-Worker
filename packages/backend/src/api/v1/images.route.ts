import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import type { AppContext } from '../../types';
import { ImageService } from '../../services/image.service';
import { createDb } from '../../db/client';
import { success, error } from '../../lib/response';
import { zodHook } from '../../lib/validation';
import { buildPaginatedResponse } from '../../lib/pagination';
import { requireAuth } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/authorization';
import {
  ImageCreateInputV1,
  ImageUpdateInputV1,
  ImageListQueryV1,
} from '@app/shared';

const imagesRouter = new Hono<AppContext>();

imagesRouter.get('/', zValidator('query', ImageListQueryV1, zodHook), async (c) => {
  const query = c.req.valid('query');
  const db = createDb(c.env.DB);
  const service = new ImageService(db);

  const { items, total } = await service.list(query);

  return success(
    c,
    buildPaginatedResponse(items, total, { page: query.page, limit: query.limit }),
    'Images retrieved'
  );
});

imagesRouter.get('/:id', async (c) => {
  const db = createDb(c.env.DB);
  const service = new ImageService(db);

  const item = await service.getById(c.req.param('id'));
  if (!item) {
    return error(c, 'Image not found', 404);
  }

  return success(c, item, 'Image retrieved');
});

imagesRouter.post(
  '/',
  requireAuth,
  requireRole('admin', 'editor'),
  zValidator('json', ImageCreateInputV1, zodHook),
  async (c) => {
    const data = c.req.valid('json');
    const db = createDb(c.env.DB);
    const service = new ImageService(db);

    const item = await service.create(data);
    if (!item) {
      return error(c, 'Image with this checksum already exists', 409);
    }

    return success(c, item, 'Image created');
  }
);

imagesRouter.patch(
  '/:id',
  requireAuth,
  requireRole('admin', 'editor'),
  zValidator('json', ImageUpdateInputV1, zodHook),
  async (c) => {
    const data = c.req.valid('json');
    const db = createDb(c.env.DB);
    const service = new ImageService(db);

    const item = await service.update(c.req.param('id'), data);
    if (!item) {
      return error(c, 'Image not found', 404);
    }

    return success(c, item, 'Image updated');
  }
);

imagesRouter.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  async (c) => {
    const db = createDb(c.env.DB);
    const service = new ImageService(db);

    const deleted = await service.delete(c.req.param('id'));
    if (!deleted) {
      return error(c, 'Image not found', 404);
    }

    return success(c, { deleted: true }, 'Image deleted');
  }
);

export default imagesRouter;
