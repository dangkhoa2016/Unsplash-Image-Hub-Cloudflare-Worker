/**
 * Bootstrap / rotate an admin user from the CLI.
 *
 * Usage:
 *   pnpm admin:create
 *   pnpm admin:create -- --username=demo --password='Sup3rSafe!' --role=admin
 *
 * Interactive prompts are used when args are missing. Password typing is
 * masked via `process.stdin.on('keypress')` only when TTY; otherwise we
 * just read once from stdin (for CI).
 */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { hashPassword } from '../src/lib/argon2';
import { randomBytes } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const argv = process.argv.slice(2);
const opt = (name: string) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit?.split('=')[1];
};

const ask = (q: string): Promise<string> =>
  new Promise((res) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(q, (a) => {
      rl.close();
      res(a);
    });
  });

/** Echo-asterisk password prompt (TTY only). Falls back to plain stdin. */
const askSecret = (q: string): Promise<string> => {
  if (!process.stdin.isTTY) return ask(q);
  return new Promise((resolve) => {
    const stdout = process.stdout;
    const stdin = process.stdin;
    stdout.write(q);
    let buf = '';
    const onData = (chunk: Buffer) => {
      const s = chunk.toString('utf8');
      if (s === '\n' || s === '\r' || s === '\u0004') {
        stdin.removeListener('data', onData);
        stdin.pause();
        stdout.write('\n');
        resolve(buf);
      } else if (s === '\u0003') {
        process.exit(1);
      } else if (s === '\u007f' || s === '\b') {
        buf = buf.slice(0, -1);
        stdout.write('\b \b');
      } else {
        buf += s;
        stdout.write('*');
      }
    };
    stdin.resume();
    stdin.setEncoding('utf8');
    stdin.on('data', onData);
  });
};

// Ensure the local D1 database has all migrations applied first.
try {
  execSync('pnpm db:migrate', { cwd: ROOT, stdio: 'ignore', timeout: 30_000 });
} catch {
  // migration runner printed its own errors; let the wrangler calls below
  // surface the real problem if tables are still missing.
}

let username: string;
if (opt('username')) {
  username = opt('username')!;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) {
    console.error('username must be a valid email address');
    process.exit(1);
  }
} else {
  while (true) {
    username = await ask('username (required, must be a valid email): ');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) {
      console.error('username must be a valid email address');
      if (!(await askChoice())) process.exit(0);
      continue;
    }
    break;
  }
}

let password: string;
if (opt('password')) {
  password = opt('password')!;
} else {
  while (true) {
    password = await askSecret('password (required, min 8 characters): ');
    if (password.length < 8) {
      console.error('password must be >=8 chars');
      if (!(await askChoice())) process.exit(0);
      continue;
    }
    break;
  }
}

const role = (opt('role') ?? 'admin') as 'admin' | 'user';

const passwordHash = await hashPassword(password);
const now = Date.now();
const sql = `
  INSERT INTO users (username, password_hash, role, is_active, created_at, updated_at)
  VALUES ('${username}', '${passwordHash}', '${role}', 1, ${now}, ${now});
`;

const tmp = resolve(__dirname, '.tmp-admin.sql');
writeFileSync(tmp, sql);

try {
  // De-dup by username — if already exists, rotate the password.
  const safe = username.replace(/'/g, "''");
  const check = `SELECT id FROM users WHERE username = '${safe}' LIMIT 1`;
  const tmpCheck = resolve(__dirname, '.tmp-admin-check.sql');
  writeFileSync(tmpCheck, check);
  let exists = false;
  try {
    const out = execSync(
      `pnpm exec wrangler d1 execute app_db --local --file="${tmpCheck}" --json`,
      { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] }
    ).toString();
    exists = /"id":\s*\d/.test(out);
  } catch (e) {
    console.warn('could not check existence; assuming INSERT path', (e as Error).message);
  }
  try {
    execSync(`rm -f "${tmpCheck}"`);
  } catch {
    /* ignore */
  }

  const finalSql = exists
    ? `UPDATE users SET password_hash='${passwordHash}', role='${role}', updated_at=${Date.now()}
        WHERE username='${username}';`
    : sql;
  writeFileSync(tmp, finalSql);

  execSync(`pnpm exec wrangler d1 execute app_db --local --file="${tmp}"`, {
    cwd: ROOT,
    stdio: 'inherit',
  });
  console.log(`✓ ${exists ? 'updated' : 'created'} user "${username}" (role=${role})`);
} catch (e) {
  console.error('failed:', (e as Error).message);
  process.exit(1);
} finally {
  try {
    execSync(`rm -f "${tmp}"`);
  } catch {
    /* ignore */
  }
  // surface a one-time recovery token, useful only when automating with secrets.
  if (process.env.EMIT_RESET_TOKEN === '1') {
    console.log('recovery-token:', randomBytes(16).toString('hex'));
  }
}
