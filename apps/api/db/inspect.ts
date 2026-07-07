/**
 * Inspect local D1 database — schema, row counts, and data preview.
 *
 * Usage:
 *   pnpm db:inspect                                 # full inspection (local)
 *   pnpm db:inspect -- --remote                     # remote database
 *   pnpm db:inspect -- --tables=users,images        # filter to specific tables
 *
 * Depends only on wrangler + tsx (no sqlite3 CLI needed).
 *
 * Batches SQL into as few wrangler invocations as possible:
 *   1. list tables + row counts + DDL
 *   2. per-table data preview
 */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const argv = process.argv.slice(2);
const flags = new Set(argv.filter((a) => a.startsWith('--')));
const opt = (name: string, fallback?: string) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1]! : fallback;
};
const dbName = opt('db', 'app_db');
const isRemote = flags.has('--remote');
const filterTables = opt('tables')
  ?.split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const flag = isRemote ? '--remote' : '--local';

/* ------------------------------------------------------------------------- */
/*   wrangler helper                                                         */
/* ------------------------------------------------------------------------- */

type SqlBatch = Array<{ tag: string; sql: string }>;

/**
 * Execute a batch of SQL statements in a single wrangler call.
 * Returns results keyed by tag.
 */
const batchQuery = (batch: SqlBatch): Map<string, any[]> => {
  const tmpFile = resolve(__dirname, `.tmp-${Date.now()}.sql`);
  const sql = batch.map(({ sql }) => sql).join('\n');
  writeFileSync(tmpFile, sql);
  try {
    const out = execSync(
      `pnpm exec wrangler d1 execute ${dbName} ${flag} --json --file="${tmpFile}"`,
      { encoding: 'utf8', cwd: resolve(__dirname, '..') }
    );
    const blocks = JSON.parse(out) as Array<{ results: any[] }>;
    const map = new Map<string, any[]>();
    for (let i = 0; i < batch.length; i++) {
      map.set(batch[i].tag, blocks[i]?.results ?? []);
    }
    return map;
  } catch {
    return new Map();
  } finally {
    try {
      execSync(`rm -f "${tmpFile}"`);
    } catch {
      /* ignore */
    }
  }
};

/* ------------------------------------------------------------------------- */
/*   helpers                                                                 */
/* ------------------------------------------------------------------------- */

type Column = { cid: number; name: string; type: string; notnull: boolean; pk: boolean };
type FKey = {
  id: number;
  seq: number;
  table: string;
  from: string;
  to: string;
  on_update: string;
  on_delete: string;
  match: string;
};

const pad = (s: string, w: number) => s.padEnd(w);
const hr = (w: number) => '─'.repeat(w);

const YES = '\x1b[32m✔\x1b[0m';

/* ------------------------------------------------------------------------- */
/*   1 — metadata pass: tables, counts, DDL, columns, foreign keys           */
/* ------------------------------------------------------------------------- */

const tableList =
  batchQuery([
    {
      tag: 'tables',
      sql: "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name;",
    },
  ]).get('tables') ?? [];

const allTables = tableList.map((r: any) => r.name as string);

if (allTables.length === 0) {
  console.log('No user tables found.');
  process.exit(0);
}

const targets = filterTables ? allTables.filter((t) => filterTables!.includes(t)) : allTables;
if (targets.length === 0) {
  console.log(`No matching tables for: ${filterTables?.join(', ')}`);
  process.exit(0);
}

// Build a single batch: per table — row count, DDL, table_info, foreign_key_list
const metaBatch: SqlBatch = [];

for (const name of targets) {
  metaBatch.push(
    { tag: `count:${name}`, sql: `SELECT COUNT(*) AS count FROM "${name}";` },
    {
      tag: `ddl:${name}`,
      sql: `SELECT sql FROM sqlite_master WHERE type='table' AND name='${name}';`,
    },
    { tag: `cols:${name}`, sql: `PRAGMA table_info("${name}");` },
    { tag: `fks:${name}`, sql: `PRAGMA foreign_key_list("${name}");` }
  );
}

const metaResults = batchQuery(metaBatch);

/* ------------------------------------------------------------------ */
/*   render: table size preview                                       */
/* ------------------------------------------------------------------ */

