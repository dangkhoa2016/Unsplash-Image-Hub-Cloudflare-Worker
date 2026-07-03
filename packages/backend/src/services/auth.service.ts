import { eq, and, gt } from 'drizzle-orm';
import type { DB } from '../db/client';
import { refreshTokens } from '../db/schema';
import { UserRepository } from '../repositories/user.repository';
import { RefreshTokenRepository } from '../repositories/refresh-token.repository';
import { signAccessToken } from '../lib/jwt';
import {
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from '../lib/refresh-token';
import { verifyUserPassword } from '../lib/password';
import { generateId } from '../lib/crypto';
import type { LoginResponse } from '@app/shared';

export class AuthService {
  private userRepo: UserRepository;
  private rtRepo: RefreshTokenRepository;

  constructor(
    private db: DB,
    private jwtSecret: string
  ) {
    this.userRepo = new UserRepository(db);
    this.rtRepo = new RefreshTokenRepository(db);
  }

  async login(
    email: string,
    password: string,
    deviceInfo?: string,
    ip?: string
  ): Promise<LoginResponse | null> {
    const user = await this.userRepo.findByEmail(email);
    if (!user || !user.isActive) return null;

    const valid = await verifyUserPassword(password, user.passwordHash);
    if (!valid) return null;

    await this.userRepo.update(user.id, { lastLoginAt: Date.now() });

    const tokens = await this.issueTokenPair(user, deviceInfo, ip);
    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
      },
    };
  }

  async issueTokenPair(
    user: { id: string; role: 'admin' | 'user' | 'viewer' },
    deviceInfo?: string,
    ip?: string
  ) {
    const accessToken = await signAccessToken({ sub: user.id, role: user.role }, this.jwtSecret);

    const rawRefresh = generateRefreshToken();
    const tokenHash = await hashRefreshToken(rawRefresh);
    const familyId = crypto.randomUUID();

    await this.rtRepo.create({
      id: generateId(),
      userId: user.id,
      tokenHash,
      familyId,
      deviceInfo: deviceInfo || null,
      ip: ip || null,
      expiresAt: getRefreshTokenExpiry(),
    });

    return { accessToken, refreshToken: rawRefresh };
  }

  async rotateRefreshToken(oldRawToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const hash = await hashRefreshToken(oldRawToken);

    const existing = await this.db
      .select()
      .from(refreshTokens)
      .where(and(eq(refreshTokens.tokenHash, hash), gt(refreshTokens.expiresAt, Date.now())))
      .get();

    if (!existing) {
      throw new Error('INVALID_REFRESH_TOKEN');
    }

    if (existing.revokedAt) {
      await this.rtRepo.revokeFamily(existing.familyId);
      throw new Error('TOKEN_REUSE_DETECTED');
    }

    await this.rtRepo.revoke(existing.id);

    const user = await this.userRepo.findById(existing.userId);
    if (!user || !user.isActive) {
      throw new Error('USER_INACTIVE');
    }

    const newAccessToken = await signAccessToken({ sub: user.id, role: user.role }, this.jwtSecret);

    const newRawRefresh = generateRefreshToken();
    const newTokenHash = await hashRefreshToken(newRawRefresh);

    await this.rtRepo.create({
      id: generateId(),
      userId: user.id,
      tokenHash: newTokenHash,
      familyId: existing.familyId,
      deviceInfo: existing.deviceInfo,
      ip: existing.ip,
      expiresAt: getRefreshTokenExpiry(),
    });

    return { accessToken: newAccessToken, refreshToken: newRawRefresh };
  }

  async revokeToken(rawToken: string) {
    const hash = await hashRefreshToken(rawToken);
    const stored = await this.rtRepo.findByHash(hash);
    if (stored && !stored.revokedAt) {
      await this.rtRepo.revoke(stored.id);
    }
  }

  async revokeAllUserTokens(userId: string) {
    await this.rtRepo.revokeAllForUser(userId);
  }
}
