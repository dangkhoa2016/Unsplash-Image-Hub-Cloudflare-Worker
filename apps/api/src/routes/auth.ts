/**
 * Auth routes — login, refresh, me.
 *
 *   POST /api/auth/login        { username, password } → { access, refresh }
 *   POST /api/auth/refresh      { refresh_token }      → { access, refresh }
 *   POST /api/auth/logout       (Bearer)              → revoke current refresh token
 *   GET  /api/auth/me           (Bearer)              → current user
 */
import { Hono } from 'hono';
import { LoginInput, RefreshInput, UserPublic } from '@app/shared';
import { auth } from '../middleware/auth';
import { err, ok, parseMs, nowMs } from '../lib/response';
import { verifyPassword } from '../lib/argon2';
import {
  fingerprintToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../lib/jwt';

interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: 'admin' | 'user';
  is_active: number;
}

export const authRoutes = new Hono();

authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = LoginInput.safeParse(body);
  if (!parsed.success)
    return err(c, 422, 'invalid_input', 'invalid login payload', parsed.error.flatten());

  const { username, password } = parsed.data;
  const row = await c.env.DB.prepare(
    'SELECT id, username, password_hash, role, is_active FROM users WHERE username = ? LIMIT 1'
  )
    .bind(username)
    .first<UserRow>();

  if (!row || !row.is_active) {
    return err(c, 401, 'invalid_credentials', 'invalid username or password');
  }

  const matched = await verifyPassword(row.password_hash, password);
  if (!matched) return err(c, 401, 'invalid_credentials', 'invalid username or password');

  const atTtl = parseMs(c.env.ACCESS_TOKEN_TTL_SECONDS, 900);
  const rtTtl = parseMs(c.env.REFRESH_TOKEN_TTL_SECONDS, 2_592_000);

  const access = await signAccessToken(row.id, row.role, c.env.JWT_ACCESS_SECRET, atTtl);
  const refresh = await signRefreshToken(row.id, c.env.JWT_REFRESH_SECRET, rtTtl);

  await c.env.DB.prepare(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?)`
  )
    .bind(row.id, refresh.tokenHash, refresh.expiresAt, nowMs())
    .run();

  await c.env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?')
    .bind(nowMs(), row.id)
    .run();

  return ok(c, {
    access_token: access,
    refresh_token: refresh.token,
    token_type: 'Bearer',
    expires_in: atTtl,
  });
});

authRoutes.post('/refresh', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = RefreshInput.safeParse(body);
  if (!parsed.success) return err(c, 422, 'invalid_input', 'invalid refresh payload');

  let payload: Awaited<ReturnType<typeof verifyRefreshToken>>;
  try {
    payload = await verifyRefreshToken(parsed.data.refresh_token, c.env.JWT_REFRESH_SECRET);
  } catch {
    return err(c, 401, 'invalid_token', 'invalid or expired refresh token');
  }

  const tokenHash = await fingerprintToken(parsed.data.refresh_token);
  const stored = await c.env.DB.prepare(
    'SELECT user_id, expires_at, revoked FROM refresh_tokens WHERE token_hash = ? LIMIT 1'
  )
    .bind(tokenHash)
    .first<{ user_id: number; expires_at: number; revoked: number }>();

  if (!stored || stored.revoked || stored.expires_at < nowMs()) {
    return err(c, 401, 'invalid_token', 'refresh token revoked or expired');
  }

  const userRow = await c.env.DB.prepare(
    'SELECT id, role FROM users WHERE id = ? AND is_active = 1 LIMIT 1'
  )
    .bind(stored.user_id)
    .first<{ id: number; role: 'admin' | 'user' }>();

  if (!userRow) return err(c, 401, 'invalid_token', 'user not found or inactive');

  // Rotate: revoke the presented refresh token, issue a new pair.
  await c.env.DB.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?')
    .bind(tokenHash)
    .run();

  const atTtl = parseMs(c.env.ACCESS_TOKEN_TTL_SECONDS, 900);
  const rtTtl = parseMs(c.env.REFRESH_TOKEN_TTL_SECONDS, 2_592_000);

  const access = await signAccessToken(userRow.id, userRow.role, c.env.JWT_ACCESS_SECRET, atTtl);
  const newRefresh = await signRefreshToken(userRow.id, c.env.JWT_REFRESH_SECRET, rtTtl);

  await c.env.DB.prepare(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?)`
  )
    .bind(userRow.id, newRefresh.tokenHash, newRefresh.expiresAt, nowMs())
    .run();

  return ok(c, {
    access_token: access,
    refresh_token: newRefresh.token,
    token_type: 'Bearer',
    expires_in: atTtl,
  });
});

authRoutes.use('/me', auth({ optional: false }));
authRoutes.get('/me', async (c) => {
  const u = c.get('user') as { id: number; role: 'admin' | 'user' } | null;
  if (!u) return err(c, 401, 'unauthorized', 'login required');
  const row = await c.env.DB.prepare('SELECT id, username, role FROM users WHERE id = ? LIMIT 1')
    .bind(u.id)
    .first<{ id: number; username: string; role: 'admin' | 'user' }>();
  if (!row) return err(c, 404, 'not_found', 'user not found');
  return ok(c, UserPublic.parse(row));
});

authRoutes.use('/logout', auth({ optional: false }));
authRoutes.post('/logout', async (c) => {
  const header = c.req.header('authorization') ?? '';
  // We revoke the access token's TTL-stamped refresh side via the body or
  // — if absent — revoke ALL active tokens for the user (logout-everywhere).
  const body = (await c.req.json().catch(() => null)) as { refresh_token?: string } | null;

  const u = c.get('user') as { id: number; role: 'admin' | 'user' } | null;
  if (!u) return err(c, 401, 'unauthorized', 'login required');

  if (body?.refresh_token) {
    const tokenHash = await fingerprintToken(body.refresh_token);
    await c.env.DB.prepare(
      'UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ? AND token_hash = ?'
    )
      .bind(u.id, tokenHash)
      .run();
  } else {
    await c.env.DB.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?')
      .bind(u.id)
      .run();
  }
  // Access token cannot be revoked server-side (JWT is stateless); the FE
  // should drop it from storage on its end.
  void header; // silence unused
  return ok(c, { revoked: true });
});
