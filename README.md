# Cloudflare Worker Unsplash Image Hub

A full-stack image management platform on Cloudflare Workers. Manage, search, and export image metadata from Unsplash via a modern Vue 3 dashboard.

## Architecture

The project runs **two** Cloudflare Workers plus a Vue SPA:

| Worker                                | Port | Purpose                                             |
| ------------------------------------- | ---- | --------------------------------------------------- |
| `image-hub-api` (`packages/backend/`) | 8787 | Main API + serves the frontend SPA as static assets |
| `cf-worker-api` (`apps/api/`)         | 8786 | Standalone API worker (supplementary)               |
| `@app/web` (`apps/web/`)              | 5173 | Vite dev server → proxies `/api` to port 8787       |

```
cloudflare-worker-unsplash-image-hub/
├── apps/
│   ├── api/                  # Standalone API worker (Hono)
│   │   ├── src/              # Routes, middleware, cron jobs
│   │   ├── db/               # SQL migrations, seed scripts
│   │   ├── manual/           # DB inspection helpers
│   │   └── wrangler.toml
│   └── web/                  # Vue 3 + Vite SPA frontend
│       ├── src/
│       │   ├── components/   # Reusable UI components
│       │   ├── composables/  # TanStack Vue Query composables
│       │   ├── lib/          # API client, utilities
│       │   ├── pages/        # Route pages
│       │   ├── stores/       # Pinia stores (auth, settings, toast)
│       │   ├── i18n/         # i18n (en/vi)
│       │   └── router/       # Vue Router config
│       └── vite.config.ts
├── packages/
│   ├── backend/              # Main API worker (Hono + Drizzle ORM)
│   │   ├── src/
│   │   │   ├── api/v1/          # Route handlers
│   │   │   ├── db/              # D1 schema & Drizzle client
│   │   │   ├── lib/             # Crypto (PBKDF2), JWT, pagination
│   │   │   ├── middleware/      # Auth, rate limiting, error handling
│   │   │   ├── repositories/    # Data access layer
│   │   │   ├── services/        # Business logic
│   │   │   └── cron/            # Scheduled jobs
│   │   ├── migrations/          # Drizzle-generated migrations
│   │   ├── seeds/               # SQL seed data
│   │   └── wrangler.jsonc
│   └── shared/              # Shared types, Zod schemas, constants
│       └── src/
├── .github/workflows/       # CI/CD pipelines
├── manual-test-coverage/    # Verification scripts
├── turbo.json               # Turborepo pipeline config
├── pnpm-workspace.yaml
└── vitest.workspace.ts
```

