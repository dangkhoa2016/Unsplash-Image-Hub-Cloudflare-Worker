/**
 * Ambient type declarations for Cloudflare bindings.
 * Imported as a side-effect from the entry file.
 */
declare global {
  interface Env {
    /* ----- D1 ----- */
    DB: D1Database;

    /* ----- Vars (non-secret) ----- */
    ENV: string;
    ACCESS_TOKEN_TTL_SECONDS: string;
    REFRESH_TOKEN_TTL_SECONDS: string;
    ALLOWED_ORIGINS: string;

    /* ----- Secrets ----- */
    JWT_ACCESS_SECRET: string;
    JWT_REFRESH_SECRET: string;
  }

  interface ExportedHandler<Env = unknown> {
    fetch: ExportedHandlerFetchHandler<Env>;
    scheduled?: ScheduledHandler<Env>;
  }
}

export {};
