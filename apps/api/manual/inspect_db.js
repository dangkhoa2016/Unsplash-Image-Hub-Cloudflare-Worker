import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');

const DATABASE_NAME = process.env.DATABASE_NAME || process.argv[2] || 'app_db';

function resolveStateDirectory() {
  return path.join(projectRoot, '.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
}

function resolveDatabasePath() {
  const explicitPath = process.env.DATABASE_PATH;
  if (explicitPath) {
    return path.isAbsolute(explicitPath)
      ? explicitPath
      : path.resolve(projectRoot, explicitPath);
  }

  const stateDir = resolveStateDirectory();
  if (!fs.existsSync(stateDir)) {
    throw new Error(`State directory does not exist: ${stateDir}`);
  }

  const sqliteFiles = fs
    .readdirSync(stateDir)
    .filter((fileName) => fileName.endsWith('.sqlite') && fileName !== 'metadata.sqlite')
    .map((fileName) => path.join(stateDir, fileName))
    .sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs);

  if (sqliteFiles.length === 0) {
    throw new Error(`No SQLite data files found in ${stateDir}`);
  }

  if (sqliteFiles.length > 1) {
    console.warn(`Found ${sqliteFiles.length} SQLite files in ${stateDir}; using the most recently updated file.`);
  }

  return sqliteFiles[0];
}

function runSqlite(databasePath, sql, options = {}) {
  const { mode = 'table', headers = mode === 'table' } = options;
  const args = [databasePath];

  if (headers) {
    args.push('-cmd', '.headers on');
  }

  args.push('-cmd', `.mode ${mode}`);

  if (mode === 'table') {
    args.push('-cmd', '.nullvalue NULL');
  }

  args.push(sql);

  return execFileSync('sqlite3', args, {
    cwd: projectRoot,
    encoding: 'utf8',
    maxBuffer: 200 * 1024 * 1024,
    stdio: ['inherit', 'pipe', 'pipe'],
  }).trimEnd();
}

function listSqliteObjects(databasePath, type) {
  const output = runSqlite(
    databasePath,
    `SELECT name FROM sqlite_master WHERE type='${type}' ORDER BY name;`,
    { mode: 'list', headers: false },
  );

  if (!output) {
    return [];
  }

  return output
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function printSection(databasePath, title, sql) {
  console.log(`\n== ${title} ==`);
  const output = runSqlite(databasePath, sql);
  console.log(output || '(empty)');
}

function inspectDatabase(databasePath) {
  const tables = listSqliteObjects(databasePath, 'table');

  printSection(databasePath, 'List all tables', "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;");

  for (const table of tables) {
    if (!table.startsWith('_') && table !== 'sqlite_sequence') {
      printSection(databasePath, `Schema of ${table}`, `PRAGMA table_info(${table});`);
      printSection(databasePath, `Foreign keys of ${table}`, `PRAGMA foreign_key_list(${table});`);
    }
  }

  if (tables.includes('_migrations')) {
    printSection(databasePath, 'Applied migrations', 'SELECT * FROM _migrations ORDER BY applied_at;');
  }

  if (tables.includes('users')) {
    printSection(databasePath, 'All records in users', 'SELECT id, username, role, is_active, last_login_at, created_at FROM users;');
  }

  if (tables.includes('images')) {
    printSection(databasePath, 'All records in images', 'SELECT id, filename, mime_type, width, height, file_size, license, photographer, created_at FROM images;');
  }

  if (tables.includes('refresh_tokens')) {
    printSection(databasePath, 'All records in refresh_tokens', 'SELECT id, user_id, expires_at, revoked, created_at FROM refresh_tokens;');
  }

  if (tables.includes('settings')) {
    printSection(databasePath, 'All records in settings', 'SELECT * FROM settings;');
  }

  if (tables.includes('settings_audit')) {
    printSection(databasePath, 'All records in settings_audit', 'SELECT * FROM settings_audit;');
  }

  if (tables.includes('cron_runs')) {
    printSection(databasePath, 'All records in cron_runs', 'SELECT * FROM cron_runs;');
  }
}

try {
  const databasePath = resolveDatabasePath();

  console.log(`Target database name: ${DATABASE_NAME}`);
  console.log(`Resolved SQLite path: ${databasePath}`);

  inspectDatabase(databasePath);
} catch (error) {
  console.error('Failed to inspect local SQLite database.');
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