**Backend:** [Hono](https://hono.dev/) on Cloudflare Workers, [D1](https://developers.cloudflare.com/d1/) via [Drizzle ORM](https://orm.drizzle.team/), [KV](https://developers.cloudflare.com/kv/) for rate limiting, JWT auth with refresh token rotation, password hashing via Web Crypto API (PBKDF2-SHA256), scheduled cron jobs.

**Frontend:** [Vue 3](https://vuejs.org/) + [Vite](https://vitejs.dev/), [Pinia](https://pinia.vuejs.org/), [TanStack Vue Query](https://tanstack.com/query/v5), [vue-i18n](https://vue-i18n.intlify.dev/) (en/vi), [Tailwind CSS v4](https://tailwindcss.com/), [vue-router](https://router.vuejs.org/).

## Prerequisites

- **Node.js** >= 20
- **pnpm** 11.9.0 — enable via `corepack enable && corepack prepare pnpm@latest --activate`
- **Wrangler CLI** — bundled in `packages/backend`; no global install needed
- **Cloudflare account** with D1 and KV (for `wrangler dev` to create local bindings)

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Set up local secrets

# For packages/backend:
cat > packages/backend/.dev.vars << 'EOF'
JWT_SECRET="local-dev-secret-change-in-production"
EOF

# For apps/api:
cat > apps/api/.dev.vars << 'EOF'
JWT_ACCESS_SECRET="change-me-to-a-long-random-string-min-32-chars"
JWT_REFRESH_SECRET="another-long-random-string-min-32-chars"
EOF

# 3. Generate Drizzle types & apply migrations
pnpm db:generate
pnpm db:migrate:local

# 4. (Optional) Seed sample data & create admin user
pnpm db:seed:local
pnpm admin:create    # creates admin@example.com / admin12345

# 5. Start all dev servers
pnpm dev
```

Open **http://localhost:5173**. The frontend dev server proxies `/api` requests to the backend at port 8787.

## Available Commands

| Command                  | Description                                        |
| ------------------------ | -------------------------------------------------- |
| `pnpm dev`               | Start all dev servers in parallel                  |
| `pnpm build`             | Build all packages                                 |
| `pnpm test`              | Run all tests                                      |
| `pnpm lint`              | Run ESLint across all packages                     |
| `pnpm typecheck`         | Run TypeScript type checking                       |
| `pnpm format`            | Format all source files with Prettier              |
| `pnpm db:generate`       | Generate Drizzle migrations for `packages/backend` |
| `pnpm db:migrate:local`  | Apply migrations to local D1 database              |
| `pnpm db:migrate:prod`   | Apply migrations to remote D1 database             |
| `pnpm db:seed:local`     | Seed default data into local D1                    |
| `pnpm db:seed:prod`      | Seed default data into remote D1                   |
| `pnpm db:inspect`        | Inspect local D1 database (tables, schemas, data)  |
| `pnpm admin:create`      | Create admin user in local D1                      |
| `pnpm admin:create:prod` | Create admin user in remote D1                     |

## Environment Variables

### `packages/backend` (wrangler.jsonc + .dev.vars)

| Variable      | Type   | Default       | Description              |
| ------------- | ------ | ------------- | ------------------------ |
| `JWT_SECRET`  | secret | —             | HMAC key for JWT signing |
| `ENVIRONMENT` | plain  | `development` | Environment name         |

### `apps/api` (wrangler.toml + .dev.vars)

| Variable                    | Type   | Default                     | Description                      |
| --------------------------- | ------ | --------------------------- | -------------------------------- |
| `JWT_ACCESS_SECRET`         | secret | —                           | HMAC key for access tokens       |
| `JWT_REFRESH_SECRET`        | secret | —                           | HMAC key for refresh tokens      |
| `ENV`                       | plain  | `development`               | Environment name                 |
| `ACCESS_TOKEN_TTL_SECONDS`  | plain  | `900`                       | Access token lifetime (15 min)   |
| `REFRESH_TOKEN_TTL_SECONDS` | plain  | `2592000`                   | Refresh token lifetime (30 days) |
| `ALLOWED_ORIGINS`           | plain  | `http://localhost:5173,...` | CORS allowed origins             |

## API Endpoints

All routes are under `/api/v1`. Authentication required unless marked as public.

### Auth

| Method | Path                   | Auth     | Description                      |
| ------ | ---------------------- | -------- | -------------------------------- |
| POST   | `/api/v1/auth/login`   | —        | Login with `{ email, password }` |
| POST   | `/api/v1/auth/refresh` | —        | Refresh access token             |
| POST   | `/api/v1/auth/logout`  | Required | Logout & revoke refresh token    |
| GET    | `/api/v1/auth/me`      | Required | Current user profile             |

### Images

| Method | Path                 | Auth     | Description                                             |
| ------ | -------------------- | -------- | ------------------------------------------------------- |
| GET    | `/api/v1/images`     | Required | List/search images (supports pagination, tag filtering) |
| GET    | `/api/v1/images/:id` | Required | Get image details                                       |
| POST   | `/api/v1/images`     | Required | Create image                                            |
| PATCH  | `/api/v1/images/:id` | Required | Update image                                            |
| DELETE | `/api/v1/images/:id` | Required | Soft-delete image                                       |

### Settings

| Method | Path               | Auth     | Description       |
| ------ | ------------------ | -------- | ----------------- |
| GET    | `/api/v1/settings` | Required | List all settings |
| PATCH  | `/api/v1/settings` | Admin    | Update settings   |

### Users (admin only)

| Method | Path                | Description      |
| ------ | ------------------- | ---------------- |
| GET    | `/api/v1/users`     | List users       |
| GET    | `/api/v1/users/:id` | Get user details |
| POST   | `/api/v1/users`     | Create user      |
| PATCH  | `/api/v1/users/:id` | Update user      |
| DELETE | `/api/v1/users/:id` | Delete user      |

### Export

| Method | Path             | Description                       |
| ------ | ---------------- | --------------------------------- |
| GET    | `/api/v1/export` | Export images in specified format |

### Health

| Method | Path      | Description         |
| ------ | --------- | ------------------- |
| GET    | `/health` | Server health check |

## Export Formats

| Format | Description                        |
| ------ | ---------------------------------- |
| txt    | URL list (one per line)            |
| csv    | Comma-separated with full metadata |
| json   | Complete metadata JSON             |
| aria2  | aria2 download list format         |

## Database Schema

| Table            | Description                                    |
| ---------------- | ---------------------------------------------- |
| `users`          | User accounts with roles (admin, user, viewer) |
| `refresh_tokens` | JWT refresh token rotation                     |
| `images`         | Image metadata from Unsplash                   |
| `tags`           | Tag definitions                                |
| `image_tags`     | Many-to-many image–tag mapping                 |
| `settings`       | Application key-value settings                 |
| `export_logs`    | Export operation audit trail                   |
| `cron_logs`      | Cron job execution logs                        |
| `settings_audit` | Settings change history                        |

## Cron Jobs

Both workers run scheduled tasks:

| Worker          | Schedule           | Jobs                                                |
| --------------- | ------------------ | --------------------------------------------------- |
| `image-hub-api` | Hourly + daily 2am | Token cleanup, export log cleanup, usage statistics |
| `cf-worker-api` | Every 6 hours      | Token cleanup, stale export cleanup                 |

## Admin CLI

```bash
# Create admin user (runs db:migrate automatically first)
pnpm admin:create

# For production
pnpm admin:create:prod
```

Prompts for email, username, and password with inline validation.

## Testing

```bash
pnpm test              # Run all tests
pnpm --filter @image-hub/backend test   # Backend tests only
pnpm --filter @app/web test             # Frontend tests only
```

Test coverage is configured with Vitest v8 provider. Coverage thresholds are enforced at 100% for branches, functions, lines, and statements.

## Deployment

See [docs/deployment.md](docs/deployment.md) for full deployment instructions covering:

- D1 and KV setup
- Secrets management via `wrangler secret put`
- Build and deploy both workers
- CI/CD with GitHub Actions

## Development

See [docs/development.md](docs/development.md) for:

- Detailed project structure
- Running individual dev servers
- Database management
- Code quality tooling (ESLint, Prettier, commitlint)
- Troubleshooting guide

## License

MIT
