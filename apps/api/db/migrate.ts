/**
 * Migration runner.
 *
 * Usage:
 *   pnpm db:status                                  # show applied / pending
 *   pnpm db:migrate                                 # apply pending (local)
 *   pnpm db:migrate -- --remote                     # apply pending (remote)
 *   pnpm db:rollback                                # roll back last applied
 *   pnpm db:rollback -- --remote -- --steps=3      # roll back N steps (remote)
 *   pnpm db:reset                                   # destructive reset (local)
 *
 * Convention:
 *   - One file per migration: db/migrations/NNNN_name.sql  (forward) OR
 *     NNNN_name.down.sql                                  (rollback)
 *   - Forward and rollback files are paired by stem.
 *   - Files are immutable once applied (the runner refuses to re-apply).
 */
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

type Mode = 'apply' | 'rollback' | 'status' | 'reset';

const argv = process.argv.slice(2);
const flags = new Set(argv.filter((a) => a.startsWith('--')));
const opt = (name: string, fallback?: string) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1]! : fallback;
};

const cmd = (argv[0] ?? 'apply') as Mode;
const isRemote = flags.has('--remote');
const dbName = opt('db', 'app_db');
const steps = parseInt(opt('steps', '1'), 10);

const MIGRATIONS_DIR = resolve(__dirname, 'migrations');
const STATE_FILE = resolve(__dirname, '.migrations.state.json');

/* ------------------------------------------------------------------------- */
/* helpers                                                                   */
/* ------------------------------------------------------------------------- */

const bootstrap = `
  CREATE TABLE IF NOT EXISTS _migrations (
    name       TEXT PRIMARY KEY,
    applied_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS _migrations_rollback (
    name       TEXT PRIMARY KEY,
    applied_at INTEGER NOT NULL
  );
`;

const listMigrations = (): Array<{ name: string; full: string }> => {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql') && !f.endsWith('.down.sql'))
    .sort();
  return files.map((name) => ({ name, full: join(MIGRATIONS_DIR, name) }));
};

const findDownFile = (forwardName: string): string | null => {
  const stem = forwardName.replace(/\.sql$/, '');
  const down = join(MIGRATIONS_DIR, `${stem}.down.sql`);
  return statSync(down, { throwIfNoFile: false })?.isFile() ? down : null;
};

const loadState = (): { applied: string[] } => {
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return { applied: [] };
  }
};

const saveState = (s: { applied: string[] }) => {
  writeFileSync(STATE_FILE, JSON.stringify(s, null, 2));
};

/**
 * Execute a SQL script using Wrangler's D1 CLI.
 * Wrangler prints results to stdout/stderr; we just tee them.
 */
const runSql = (sql: string) => {
  const flag = isRemote ? '--remote' : '--local';
  const tmpFile = resolve(__dirname, `.tmp-${Date.now()}.sql`);
  writeFileSync(tmpFile, sql);
  try {
    execSync(`pnpm exec wrangler d1 execute ${dbName} ${flag} --file="${tmpFile}"`, {
      stdio: 'inherit',
      cwd: resolve(__dirname, '..'),
    });
  } finally {
    try {
      execSync(`rm -f "${tmpFile}"`);
    } catch {
      /* ignore */
    }
  }
};

/**
 * Execute a read-only query against D1 and return parsed JSON results.
 * Uses --json flag for machine-readable output.
 */
const queryD1 = (sql: string): any[] => {
  const flag = isRemote ? '--remote' : '--local';
  const tmpFile = resolve(__dirname, `.tmp-${Date.now()}.sql`);
  writeFileSync(tmpFile, sql);
  try {
    const out = execSync(
      `pnpm exec wrangler d1 execute ${dbName} ${flag} --json --file="${tmpFile}"`,
      { encoding: 'utf8', cwd: resolve(__dirname, '..') }
    );
    const parsed = JSON.parse(out);
    return parsed[0]?.results ?? [];
  } catch {
    return [];
  } finally {
    try {
      execSync(`rm -f "${tmpFile}"`);
    } catch {
      /* ignore */
    }
  }
};

/**
 * Get the set of applied migration names from the D1 _migrations table.
 * This is the authoritative source of truth — the file-based state is
 * merely a cache kept in sync after every apply/rollback.
 */
const loadD1Applied = (): Set<string> => {
  const results = queryD1('SELECT name FROM _migrations ORDER BY name');
  return new Set(results.map((r: any) => r.name));
};

/* ------------------------------------------------------------------------- */
/* commands                                                                  */
/* ------------------------------------------------------------------------- */

const status = () => {
  runSql(bootstrap);
  const applied = Array.from(loadD1Applied()).sort();
  const all = listMigrations().map((m) => m.name);
  console.log('Applied:');
  for (const m of applied) console.log(`  ✓ ${m}`);
  console.log('\nPending:');
  for (const m of all) if (!applied.includes(m)) console.log(`  • ${m}`);
};

const apply = () => {
  runSql(bootstrap);

  // D1 _migrations table is the authoritative source; merge file state as
  // a fallback for sessions that saved state before we tracked in D1.
  const d1Set = loadD1Applied();
  const fileState = loadState();
  const set = d1Set.size > 0 ? d1Set : new Set(fileState.applied);
  for (const name of fileState.applied) set.add(name);

  const all = listMigrations();
  let appliedCount = 0;

  for (const { name, full } of all) {
    if (set.has(name)) continue;
    console.log(`▶ applying ${name}`);
    runSql(readFileSync(full, 'utf8'));
    runSql(`INSERT INTO _migrations (name, applied_at) VALUES ('${name}', ${Date.now()});`);
    set.add(name);
    appliedCount++;
  }

  saveState({ applied: Array.from(set) });
  console.log(appliedCount === 0 ? '✓ nothing to apply' : `✓ applied ${appliedCount} migration(s)`);
};

const rollback = () => {
  runSql(bootstrap);

  const d1Set = loadD1Applied();
  const applied = Array.from(d1Set).sort();
  if (applied.length === 0) {
    console.log('✓ nothing to rollback');
    return;
  }
  const toUndo = applied.slice(-steps).reverse();

  for (const name of toUndo) {
    const down = findDownFile(name);
    if (!down) {
      console.error(`✗ no .down.sql paired for ${name}; skipping`);
      continue;
    }
    console.log(`◀ rolling back ${name}`);
    runSql(readFileSync(down, 'utf8'));
    runSql(`DELETE FROM _migrations WHERE name='${name}';`);
  }

  const remaining = Array.from(loadD1Applied()).sort();
  saveState({ applied: remaining });
  console.log(`✓ rolled back ${steps} step(s)`);
};

const reset = () => {
  if (isRemote) {
    console.error('✗ --reset is local-only');
    process.exit(1);
  }
  console.warn('⚠ dropping all tables in local D1...');
  runSql(`
    DROP TABLE IF EXISTS cron_runs;
    DROP TABLE IF EXISTS settings_audit;
    DROP TABLE IF EXISTS settings;
    DROP TABLE IF EXISTS images;
    DROP TABLE IF EXISTS refresh_tokens;
    DROP TABLE IF EXISTS users;
    DROP TABLE IF EXISTS _migrations;
    DROP TABLE IF EXISTS _migrations_rollback;
  `);
  saveState({ applied: [] });
  console.log('✓ reset complete');
};

switch (cmd) {
  case 'apply':
    apply();
    break;
  case 'rollback':
    rollback();
    break;
  case 'status':
    status();
    break;
  case 'reset':
    reset();
    break;
  default:
    console.error(`unknown command: ${cmd}`);
    process.exit(1);
}
