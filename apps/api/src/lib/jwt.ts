/**
 * JWT helpers (HS256 via jose — edge-compatible).
 *
 * Tokens carry only `sub` (user id) + `role`. The refresh token's jti
 * is also stored in `refresh_tokens` so we can revoke it.
 */
import { type JWTPayload, SignJWT, jwtVerify } from 'jose';

const enc = new TextEncoder();

const atKey = (secret: string) => enc.encode(secret);

const sha256 = async (data: string): Promise<string> => {
  const hash = await crypto.subtle.digest('SHA-256', enc.encode(data));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

export interface AccessTokenClaims extends JWTPayload {
  sub: string;
  role: 'admin' | 'user';
}

export interface RefreshTokenClaims extends JWTPayload {
  sub: string;
  jti: string;
}

export const signAccessToken = async (
  userId: number,
  role: 'admin' | 'user',
  secret: string,
  ttlSeconds: number
) => {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(atKey(secret));
};

export const signRefreshToken = async (userId: number, secret: string, ttlSeconds: number) => {
  const jti = crypto.randomUUID();
  const token = await new SignJWT({ jti })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(atKey(secret));
  // Deterministic fingerprint for DB lookup on revocation.
  const hashHex = await sha256(token);
  return { token, tokenHash: hashHex, jti, expiresAt: Date.now() + ttlSeconds * 1000 };
};

export const verifyAccessToken = async (token: string, secret: string) => {
  const { payload } = await jwtVerify<AccessTokenClaims>(token, atKey(secret));
  if (!payload.sub) throw new Error('missing sub');
  return payload;
};

export const verifyRefreshToken = async (token: string, secret: string) => {
  const { payload } = await jwtVerify<RefreshTokenClaims>(token, atKey(secret));
  if (!payload.sub || !payload.jti) throw new Error('missing sub/jti');
  return payload;
};

export const fingerprintToken = async (token: string): Promise<string> => {
  return sha256(token);
};
