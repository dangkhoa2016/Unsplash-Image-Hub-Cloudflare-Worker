# Development

## Prerequisites

- **Node.js** >= 20 — [install](https://nodejs.org/)
- **pnpm** >= 9 — enable via corepack:
  ```bash
  corepack enable && corepack prepare pnpm@latest --activate
  ```
- **Wrangler CLI** — bundled in `packages/backend` via pnpm; no global install needed
- **Cloudflare account** with D1 and KV — needed for `wrangler dev` to create local bindings

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Generate Drizzle types & apply migrations to local D1
pnpm db:generate
pnpm db:migrate:local

# 4. (Optional) Seed sample data & create admin user
pnpm db:seed:local
pnpm admin:create

# 5. Start dev servers
pnpm dev
```

Open **http://localhost:5173** in your browser.

## Project Structure

| Package              | Path                | Purpose                                    |
| -------------------- | ------------------- | ------------------------------------------ |
| `@image-hub/backend` | `packages/backend/` | Cloudflare Worker API (Hono + Drizzle ORM) |
| `@app/web`           | `apps/web/`         | Vue 3 + Vite frontend SPA                  |
| `@app/shared`        | `packages/shared/`  | Shared types, Zod schemas, constants       |
| `@app/api`           | `apps/api/`         | (Legacy) Previous API worker               |

## Running Dev Servers

### Both packages (default)

```bash
pnpm dev
```

Uses Turborepo to run both in parallel:

| Package              | Command        | URL                     |
| -------------------- | -------------- | ----------------------- |
| `@image-hub/backend` | `wrangler dev` | `http://localhost:8787` |
| `@app/web`           | `vite`         | `http://localhost:5173` |

### Individually

```bash
pnpm --filter @image-hub/backend dev   # Backend only
pnpm --filter @app/web dev             # Frontend only
```

## API Proxy

In development, the Vite dev server at `localhost:5173` proxies `/api/*` requests
to the backend at `http://127.0.0.1:8787`. This avoids CORS issues.

See `apps/web/vite.config.ts`:

```ts
server: {
  proxy: {
    '/api': {
      target: process.env.VITE_API_TARGET ?? 'http://127.0.0.1:8787',
      changeOrigin: true,
    },
  },
},
```

## Configuration

### Backend (`packages/backend/wrangler.jsonc`)

| Binding       | Type         | Purpose                       |
| ------------- | ------------ | ----------------------------- |
| `DB`          | D1 Database  | Primary data store (SQLite)   |
| `KV`          | KV Namespace | Rate limiting                 |
| `JWT_SECRET`  | Secret       | JWT signing / verification    |
| `ENVIRONMENT` | Variable     | `development` or `production` |

### Backend Secrets (`.dev.vars`)

For local development, Wrangler loads secrets from `packages/backend/.dev.vars`:

```bash
cat > packages/backend/.dev.vars << 'EOF'
JWT_SECRET="my-local-dev-secret-change-in-production"
EOF
```

> `.dev.vars` is gitignored. Never commit secrets.

For production, set secrets via `wrangler secret put`:

```bash
echo "your-production-jwt-secret" | wrangler secret put JWT_SECRET
```

## Database

### Schema

The database uses Cloudflare D1 (SQLite) with Drizzle ORM for schema management.
Schema is defined in `packages/backend/src/db/schema.ts`.

### Tables

| Table            | Description                                                        |
| ---------------- | ------------------------------------------------------------------ |
| `users`          | User accounts with roles (admin/user/viewer)                       |
| `refresh_tokens` | JWT refresh token rotation                                         |
| `images`         | Image metadata (filename, dimensions, license, photographer, etc.) |
| `tags`           | Tag definitions                                                    |
| `image_tags`     | Many-to-many image-tag mapping                                     |
| `settings`       | Application settings (key/value/type)                              |
| `export_logs`    | Export operation history                                           |
| `cron_logs`      | Cron job execution logs                                            |

### Migrations

```bash
# Generate a new migration after changing schema
pnpm db:generate

# Apply to local D1
pnpm db:migrate:local

# Apply to production D1
pnpm db:migrate:prod

# Open Drizzle Studio (GUI for local DB)
pnpm db:studio
```

### Seed data

```bash
# Load seed data into local D1
pnpm db:seed:local

# Load seed data into production D1
pnpm db:seed:prod
```

Seed files are in `packages/backend/seeds/seed.sql`.

### Admin users

```bash
# Create admin user (local) — prompts for email, username, password
pnpm admin:create

# Create admin user (production)
pnpm admin:create:prod
```

The script is at `packages/backend/scripts/create-admin.ts`. It hashes the
password with argon2 (via `hash-wasm`) before storing it.

## Testing

### Run all tests

```bash
pnpm test
```

This runs all workspace test suites via Turborepo.

### Run with coverage

```bash
pnpm coverage
```

Both packages are configured with **100% coverage thresholds** for branches,
functions, lines, and statements (see `vitest.config.ts` in each package).
If coverage drops below 100%, the test run fails.

### Run individually

```bash
pnpm --filter @image-hub/backend test
pnpm --filter @app/web test
```

### Watch mode

```bash
# Backend only (vitest watch)
pnpm --filter @image-hub/backend test:watch
```

### Coverage reports

After running `pnpm coverage`, HTML reports are available at:

- Backend: `packages/backend/coverage/lcov-report/index.html`
- Frontend: `apps/web/coverage/lcov-report/index.html`

### Manual verification

```bash
./manual-test-coverage/run.sh
```

Runs all 4 checks (typecheck + lint + format:check + test) on the current code.
The `manual-test-coverage/` directory also contains `verify-commits.sh` for
per-commit verification across a branch.

## Code Quality

### TypeScript

```bash
# Type-check all packages
pnpm typecheck
```

### Lint

```bash
# ESLint across all packages
pnpm lint
```

### Format

```bash
# Check formatting
pnpm format:check

# Auto-fix formatting
pnpm format
```

## Troubleshooting

### Wrangler can't find D1 database

```bash
# Create a local D1 database
npx wrangler d1 create image-hub-db --experimental-backup

# Or use the one defined in wrangler.jsonc automatically
rm -rf .wrangler
pnpm dev
```

Wrangler auto-creates a local SQLite database on first `wrangler dev` run
if none exists.

### pnpm install fails with lockfile mismatch

```bash
pnpm install --no-frozen-lockfile
pnpm update
```

### Port already in use

```bash
# Kill processes on common ports
kill $(lsof -ti:5173) 2>/dev/null
kill $(lsof -ti:8787) 2>/dev/null
```

### Vite proxy returns 404 for API calls

Make sure the backend is running on port 8787. Check `VITE_API_TARGET` env var
or the fallback in `apps/web/vite.config.ts`.

### Tests fail with coverage below 100%

Check the coverage report (`coverage/lcov-report/index.html`) for uncovered
lines. Add tests for any uncovered branches, functions, or statements.
