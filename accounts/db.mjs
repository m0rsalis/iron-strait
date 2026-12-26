// One SQLite file. Newer versions of Node bring SQLite along; Debian 13 has Node 20, where the package node-sqlite3 does the same work.
import { createRequire } from 'node:module';
export async function open(file) {
  let d, run, get, all, exec, close; const own = await import('node:sqlite').catch(() => null);
  if (own) { d = new own.DatabaseSync(file); const kept = new Map(), st = (q) => kept.get(q) || kept.set(q, d.prepare(q)).get(q); run = async (q, ...a) => { const r = st(q).run(...a); return { n: Number(r.changes), id: Number(r.lastInsertRowid) }; }; get = async (q, ...a) => st(q).get(...a); all = async (q, ...a) => st(q).all(...a); exec = async (q) => d.exec(q); close = async () => d.close(); }
  else {
    const { Database } = createRequire(import.meta.url)('sqlite3'), ask = (how, ...a) => new Promise((ok, no) => d[how](...a, function (e, r) { if (e) no(e); else ok(how === 'run' ? { n: this.changes, id: this.lastID } : r); })); await new Promise((ok, no) => { d = new Database(file, (e) => (e ? no(e) : ok())); });
    run = (q, ...a) => ask('run', q, a); get = (q, ...a) => ask('get', q, a); all = (q, ...a) => ask('all', q, a); exec = (q) => ask('exec', q); close = () => ask('close');
  }
  await exec('PRAGMA busy_timeout = 4000; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON'); let last = Promise.resolve();
  // Everything goes through here, one after the other: what f does happens as a whole or not at all, and nothing of anybody else gets in between
  const tx = (f) => { const p = last.then(async () => { await exec('BEGIN IMMEDIATE'); try { const r = await f(); await exec('COMMIT'); return r; } catch (e) { await exec('ROLLBACK').catch(() => {}); throw e; } }); last = p.catch(() => {}); return p; };
  return { run, get, all, exec, tx, close: () => last.then(close) };
}
