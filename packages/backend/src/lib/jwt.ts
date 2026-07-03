import { sign, verify } from 'hono/utils/jwt/jwt';
import type { JwtPayload } from '@app/shared';
import type { UserRole } from '@app/shared';

export const ACCESS_TOKEN_TTL = 900;

export async function signAccessToken(
  payload: { sub: string; role: UserRole },
  secret: string,
  ttlSeconds = ACCESS_TOKEN_TTL
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  return sign({ ...payload, exp }, secret, 'HS256');
}

export async function verifyAccessToken(token: string, secret: string): Promise<JwtPayload> {
  const decoded = await verify(token, secret, 'HS256');
  return decoded as unknown as JwtPayload;
}
