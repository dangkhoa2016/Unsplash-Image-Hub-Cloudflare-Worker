import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import type { AppContext } from '../../types';
import { SettingService } from '../../services/setting.service';
import { createDb } from '../../db/client';
import { success } from '../../lib/response';
import { zodHook } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/authorization';

const bulkUpdateSchema = z.object({
  settings: z.array(
    z.object({
      key: z.string().min(1).max(64),
      value: z.string(),
    })
  ),
});

const settingsRouter = new Hono<AppContext>();

settingsRouter.get('/', async (c) => {
  const db = createDb(c.env.DB);
  const service = new SettingService(db);

  const isAdmin = c.req.query('admin') === 'true';
  const items = isAdmin ? await service.getAll() : await service.getPublic();

  return success(c, items, 'Settings retrieved');
});

settingsRouter.patch(
  '/',
  requireAuth,
  requireRole('admin'),
  zValidator('json', bulkUpdateSchema, zodHook),
  async (c) => {
    const { settings: entries } = c.req.valid('json');
    const db = createDb(c.env.DB);
    const service = new SettingService(db);

    const items = await service.updateBulk(entries, c.get('userId'));
    return success(c, items, 'Settings updated');
  }
);

export default settingsRouter;
