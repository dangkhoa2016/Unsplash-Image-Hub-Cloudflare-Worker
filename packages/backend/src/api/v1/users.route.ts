import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import type { AppContext } from '../../types';
import { UserService } from '../../services/user.service';
import { createDb } from '../../db/client';
import { success, error } from '../../lib/response';
import { zodHook } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/authorization';

const createUserSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(30),
  password: z.string().min(8).max(128),
  role: z.enum(['admin', 'user', 'viewer']).default('viewer'),
});

const updateUserSchema = z.object({
  email: z.string().email().optional(),
  username: z.string().min(3).max(30).optional(),
  role: z.enum(['admin', 'user', 'viewer']).optional(),
  isActive: z.boolean().optional(),
});

const usersRouter = new Hono<AppContext>();

usersRouter.get('/', requireAuth, requireRole('admin'), async (c) => {
  const db = createDb(c.env.DB);
  const service = new UserService(db);
  const items = await service.list();
  return success(c, items, 'Users retrieved');
});

usersRouter.get('/:id', requireAuth, requireRole('admin'), async (c) => {
  const db = createDb(c.env.DB);
  const service = new UserService(db);
  const user = await service.getById(c.req.param('id'));
  if (!user) return error(c, 'User not found', 404);
  return success(c, user, 'User retrieved');
});

usersRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  zValidator('json', createUserSchema, zodHook),
  async (c) => {
    const data = c.req.valid('json');
    const db = createDb(c.env.DB);
    const service = new UserService(db);

    const user = await service.create(data);
    if (!user) return error(c, 'Email already exists', 409);

    return success(c, user, 'User created');
  }
);

usersRouter.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  zValidator('json', updateUserSchema, zodHook),
  async (c) => {
    const data = c.req.valid('json');
    const db = createDb(c.env.DB);
    const service = new UserService(db);

    const user = await service.update(c.req.param('id'), data);
    if (!user) return error(c, 'User not found', 404);

    return success(c, user, 'User updated');
  }
);

usersRouter.delete('/:id', requireAuth, requireRole('admin'), async (c) => {
  const db = createDb(c.env.DB);
  const service = new UserService(db);

  const deleted = await service.delete(c.req.param('id'));
  if (!deleted) return error(c, 'User not found', 404);

  return success(c, { deleted: true }, 'User deleted');
});

export default usersRouter;
