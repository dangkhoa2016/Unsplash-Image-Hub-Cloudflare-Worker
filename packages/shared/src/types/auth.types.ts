export type UserRole = 'admin' | 'user' | 'viewer';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: {
    id: string;
    email: string;
    username: string;
    role: UserRole;
  };
}

export interface JwtPayload {
  sub: string;
  role: UserRole;
  exp: number;
}