console.log(`\n\x1b[1m  DATABASE :\x1b[0m ${dbName} (${isRemote ? 'remote' : 'local'})\n`);

console.log(`  ${pad('table', 24)} ${pad('rows', 10)} ${pad('cols', 6)}  columns`);
console.log(`  ${hr(24)} ${hr(10)} ${hr(6)}  ${hr(30)}`);

const sizes: Array<{ name: string; count: number }> = [];

for (const name of targets) {
  const count = (metaResults.get(`count:${name}`)?.[0] as any)?.count ?? 0;
  const cols = (metaResults.get(`cols:${name}`) ?? []) as Column[];
  const colNames = cols.map((c) => c.name).join(', ');
  console.log(
    `  ${pad(name, 24)} ${pad(String(count), 10)} ${pad(String(cols.length), 6)}  ${colNames}`
  );
  sizes.push({ name, count });
}

/* ------------------------------------------------------------------ */
/*   render: schema detail                                            */
/* ------------------------------------------------------------------ */

for (const name of targets) {
  const cols = (metaResults.get(`cols:${name}`) ?? []) as Column[];
  const fks = (metaResults.get(`fks:${name}`) ?? []) as FKey[];
  const ddlRows = metaResults.get(`ddl:${name}`) ?? [];

  console.log(`\n\x1b[1m  ── ${name} ──\x1b[0m`);

  if (ddlRows[0]?.sql) {
    for (const line of (ddlRows[0].sql as string).split('\n')) {
      console.log(`  ${line}`);
    }
  }

  console.log(
    `\n  ${pad('column', 20)} ${pad('type', 12)} ${pad('pk', 4)} ${pad('required', 9)} ${'fk'}`
  );
  console.log(`  ${hr(20)} ${hr(12)} ${hr(4)} ${hr(9)} ${hr(20)}`);

  for (const c of cols) {
    const fk = fks.find((f) => f.from === c.name);
    const fkLabel = fk ? `${fk.table}(${fk.to})` : '';
    console.log(
      `  ${pad(c.name, 20)} ${pad(c.type, 12)} ${pad(c.pk ? YES : '', 4)} ${pad(c.notnull ? YES : '', 9)} ${fkLabel}`
    );
  }
}

/* ------------------------------------------------------------------ */
/*   2 — data preview pass: one batch per table with rows             */
/* ------------------------------------------------------------------ */

const dataBatch: SqlBatch = [];

for (const { name, count } of sizes) {
  if (count === 0) continue;
  const cols = (metaResults.get(`cols:${name}`) ?? []) as Column[];
  const colNames = cols.map((c) => `"${c.name}"`).join(', ');
  dataBatch.push({
    tag: `data:${name}`,
    sql: `SELECT ${colNames} FROM "${name}" ORDER BY ${cols[0].name} LIMIT 20;`,
  });
}

const dataResults = dataBatch.length > 0 ? batchQuery(dataBatch) : new Map<string, any[]>();

for (const { name, count } of sizes) {
  if (count === 0) continue;

  const rows = dataResults.get(`data:${name}`) ?? [];
  const cols = (metaResults.get(`cols:${name}`) ?? []) as Column[];

  console.log(
    `\n\x1b[1m  ── ${name} (${Math.min(count, 20)} of ${count} row${count === 1 ? '' : 's'}) ──\x1b[0m`
  );

  const widths = cols.map((c) =>
    Math.max(c.name.length, ...rows.map((r: any) => String(r[c.name] ?? '(null)').length), 6)
  );

  const printRow = (row: Record<string, any>, sep: string) =>
    cols.map((c, i) => pad(String(row[c.name] ?? '(null)'), widths[i])).join(sep);

  console.log(`  ${printRow(Object.fromEntries(cols.map((c) => [c.name, c.name])), ' │ ')}`);
  console.log(`  ${widths.map((w) => hr(w)).join('─┼─')}`);

  for (const row of rows) {
    console.log(`  ${printRow(row, ' │ ')}`);
  }

  if (count > 20) {
    console.log(`  ... ${count - 20} more row${count - 20 === 1 ? '' : 's'}`);
  }
}

console.log('');
