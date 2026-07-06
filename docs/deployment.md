# Deployment

## Architecture

The project deploys as a **single Cloudflare Worker** that serves both:

1. The **Vue 3 SPA** (static assets — HTML, JS, CSS)
2. The **API** (dynamic `/api/*` and `/health` routes)

Assets and API are combined via Wrangler's `assets` config in
`packages/backend/wrangler.jsonc`:

```json
{
  "assets": {
    "directory": "../apps/web/dist/",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*", "/health"]
  }
}
```

- Non-API routes → serve static SPA files (with SPA fallback for client-side routing)
- `/api/*` and `/health` → handled by the worker script

## Prerequisites

- [Node.js](https://nodejs.org/) >= 20
- [pnpm](https://pnpm.io/) >= 9
- A [Cloudflare account](https://dash.cloudflare.com/)
- **Wrangler authenticated** — run `npx wrangler login` or set `CLOUDFLARE_API_TOKEN`

## Production D1 Database

### Create a production D1 database

```bash
cd packages/backend
npx wrangler d1 create image-hub-db
```

Copy the returned database ID and update `packages/backend/wrangler.jsonc`:

```json
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "image-hub-db",
      "database_id": "your-database-uuid-here",
      "migrations_dir": "migrations"
    }
  ]
}
```

### Apply migrations

```bash
pnpm db:migrate:prod
```

### (Optional) Seed data

```bash
pnpm db:seed:prod
```

## Production KV Namespace

### Create a KV namespace

```bash
cd packages/backend
npx wrangler kv namespace create image-hub-kv
```

Copy the returned namespace ID and update `wrangler.jsonc`:

```json
{
  "kv_namespaces": [
    {
      "binding": "KV",
      "id": "your-kv-namespace-id"
    }
  ]
}
```

## Secrets

Set production secrets via `wrangler secret put`:

```bash
cd packages/backend
echo "your-production-jwt-secret" | wrangler secret put JWT_SECRET
```

Required secrets:

| Secret       | Purpose                          |
| ------------ | -------------------------------- |
| `JWT_SECRET` | JWT signing and verification key |

## Environment Variable

Set the `ENVIRONMENT` variable in `wrangler.jsonc` or via `wrangler secret put`:

```json
{
  "vars": {
    "ENVIRONMENT": "production"
  }
}
```

## Build & Deploy

### One-command deploy

```bash
pnpm build && cd packages/backend && pnpm deploy
```

This:

1. Builds the Vue frontend → `apps/web/dist/`
2. Deploys the worker with the built assets bundled

### Step by step

```bash
# 1. Build the frontend (type-check + Vite build)
pnpm build

# 2. Deploy to Cloudflare Workers
cd packages/backend
pnpm deploy
```

## CI/CD

The repository includes GitHub Actions workflows in `.github/workflows/`:

### `ci.yml` — Continuous Integration

Triggers on pull requests and pushes to main. Runs:

- `pnpm install`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`

### `cd.yml` — Continuous Deployment

Triggers on push to main. Runs:

- `pnpm install`
- `pnpm build`
- `pnpm deploy` (with `CLOUDFLARE_API_TOKEN`)

> **Note:** The CD workflow requires `CLOUDFLARE_API_TOKEN` set as a
> GitHub Actions secret.

## Post-Deployment Checklist

1. **Health check** — visit `https://your-worker.workers.dev/health`
   ```json
   { "success": true, "data": { "status": "ok" } }
   ```
2. **Authentication** — log in with an admin account at `/login`
3. **Settings** — verify settings page loads and updates work
4. **Images** — check image listing, detail, and search
5. **Export** — test export functionality (txt, csv, json, aria2)

## Rollback

```bash
cd packages/backend

# List recent deployments
npx wrangler deploy --list

# Rollback to a specific version
npx wrangler rollback <version-id>
```

## Worker URL

After deployment, the worker is available at:

```
https://image-hub-api.<your-subdomain>.workers.dev
```

If you have a custom domain configured in Cloudflare:

```
https://images.yourdomain.com
```

No frontend URL configuration is needed — the Worker serves both SPA and API
on the same domain, so relative `/api/*` URLs work automatically.

## Costs

Cloudflare Workers has a generous free tier:

| Resource    | Free Plan Limit                     |
| ----------- | ----------------------------------- |
| Requests    | 100,000 / day                       |
| CPU Time    | 10ms per request (10ms free)        |
| D1 Database | 5 GB storage, 5 million reads/month |
| KV          | 1 GB storage, 1 million reads/day   |

This project typically stays well within free tier limits for moderate use.
