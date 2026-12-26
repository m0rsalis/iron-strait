// A copy of the database that is whole even while the service runs, one for each day; the last fourteen stay.
//   node accounts/backup.mjs /var/lib/iron-strait/accounts.sqlite /var/lib/iron-strait/backup
import fs from 'node:fs'; import path from 'node:path'; import { open } from './db.mjs';
const [file, dir] = process.argv.slice(2); if (!fs.existsSync(file)) { console.log('There are no accounts yet.'); process.exit(0); }
process.umask(0o077); fs.mkdirSync(dir, { recursive: true }); const to = path.join(dir, `accounts-${new Date().toISOString().slice(0, 10)}.sqlite`), part = to + '.part'; fs.rmSync(part, { force: true });
const d = await open(file); await d.exec(`VACUUM INTO '${part.replaceAll("'", "''")}'`); await d.close();
// a copy that cannot be read is worse than none: it would push out a good one
const c = await open(part), ok = (await c.get('PRAGMA integrity_check')).integrity_check, n = (await c.get('SELECT count(*) AS n FROM users')).n; await c.exec('PRAGMA journal_mode = DELETE'); await c.close(); if (ok !== 'ok') { console.error('The copy is damaged: ' + ok); process.exit(1); }
fs.renameSync(part, to); for (const f of fs.readdirSync(dir).filter((x) => /^accounts-\d{4}-\d\d-\d\d\.sqlite$/.test(x)).sort().reverse().slice(14)) fs.rmSync(path.join(dir, f)); console.log(`${path.basename(to)}: ${n} accounts`);
