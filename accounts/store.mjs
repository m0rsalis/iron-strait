// What is known about players: who they are at Discord (a number), the name they play under, where they are signed in, their matches and experience.
// The file outlives the versions of the game. A change to its tables only ever adds: after going back, an older version works with the newer file.
import { createHash, randomBytes, randomInt } from 'node:crypto'; import { clean } from '../server/visitor.mjs'; import { open } from './db.mjs'; import { gain, allowed, rank, style } from './ranks.mjs';
const STEPS = [`
  CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, discord TEXT NOT NULL UNIQUE, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE, since INTEGER NOT NULL, named INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, used INTEGER NOT NULL);
  CREATE INDEX sessions_user ON sessions (user);
  CREATE TABLE matches (id TEXT PRIMARY KEY, map INTEGER NOT NULL, at INTEGER NOT NULL, secs INTEGER NOT NULL);
  CREATE TABLE players (match TEXT NOT NULL REFERENCES matches ON DELETE CASCADE, pos INTEGER NOT NULL, user INTEGER REFERENCES users ON DELETE SET NULL, name TEXT NOT NULL, kind TEXT NOT NULL, faction INTEGER NOT NULL, team INTEGER NOT NULL, result TEXT NOT NULL, vs INTEGER NOT NULL, PRIMARY KEY (match, pos));
  CREATE INDEX players_user ON players (user);`, `
  ALTER TABLE users ADD COLUMN xp INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE matches ADD COLUMN solo INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE players ADD COLUMN nat INTEGER;
  ALTER TABLE players ADD COLUMN xp INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE players ADD COLUMN play TEXT;
  CREATE TABLE solo (id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, seed INTEGER NOT NULL, at INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'open', sent INTEGER, sim TEXT, data BLOB, taken INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX solo_user ON solo (user);
  CREATE INDEX solo_state ON solo (state);`];
