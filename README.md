# Cloudflare Worker Unsplash Image Hub

A full-stack image management platform built on Cloudflare Workers. Manage, search, and export image metadata from Unsplash with a modern Vue 3 dashboard.

## Architecture

```
cloudflare-worker-unsplash-image-hub/
├── apps/
│   ├── api/               # Legacy Cloudflare Worker (Hono)
│   │   ├── src/           # Routes, middleware, cron
│   │   └── wrangler.toml
│   └── web/               # Vue 3 + Vite frontend (SPA)
│       ├── src/
│       │   ├── components/   # Reusable UI components
│       │   ├── composables/  # Tanstack Vue Query composables
│       │   ├── lib/          # API client, utilities
│       │   ├── pages/        # Route pages
│       │   ├── stores/       # Pinia stores (auth, settings, toast)
│       │   ├── i18n/         # Internationalization (en/vi)
│       │   └── router/       # Vue Router config
│       └── .env.example
├── packages/
│   ├── backend/           # Current Cloudflare Worker (Hono + Drizzle ORM)
│   │   ├── src/
│   │   │   ├── api/v1/        # Route handlers (auth, images, settings, users, export)
│   │   │   ├── db/            # D1 schema & client
│   │   │   ├── lib/           # Crypto, JWT, pagination, response helpers
│   │   │   ├── middleware/    # Auth, rate limiting, error handling
│   │   │   ├── repositories/  # Data access layer
│   │   │   ├── services/      # Business logic
│   │   │   └── cron/          # Scheduled jobs (cleanup, statistics)
│   │   └── wrangler.jsonc
│   └── shared/            # Shared types, schemas, constants
│       └── src/
├── manual-test-coverage/  # Verification scripts (typecheck, lint, test, format)
├── .github/workflows/     # CI/CD pipelines
├── temp/                  # Temporary / scratch files
├── turbo.json             # Turborepo pipeline config
├── pnpm-workspace.yaml    # PNPM workspace definition
└── vitest.workspace.ts    # Vitest workspace config
```

**Backend:** [Hono](https://hono.dev/) framework on Cloudflare Workers, [D1 database](https://developers.cloudflare.com/d1/) (SQLite via [Drizzle ORM](https://orm.drizzle.team/)), [KV](https://developers.cloudflare.com/kv/) for rate limiting, JWT auth with refresh token rotation, cron jobs.

**Frontend:** [Vue 3](https://vuejs.org/) + [Vite](https://vitejs.dev/), [Pinia](https://pinia.vuejs.org/) for state management, [Tanstack Vue Query](https://tanstack.com/query/v5) for server state, [vue-i18n](https://vue-i18n.intlify.dev/) (en/vi), [Tailwind CSS v4](https://tailwindcss.com/), [vue-router](https://router.vuejs.org/).

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Local JWT secret for backend
cat > packages/backend/.dev.vars << 'EOF'
JWT_SECRET="local-dev-secret-change-in-production"
EOF

# 3. Database
pnpm db:generate && pnpm db:migrate:local

# 4. Start dev servers
pnpm dev
```

Open **http://localhost:5173**. The frontend proxies `/api` to the backend automatically.

## Docs

| Guide       | File                                       |
| ----------- | ------------------------------------------ |
| Development | [docs/development.md](docs/development.md) |
| Deployment  | [docs/deployment.md](docs/deployment.md)   |

- **Development** — setup, configuration, running dev servers, database, testing, code quality, troubleshooting
- **Deployment** — D1/KV setup, secrets, build & deploy, CI/CD, rollback, costs

## API Endpoints

All API routes are under `/api/v1`.

| Method | Path                   | Description          |
| ------ | ---------------------- | -------------------- |
| GET    | `/health`              | Health check         |
| POST   | `/api/v1/auth/login`   | User login           |
| POST   | `/api/v1/auth/refresh` | Refresh access token |
| POST   | `/api/v1/auth/logout`  | Logout               |
| GET    | `/api/v1/auth/me`      | Current user profile |
| GET    | `/api/v1/images`       | List images          |
| GET    | `/api/v1/images/:id`   | Get image details    |
| POST   | `/api/v1/images`       | Create image         |
| PATCH  | `/api/v1/images/:id`   | Update image         |
| DELETE | `/api/v1/images/:id`   | Delete image         |
| GET    | `/api/v1/settings`     | List settings        |
| PATCH  | `/api/v1/settings`     | Update settings      |
| GET    | `/api/v1/users`        | List users           |
| GET    | `/api/v1/users/:id`    | Get user details     |
| POST   | `/api/v1/users`        | Create user          |
| PATCH  | `/api/v1/users/:id`    | Update user          |
| DELETE | `/api/v1/users/:id`    | Delete user          |
| GET    | `/api/v1/export`       | Export images        |

## Database Schema

| Table            | Description                    |
| ---------------- | ------------------------------ |
| `users`          | User accounts with roles       |
| `refresh_tokens` | JWT refresh token rotation     |
| `images`         | Image metadata                 |
| `tags`           | Tag definitions                |
| `image_tags`     | Many-to-many image-tag mapping |
| `settings`       | Application settings           |
| `export_logs`    | Export operation history       |
| `cron_logs`      | Cron job execution logs        |

## Export Formats

- **txt** — URL list
- **csv** — Comma-separated with metadata
- **json** — Full metadata JSON
- **aria2** — aria2 download list

## License

MIT
