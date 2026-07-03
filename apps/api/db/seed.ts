/**
 * Seed the local database with a default admin (idempotent).
 * Password is read from SEED_ADMIN_PASSWORD, default 'admin12345'.
 * Run: pnpm db:seed
 *
 * Production bootstrap is intentionally NOT here — use `pnpm admin:create`.
 */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../src/lib/argon2';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const USERNAME = process.env.SEED_ADMIN_USERNAME ?? 'admin@example.com';
const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'admin12345';
const ROLE = 'admin';

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(USERNAME)) {
  console.error('SEED_ADMIN_USERNAME must be a valid email address');
  process.exit(1);
}
if (PASSWORD.length < 8) {
  console.error('SEED_ADMIN_PASSWORD must be at least 8 characters');
  process.exit(1);
}

const passwordHash = await hashPassword(PASSWORD);

// Tiny SQL builder (avoid extra deps).
const sql = `
  INSERT OR IGNORE INTO users (username, password_hash, role, created_at, updated_at)
  VALUES (
    '${USERNAME}',
    '${passwordHash}',
    '${ROLE}',
    ${Date.now()},
    ${Date.now()}
  );
`;

const tmpFile = resolve(__dirname, '.tmp-seed.sql');
writeFileSync(tmpFile, sql);

try {
  execSync(`pnpm exec wrangler d1 execute app_db --local --file="${tmpFile}"`, {
    stdio: 'inherit',
    cwd: ROOT,
  });
  console.log(`✓ seeded user "${USERNAME}" with role "${ROLE}"`);
} finally {
  try {
    execSync(`rm -f "${tmpFile}"`);
  } catch {
    /* ignore */
  }
}