const DAY = 86400000, LASTS = 90 * DAY, PLACES = 10, OPEN = 12 * 3600000, SOLO = 60 /* single-player matches a day */, QUEUE = 300, FAST = 3.1 /* the game runs at three times the speed at most */, hash = (t) => createHash('sha256').update(t).digest('hex');
// Two names that look alike are the same name: case, accents, spaces and signs do not count, and letters of other alphabets that look like ours are ours
const LIKE = Object.fromEntries([...'авекмнорстухіјѕԁԛԝαβεικνορτυχ'].map((c, i) => [c, [...'abekmhopctyxijsdqwabeiknoptux'][i]]).concat([['0', 'o'], ['1', 'l'], ['i', 'l'], ['ı', 'l'], ['5', 's'], ['ß', 'ss'], ['ø', 'o'], ['ł', 'l'], ['đ', 'd']]));
export const key = (s) => [...s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '')].map((c) => LIKE[c] ?? c).map((c) => LIKE[c] ?? c).join('');
// names that would pass for the game itself
const OURS = /^(admln|admlnlstrator|moderator|mod|server|system|host|dlscord|lronstralt(1985|l98s)?|computer.*|player\d*|guest.*|.*guest|deletedplayer|(easy|normal|medlum|hard|brutal)[\dolsa-z]?)$/, SCRIPTS = ['Latin', 'Cyrillic', 'Greek', 'Han', 'Hiragana', 'Katakana', 'Hangul', 'Arabic', 'Hebrew', 'Thai', 'Devanagari'].map((s) => new RegExp(`\\p{Script=${s}}`, 'u'));
// a name for an account, or what is wrong with it
export function proper(s) { const n = clean(s, 16), k = key(n); if (k.length < 2) return { bad: 'A name needs at least two letters or digits.' }; const kinds = SCRIPTS.filter((r) => r.test(n)).length; if (kinds > 1 && !/^[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\P{L}]+$/u.test(n)) return { bad: 'Use letters of one alphabet only.' }; if (OURS.test(k)) return { bad: 'This name is not available.' }; return { name: n, key: k }; }
export class Store {
  static async open(file, now = Date.now) { const s = new Store(); s.now = now; const d = s.d = await open(file); await d.tx(async () => { let v = (await d.get('PRAGMA user_version')).user_version; for (; v < STEPS.length; v++) await d.exec(`${STEPS[v]}; PRAGMA user_version = ${v + 1}`); }); return s; }
  close() { return this.d.close(); }
  // Somebody has signed in at Discord. The first time that makes an account; its name is the one from there, or one close to it that is still free
  enter(discord, wish) {
    const { d } = this, t = this.now(), token = randomBytes(32).toString('base64url'); return d.tx(async () => {
      let u = await d.get('SELECT id FROM users WHERE discord = ?', discord), fresh = false; if (!u) { let p = proper(wish); if (p.bad) p = proper('Commander'); const base = p.name.slice(0, 11).trim(); for (let i = 0; await d.get('SELECT 1 FROM users WHERE key = ?', p.key) || p.bad; i++) { if (i > 60) throw new Error('no free name'); p = proper(`${i > 40 ? 'Commander' : base} ${randomInt(2, i < 10 ? 100 : 10000)}`); } u = { id: (await d.run('INSERT INTO users (discord, name, key, since) VALUES (?, ?, ?, ?)', discord, p.name, p.key, t)).id }; fresh = true; }
      await d.run('DELETE FROM sessions WHERE used < ?', t - LASTS); await d.run('INSERT INTO sessions (hash, user, used) VALUES (?, ?, ?)', hash(token), u.id, t); await d.run('DELETE FROM sessions WHERE user = ? AND hash NOT IN (SELECT hash FROM sessions WHERE user = ? ORDER BY used DESC, rowid DESC LIMIT ?)', u.id, u.id, PLACES); return { token, fresh };
    });
  }
  // whose session this is; one that nobody has used for 90 days has run out. For use inside a tx
  async whose(token) { if (!token) return null; const { d } = this, t = this.now(), h = hash(token), r = await d.get('SELECT u.id, u.name, u.since, u.named, u.xp, s.used FROM sessions s JOIN users u ON u.id = s.user WHERE s.hash = ? AND s.used >= ?', h, t - LASTS); if (r && t - r.used > DAY) await d.run('UPDATE sessions SET used = ? WHERE hash = ?', t, h); return r || null; }
  // the player with rank and experience, the last match, and whether one is still being looked at
  who(token) { return this.d.tx(async () => { const { d } = this, u = await this.whose(token); if (!u) return null; const l = await d.get('SELECT m.id, m.solo, p.result, p.xp FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? ORDER BY m.at DESC, m.rowid DESC LIMIT 1', u.id), s = await d.get("SELECT id, state FROM solo WHERE user = ? AND state <> 'open' ORDER BY sent DESC LIMIT 1", u.id); return { ...u, rank: rank(u.xp), last: l ? { ...l } : null, solo: s ? { ...s } : null }; }); }
  // for the match server: who comes in, and whether the name a guest has typed belongs to somebody
  hello(token, name) { return this.d.tx(async () => { const u = await this.whose(token); if (u) return { user: { id: u.id, name: u.name }, taken: false }; const k = key(clean(name, 16)); return { user: null, taken: !!k && !!await this.d.get('SELECT 1 FROM users WHERE key = ?', k) }; }); }
  leave(token) { return this.d.tx(async () => { if (token) await this.d.run('DELETE FROM sessions WHERE hash = ?', hash(token)); }); }
  // the first change is free at any time, after that one a day
  rename(token, name) {
    const { d } = this, t = this.now(), p = proper(name); return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; if (p.bad) return p; if (p.name === u.name) return { name: u.name }; if (t - u.named < DAY) return { bad: 'You can change your name once a day.' };
      if (await d.get('SELECT 1 FROM users WHERE key = ? AND id <> ?', p.key, u.id)) return { bad: 'This name, or one that looks like it, is taken.' }; await d.run('UPDATE users SET name = ?, key = ?, named = ? WHERE id = ?', p.name, p.key, t, u.id); return { name: p.name }; });
  }
  // the account and everything that names it. Other people keep their matches, with "Deleted player" in them
  remove(token) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return false; await d.run("UPDATE players SET name = 'Deleted player', user = NULL WHERE user = ?", u.id); await d.run('DELETE FROM users WHERE id = ?', u.id); await d.run('DELETE FROM matches WHERE id NOT IN (SELECT match FROM players WHERE user IS NOT NULL)'); return true; }); }
  // a match, as the match server saw it. The same one may be reported twice; accounts that are gone by now have become guests
  note(m) { return this.d.tx(() => this.put(m)); }
  // for use inside a tx
  async put(m) {
    const { d } = this; const ids = new Set(); for (const p of m.players) if (p.user && await d.get('SELECT 1 FROM users WHERE id = ?', p.user)) ids.add(p.user); if (!ids.size) return false; if (!(await d.run('INSERT OR IGNORE INTO matches (id, map, at, secs, solo) VALUES (?, ?, ?, ?, ?)', m.id, m.map, m.at, m.secs, m.solo ? 1 : 0)).n) return false;
      for (const [i, p] of m.players.entries()) { const has = ids.has(p.user), xp = has ? allowed(gain(m, i), (await d.get('SELECT coalesce(sum(p.xp), 0) AS n FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? AND m.at + m.secs * 1000 > ?', p.user, m.at + m.secs * 1000 - DAY)).n) : 0;
        await d.run('INSERT INTO players (match, pos, user, name, kind, faction, nat, team, result, vs, xp, play) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', m.id, i, has ? p.user : null, has ? '' : p.user ? 'Deleted player' : p.name, p.kind, p.faction, p.nat ?? null, p.team, p.result, p.vs ? 1 : 0, xp, has && p.play ? JSON.stringify(p.play) : null); if (xp) await d.run('UPDATE users SET xp = xp + ? WHERE id = ?', xp, p.user); }
    return true;
  }
  // A single-player match begins: the server hands out the number everything in it follows from. So nobody can send in a match that was played before
  begin(token) {
    const { d } = this, t = this.now(), id = randomBytes(12).toString('base64url'), seed = randomInt(1, 1e9); return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; await d.run("DELETE FROM solo WHERE at < ? AND state NOT IN ('sent', 'taken')", t - 2 * DAY); if ((await d.get("SELECT count(*) AS n FROM solo WHERE user = ? AND at > ? AND state <> 'open'", u.id, t - DAY)).n >= SOLO) return { bad: 'That was enough for today.' };
      await d.run("DELETE FROM solo WHERE user = ? AND state = 'open' AND id NOT IN (SELECT id FROM solo WHERE user = ? AND state = 'open' ORDER BY at DESC, rowid DESC LIMIT 4)", u.id, u.id); await d.run('INSERT INTO solo (id, user, seed, at) VALUES (?, ?, ?, ?)', id, u.id, seed, t); return { id, seed }; });
  }
  // may this player send this match in now? Asked before anything of it is read
  due(token, id) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; if (!await d.get("SELECT 1 FROM solo WHERE id = ? AND user = ? AND state = 'open' AND at > ?", id, u.id, this.now() - OPEN)) return { bad: 'This match is not known, or has been sent before.' }; if ((await d.get("SELECT count(*) AS n FROM solo WHERE state IN ('sent', 'taken')")).n >= QUEUE) return { busy: true }; return {}; }); }
  // a match that has been played, packed as the browser sent it; only the referee looks into it
  sent(token, id, sim, data) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); return !!u && !!(await d.run("UPDATE solo SET state = 'sent', sent = ?, sim = ?, data = ? WHERE id = ? AND user = ? AND state = 'open'", this.now(), sim, data, id, u.id)).n; }); }
  // The next match for the referee. There is one referee and it takes one match at a time, so a match that is out when it asks got lost, in a restart for example. It is handed out again, but not for ever
  job() {
    const { d } = this, t = this.now(); return d.tx(async () => { await d.run("UPDATE solo SET state = 'failed', data = NULL WHERE state = 'taken' AND tries >= 3"); const s = await d.get("SELECT * FROM solo WHERE state IN ('sent', 'taken') ORDER BY sent LIMIT 1"); if (!s) return null;
      await d.run("UPDATE solo SET state = 'taken', taken = ?, tries = tries + 1 WHERE id = ?", t, s.id); return { id: s.id, sim: s.sim, seed: s.seed, most: Math.ceil((s.sent - s.at) / 1000 * FAST) + 5, data: Buffer.from(s.data).toString('base64') }; });
  }
  // what came out: { no: why it does not count } or the match
  verdict(id, v) { const { d } = this; return d.tx(async () => { const s = await d.get("SELECT user, at FROM solo WHERE id = ? AND state = 'taken'", id); if (!s) return false; await d.run('UPDATE solo SET state = ?, data = NULL WHERE id = ?', v.no || 'done', id); return v.no ? true : this.put({ ...v, id, at: s.at, solo: true, players: v.players.map((p, i) => ({ ...p, user: i ? null : s.user })) }); }); }
  // the record against people and against computers only, and the last fifty matches
  matches(token) {
    const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return null; const sum = { people: [0, 0], computer: [0, 0] }; for (const r of await d.all("SELECT vs, result, count(*) AS n FROM players WHERE user = ? AND result IN ('won', 'lost') GROUP BY vs, result", u.id)) sum[r.vs ? 'people' : 'computer'][r.result === 'won' ? 0 : 1] = r.n;
      const l = await d.all('SELECT m.id, m.map, m.at, m.secs, m.solo, p.result, p.xp FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? ORDER BY m.at DESC LIMIT 50', u.id); for (const m of l) { m.players = (await d.all('SELECT coalesce(u.name, p.name) AS name, p.user = ? AS me, p.kind, p.faction, p.team, p.result FROM players p LEFT JOIN users u ON u.id = p.user WHERE p.match = ? ORDER BY p.pos', u.id, m.id)).map((p) => ({ ...p, me: !!p.me })); delete m.id; } 
      const last = (await d.all('SELECT p.play FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? AND p.play IS NOT NULL ORDER BY m.at DESC LIMIT 20', u.id)).map((x) => JSON.parse(x.play)), all = await d.get('SELECT count(*) AS n, coalesce(sum(m.secs), 0) AS secs FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ?', u.id), most = async (q) => ({ ...(await d.get(`SELECT ${q}, count(*) AS n FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? GROUP BY ${q} ORDER BY n DESC, max(m.at) DESC LIMIT 1`, u.id)) });
      return { rank: rank(u.xp), xp: u.xp, since: u.since, n: all.n, secs: all.secs, map: (await most('m.map')).map ?? null, side: all.n ? await most('p.faction, p.nat') : null, style: style(last), sum, list: l.map((m) => ({ ...m, solo: !!m.solo })) }; });
  }
}
