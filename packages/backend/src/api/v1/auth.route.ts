import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import type { AppContext } from '../../types';
import { AuthService } from '../../services/auth.service';
import { createDb } from '../../db/client';
import { UserRepository } from '../../repositories/user.repository';
import { success, error } from '../../lib/response';
import { zodHook } from '../../lib/validation';
import { requireAuth } from '../../middleware/auth.middleware';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

const logoutSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

const auth = new Hono<AppContext>();

auth.post('/login', zValidator('json', loginSchema, zodHook), async (c) => {
  const { email, password } = c.req.valid('json');
  const db = createDb(c.env.DB);
  const authService = new AuthService(db, c.env.JWT_SECRET);

  const ip = c.req.header('CF-Connecting-IP') || undefined;
  const userAgent = c.req.header('User-Agent') || undefined;

  const result = await authService.login(email, password, userAgent, ip);

  if (!result) {
    return error(c, 'Invalid email or password', 401, ['INVALID_CREDENTIALS']);
  }

  return success(c, result, 'Login successful');
});

auth.post('/refresh', zValidator('json', refreshSchema, zodHook), async (c) => {
  const { refreshToken } = c.req.valid('json');
  const db = createDb(c.env.DB);
  const authService = new AuthService(db, c.env.JWT_SECRET);

  try {
    const tokens = await authService.rotateRefreshToken(refreshToken);
    return success(c, tokens, 'Token refreshed');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (message === 'TOKEN_REUSE_DETECTED') {
      return error(c, 'Token reuse detected - all sessions invalidated', 401, [
        'TOKEN_REUSE_DETECTED',
      ]);
    }
    if (message === 'INVALID_REFRESH_TOKEN') {
      return error(c, 'Invalid or expired refresh token', 401, ['INVALID_REFRESH_TOKEN']);
    }
    if (message === 'USER_INACTIVE') {
      return error(c, 'User account is inactive', 401, ['USER_INACTIVE']);
    }
    throw err;
  }
});

auth.post('/logout', requireAuth, zValidator('json', logoutSchema, zodHook), async (c) => {
  const { refreshToken } = c.req.valid('json');
  const db = createDb(c.env.DB);
  const authService = new AuthService(db, c.env.JWT_SECRET);

  if (refreshToken) {
    await authService.revokeToken(refreshToken);
  } else {
    await authService.revokeAllUserTokens(c.get('userId'));
  }

  return success(c, { revoked: true }, 'Logged out successfully');
});

auth.get('/me', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const userRepo = new UserRepository(db);
  const user = await userRepo.findById(userId);

  if (!user) {
    return error(c, 'User not found', 404);
  }

  return success(c, {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
  });
});

export default auth;
