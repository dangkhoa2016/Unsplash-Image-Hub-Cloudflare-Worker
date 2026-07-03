import type { Env } from '../env';

export type AppBindings = { Bindings: Env };

export interface AppVariables {
  userId: string;
  userRole: 'admin' | 'user' | 'viewer';
  requestId: string;
}

export type AppContext = { Bindings: Env; Variables: AppVariables };
