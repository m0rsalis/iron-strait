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
  CREATE INDEX solo_state ON solo (state);`, `
  ALTER TABLE users ADD COLUMN pub TEXT;
  ALTER TABLE users ADD COLUMN face INTEGER NOT NULL DEFAULT 0;
  CREATE UNIQUE INDEX users_pub ON users (pub);
  CREATE TABLE pictures (user INTEGER PRIMARY KEY REFERENCES users ON DELETE CASCADE, id TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, checked INTEGER NOT NULL DEFAULT 0, png BLOB NOT NULL);
  CREATE TABLE reports (id INTEGER PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, by INTEGER REFERENCES users ON DELETE SET NULL, at INTEGER NOT NULL, name TEXT NOT NULL, picture TEXT);
  CREATE INDEX reports_user ON reports (user);`, `
  ALTER TABLE users ADD COLUMN hide INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE friends (a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, state INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (a, b));
  CREATE INDEX friends_b ON friends (b);`, `
  ALTER TABLE users ADD COLUMN owner INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE saves (user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, slot INTEGER NOT NULL, at INTEGER NOT NULL, map INTEGER NOT NULL, secs INTEGER NOT NULL, sim TEXT NOT NULL, armies TEXT NOT NULL, solo TEXT, data BLOB NOT NULL, PRIMARY KEY (user, slot));
  CREATE TABLE tally (day INTEGER NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, what));`, `
  ALTER TABLE matches ADD COLUMN rough INTEGER NOT NULL DEFAULT 0;`];
export const SLOTS = 5;
const KEPT = 'id NOT IN (SELECT solo FROM saves WHERE solo IS NOT NULL)'; // a match that has been saved may be finished much later
// friends.a has asked b. A "no" is not told to a, who goes on seeing the request as open; it stays on record, so that asking again leads nowhere, even after a has taken the request back
const ASKED = 0, FRIENDS = 1, REFUSED = 2, DROPPED = 3, PALS = 100, OPENLY = 30 /* requests one player can have waiting */;
// users.pub: the number of a player that others may see. users.face: whether others see the picture (SHOWN), not until the owner of the game has looked (WAITS), or never again (NONE)
const SHOWN = 0, WAITS = 1, NONE = 2, MANY = 3 /* accounts that report a player, and the picture waits */
const DAY = 86400000, LASTS = 90 * DAY, PLACES = 10, OPEN = 12 * 3600000, SOLO = 60 /* single-player matches a day */, QUEUE = 300, FAST = 3.1 /* the game runs at three times the speed at most */, hash = (t) => createHash('sha256').update(t).digest('hex');
// Two names that look alike are the same name: case, accents, spaces and signs do not count, and letters of other alphabets that look like ours are ours
const LIKE = Object.fromEntries([...'авекмнорстухіјѕԁԛԝαβεικνορτυχ'].map((c, i) => [c, [...'abekmhopctyxijsdqwabeiknoptux'][i]]).concat([['0', 'o'], ['1', 'l'], ['i', 'l'], ['ı', 'l'], ['5', 's'], ['ß', 'ss'], ['ø', 'o'], ['ł', 'l'], ['đ', 'd']]));
export const key = (s) => [...s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '')].map((c) => LIKE[c] ?? c).map((c) => LIKE[c] ?? c).join('');
// names that would pass for the game itself
const OURS = /^(admln|admlnlstrator|moderator|mod|server|system|host|dlscord|lronstralt(1985|l98s)?|computer.*|player\d*|guest.*|.*guest|deletedplayer|(easy|normal|medlum|hard|brutal)[\dolsa-z]?)$/, SCRIPTS = ['Latin', 'Cyrillic', 'Greek', 'Han', 'Hiragana', 'Katakana', 'Hangul', 'Arabic', 'Hebrew', 'Thai', 'Devanagari'].map((s) => new RegExp(`\\p{Script=${s}}`, 'u'));
// a name for an account, or what is wrong with it
export function proper(s) { const n = clean(s, 16), k = key(n); if (k.length < 2) return { bad: 'A name needs at least two letters or digits.' }; const kinds = SCRIPTS.filter((r) => r.test(n)).length; if (kinds > 1 && !/^[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\P{L}]+$/u.test(n)) return { bad: 'Use letters of one alphabet only.' }; if (OURS.test(k)) return { bad: 'This name is not available.' }; return { name: n, key: k }; }
export class Store {
  static async open(file, now = Date.now) { const s = new Store(); s.now = now; const d = s.d = await open(file); await d.tx(async () => { let v = (await d.get('PRAGMA user_version')).user_version; for (; v < STEPS.length; v++) await d.exec(`${STEPS[v]}; PRAGMA user_version = ${v + 1}`); /* also for accounts an older version has made in between */ await d.exec('UPDATE users SET pub = lower(hex(randomblob(9))) WHERE pub IS NULL'); }); return s; }
  close() { return this.d.close(); }
  // Somebody has signed in at Discord. The first time that makes an account; its name is the one from there, or one close to it that is still free
  enter(discord, wish) {
    const { d } = this, t = this.now(), token = randomBytes(32).toString('base64url'); return d.tx(async () => {
      let u = await d.get('SELECT id FROM users WHERE discord = ?', discord), fresh = false; if (!u) { let p = proper(wish); if (p.bad) p = proper('Commander'); const base = p.name.slice(0, 11).trim(); for (let i = 0; await d.get('SELECT 1 FROM users WHERE key = ?', p.key) || p.bad; i++) { if (i > 60) throw new Error('no free name'); p = proper(`${i > 40 ? 'Commander' : base} ${randomInt(2, i < 10 ? 100 : 10000)}`); } u = { id: (await d.run('INSERT INTO users (discord, name, key, since, pub) VALUES (?, ?, ?, ?, ?)', discord, p.name, p.key, t, randomBytes(9).toString('hex'))).id }; fresh = true; }
      await d.run('DELETE FROM sessions WHERE used < ?', t - LASTS); await d.run('INSERT INTO sessions (hash, user, used) VALUES (?, ?, ?)', hash(token), u.id, t); await d.run('DELETE FROM sessions WHERE user = ? AND hash NOT IN (SELECT hash FROM sessions WHERE user = ? ORDER BY used DESC, rowid DESC LIMIT ?)', u.id, u.id, PLACES); return { token, fresh };
    });
  }
  // whose session this is; one that nobody has used for 90 days has run out. For use inside a tx
  async whose(token) { if (!token) return null; const { d } = this, t = this.now(), h = hash(token), r = await d.get('SELECT u.id, u.name, u.since, u.named, u.xp, u.pub, u.face, u.hide, u.owner, s.used FROM sessions s JOIN users u ON u.id = s.user WHERE s.hash = ? AND s.used >= ?', h, t - LASTS); if (r && t - r.used > DAY) await d.run('UPDATE sessions SET used = ? WHERE hash = ?', t, h); return r || null; }
  // the player with rank and experience, the last match, and whether one is still being looked at
  who(token) { return this.d.tx(async () => { const { d } = this, u = await this.whose(token); if (!u) return null; const l = await d.get('SELECT m.id, m.solo, p.result, p.xp FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? ORDER BY m.at DESC, m.rowid DESC LIMIT 1', u.id), s = await d.get("SELECT id, state FROM solo WHERE user = ? AND state <> 'open' ORDER BY sent DESC LIMIT 1", u.id); const f = await d.get('SELECT id FROM pictures WHERE user = ?', u.id); return { ...u, pic: f?.id ?? null, rank: rank(u.xp), last: l ? { ...l } : null, solo: s ? { ...s } : null }; }); }
  // for the match server: who comes in, and whether the name a guest has typed belongs to somebody
  hello(token, name) { return this.d.tx(async () => { const u = await this.whose(token); if (u) return { user: { id: u.id, name: u.name, pub: u.pub }, taken: false }; const k = key(clean(name, 16)); return { user: null, taken: !!k && !!await this.d.get('SELECT 1 FROM users WHERE key = ?', k) }; }); }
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
    const { d } = this; const ids = new Set(); for (const p of m.players) if (p.user && await d.get('SELECT 1 FROM users WHERE id = ?', p.user)) ids.add(p.user); if (!ids.size) return false; if (!(await d.run('INSERT OR IGNORE INTO matches (id, map, at, secs, solo, rough) VALUES (?, ?, ?, ?, ?, ?)', m.id, m.map, m.at, m.secs, m.solo ? 1 : 0, m.rough ? 1 : 0)).n) return false;
      for (const [i, p] of m.players.entries()) { const has = ids.has(p.user), xp = has && !m.rough ? allowed(gain(m, i), (await d.get('SELECT coalesce(sum(p.xp), 0) AS n FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? AND m.at + m.secs * 1000 > ?', p.user, m.at + m.secs * 1000 - DAY)).n) : 0;
        await d.run('INSERT INTO players (match, pos, user, name, kind, faction, nat, team, result, vs, xp, play) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', m.id, i, has ? p.user : null, has ? '' : p.user ? 'Deleted player' : p.name, p.kind, p.faction, p.nat ?? null, p.team, p.result, p.vs ? 1 : 0, xp, has && p.play ? JSON.stringify(p.play) : null); if (xp) await d.run('UPDATE users SET xp = xp + ? WHERE id = ?', xp, p.user); }
    return true;
  }
  // A single-player match begins: the server hands out the number everything in it follows from. So nobody can send in a match that was played before
  begin(token) {
    const { d } = this, t = this.now(), id = randomBytes(12).toString('base64url'), seed = randomInt(1, 1e9); return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; await d.run(`DELETE FROM solo WHERE at < ? AND state NOT IN ('sent', 'taken') AND ${KEPT}`, t - 2 * DAY); if ((await d.get("SELECT count(*) AS n FROM solo WHERE user = ? AND at > ? AND state <> 'open'", u.id, t - DAY)).n >= SOLO) return { bad: 'That was enough for today.' };
      await d.run(`DELETE FROM solo WHERE user = ? AND state = 'open' AND ${KEPT} AND id NOT IN (SELECT id FROM solo WHERE user = ? AND state = 'open' ORDER BY at DESC, rowid DESC LIMIT 4)`, u.id, u.id); await d.run('INSERT INTO solo (id, user, seed, at) VALUES (?, ?, ?, ?)', id, u.id, seed, t); return { id, seed }; });
  }
  // may this player send this match in now? Asked before anything of it is read
  due(token, id) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; if (!await d.get(`SELECT 1 FROM solo WHERE id = ? AND user = ? AND state = 'open' AND (at > ? OR NOT ${KEPT})`, id, u.id, this.now() - OPEN)) return { bad: 'This match is not known, or has been sent before.' }; if ((await d.get("SELECT count(*) AS n FROM solo WHERE state IN ('sent', 'taken')")).n >= QUEUE) return { busy: true }; return {}; }); }
  // A single-player match is over, or the page is being closed: where it was, how long, and who was in it, as the browser says. It counts as a match and as time played, without
  // experience, and neither as won nor as lost. Once the referee has played it again, what it saw takes this place; where it cannot, this stays
  rough(token, id, m) {
    const { d } = this, t = this.now(); return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; const s = await d.get('SELECT at FROM solo WHERE id = ? AND user = ?', id, u.id); if (!s) return { bad: 'This match is not known.' }; await this.smooth(id);
      await this.put({ id, map: m.map, at: s.at, secs: Math.min(m.secs, Math.floor((t - s.at) / 1000 * FAST)) /* nobody can have played for longer than there was time */, solo: true, rough: true, players: m.players.map((p, i) => ({ ...p, user: i ? null : u.id, kind: i ? 'ai' : 'human', result: 'none', vs: false })) }); return {}; });
  }
  // for use inside a tx
  smooth(id) { return this.d.run('DELETE FROM matches WHERE id = ? AND rough = 1', id); }
  // a match that has been played, packed as the browser sent it; only the referee looks into it
  sent(token, id, sim, data) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); return !!u && !!(await d.run("UPDATE solo SET state = 'sent', sent = ?, sim = ?, data = ? WHERE id = ? AND user = ? AND state = 'open'", this.now(), sim, data, id, u.id)).n; }); }
  // The next match for the referee. There is one referee and it takes one match at a time, so a match that is out when it asks got lost, in a restart for example. It is handed out again, but not for ever
  job() {
    const { d } = this, t = this.now(); return d.tx(async () => { await d.run("UPDATE solo SET state = 'failed', data = NULL WHERE state = 'taken' AND tries >= 3"); const s = await d.get("SELECT * FROM solo WHERE state IN ('sent', 'taken') ORDER BY sent LIMIT 1"); if (!s) return null;
      await d.run("UPDATE solo SET state = 'taken', taken = ?, tries = tries + 1 WHERE id = ?", t, s.id); return { id: s.id, sim: s.sim, seed: s.seed, most: Math.ceil((s.sent - s.at) / 1000 * FAST) + 5, data: Buffer.from(s.data).toString('base64') }; });
  }
  // what came out: { no: why it does not count } or the match
  verdict(id, v) { const { d } = this; return d.tx(async () => { const s = await d.get("SELECT user, at FROM solo WHERE id = ? AND state = 'taken'", id); if (!s) return false; await d.run('UPDATE solo SET state = ?, data = NULL WHERE id = ?', v.no || 'done', id); if (!v.no || ['shape', 'short', 'time'].includes(v.no) /* it cannot have been like that */) await this.smooth(id); return v.no ? true : this.put({ ...v, id, at: s.at, solo: true, players: v.players.map((p, i) => ({ ...p, user: i ? null : s.user })) }); }); }
  // the player's own record, and the last fifty matches
  matches(token) {
    const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return null; const l = await d.all('SELECT m.id, m.map, m.at, m.secs, m.solo, m.rough, p.result, p.xp FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? ORDER BY m.at DESC LIMIT 50', u.id);
      for (const m of l) { m.players = (await d.all('SELECT coalesce(u.name, p.name) AS name, u.pub AS id, p.user = ? AS me, p.kind, p.faction, p.team, p.result FROM players p LEFT JOIN users u ON u.id = p.user WHERE p.match = ? ORDER BY p.pos', u.id, m.id)).map((p) => ({ ...p, me: !!p.me })); delete m.id; }
      return { ...await this.about(u), list: l.map((m) => ({ ...m, solo: !!m.solo, rough: !!m.rough })) }; });
  }
  // What anybody may see of a player: name, picture, rank and how they play, but not whom they have played with
  player(pub) { const { d } = this; return d.tx(async () => { const u = await d.get('SELECT id, name, since, xp FROM users WHERE pub = ?', pub); if (!u) return null; const [b] = await this.some([pub]); return { ...b, ...await this.about(u) }; }); }
  players(pubs) { return this.d.tx(() => this.some(pubs)); }
  // the short form, for lists; for use inside a tx
  async some(pubs) { const l = []; for (const p of pubs) { const u = await this.d.get('SELECT u.pub AS id, u.name, u.xp, f.id AS pic FROM users u LEFT JOIN pictures f ON f.user = u.id AND u.face = ? WHERE u.pub = ?', SHOWN, p); if (u) l.push({ id: u.id, name: u.name, pic: u.pic, rank: rank(u.xp) }); } return l; }
  // A picture for the file with this number. One that others may not see is still there for its player
  picture(id, token) { const { d } = this; return d.tx(async () => { const f = await d.get('SELECT f.png, f.user, u.face FROM pictures f JOIN users u ON u.id = f.user WHERE f.id = ?', id); return f && (f.face === SHOWN || (await this.whose(token))?.id === f.user) ? Buffer.from(f.png) : null; }); }
  // may this player change the picture? Asked before anything of a new one is read
  mayShow(token) { return this.d.tx(async () => { const u = await this.whose(token); return !u ? { out: true } : u.face === NONE ? { bad: 'You cannot use a picture any more.' } : { id: u.id }; }); }
  // png: null takes the picture away. Every picture has a number of its own, so nobody sees an old one for a new one
  show(token, png) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; await d.run('DELETE FROM pictures WHERE user = ?', u.id); if (!png) return { pic: null, waits: false }; if (u.face === NONE) return { bad: 'You cannot use a picture any more.' }; const id = randomBytes(12).toString('hex'); await d.run('INSERT INTO pictures (user, id, at, png) VALUES (?, ?, ?, ?)', u.id, id, this.now(), png); return { pic: id, waits: u.face === WAITS }; }); }
  // Somebody does not like the name or the picture of a player. Guests may say so too, but only accounts can make a picture wait
  report(token, pub) {
    const { d } = this; return d.tx(async () => { const by = await this.whose(token), u = await d.get('SELECT u.id, u.name, u.face, f.id AS pic, f.checked FROM users u LEFT JOIN pictures f ON f.user = u.id WHERE u.pub = ?', pub); if (!u) return { gone: true }; if (by?.id === u.id) return { bad: 'This is you.' };
      if (by && await d.get('SELECT 1 FROM reports WHERE user = ? AND by = ? AND name = ? AND picture IS ?', u.id, by.id, u.name, u.pic)) return {}; if ((await d.get('SELECT count(*) AS n FROM reports WHERE user = ? AND (by IS NULL) = ?', u.id, by ? 0 : 1)).n >= 50) return {}; await d.run('INSERT INTO reports (user, by, at, name, picture) VALUES (?, ?, ?, ?, ?)', u.id, by?.id ?? null, this.now(), u.name, u.pic);
      if (u.pic && u.face === SHOWN && !u.checked && (await d.get('SELECT count(DISTINCT by) AS n FROM reports WHERE user = ? AND picture = ?', u.id, u.pic)).n >= MANY) await d.run('UPDATE users SET face = ? WHERE id = ?', WAITS, u.id); return {}; });
  }
  // Matches against the computer that somebody has put away: a few for each player, and nobody but the player ever gets them. What is in one only the game knows
  saves(token) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); return u && { l: (await d.all('SELECT slot, at, map, secs, sim, armies FROM saves WHERE user = ? ORDER BY slot', u.id)).map((s) => ({ ...s })) }; }); }
  save(token, s) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; await d.run('INSERT OR REPLACE INTO saves (user, slot, at, map, secs, sim, armies, solo, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', u.id, s.slot, this.now(), s.map, s.secs, s.sim, s.armies, s.solo, s.data); return {}; }); }
  saved(token, slot) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; const s = await d.get('SELECT data FROM saves WHERE user = ? AND slot = ?', u.id, slot); return { data: s ? Buffer.from(s.data) : null }; }); }
  unsave(token, slot) { const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; await d.run('DELETE FROM saves WHERE user = ? AND slot = ?', u.id, slot); return {}; }); }
  // The best players, and where the one who asks stands. Who has not earned anything yet is not in it
  leaders(token) {
    const { d } = this; return d.tx(async () => { const u = await this.whose(token), row = async (q) => { const r = { won: 0, lost: 0 }; for (const x of await d.all("SELECT result, count(*) AS n FROM players WHERE user = ? AND result IN ('won', 'lost') GROUP BY result", q.id)) r[x.result] = x.n; return { ...(await this.some([q.pub]))[0], xp: q.xp, ...r }; };
      const l = []; for (const q of await d.all('SELECT id, pub, xp FROM users WHERE xp > 0 ORDER BY xp DESC, id LIMIT 50')) l.push(await row(q)); return { l, me: u?.xp ? { place: (await d.get('SELECT count(*) AS n FROM users WHERE xp > ? OR xp = ? AND id < ?', u.xp, u.xp, u.id)).n + 1, ...await row(u) } : null }; });
  }
  // Sums for the owner of the game. Matches of guests are only counted, day by day: nothing says whose they were
  count(what, n = 1) { return this.d.tx(() => this.d.run('INSERT INTO tally (day, what, n) VALUES (?, ?, ?) ON CONFLICT (day, what) DO UPDATE SET n = n + excluded.n', Math.floor(this.now() / DAY), what, n)); }
  mine(name) { const { d } = this; return d.tx(async () => { const u = await d.get('SELECT id, name, owner FROM users WHERE key = ?', key(name)); if (!u) return null; await d.run('UPDATE users SET owner = ? WHERE id = ?', u.owner ? 0 : 1, u.id); return { name: u.name, on: !u.owner }; }); }
  numbers(token) {
    const { d } = this, t = this.now(); return d.tx(async () => {
      if (token !== true) { const u = await this.whose(token); if (!u) return { out: true }; if (!u.owner) return { bad: true }; } const one = async (q, ...a) => Object.values(await d.get(q, ...a))[0] ?? 0, span = async (from) => ({ players: await one('SELECT count(DISTINCT p.user) FROM players p JOIN matches m ON m.id = p.match WHERE p.user IS NOT NULL AND m.at >= ?', from), fresh: await one('SELECT count(*) FROM users WHERE since >= ?', from), people: await one('SELECT count(*) FROM matches WHERE solo = 0 AND at >= ?', from), solo: await one('SELECT count(*) FROM matches WHERE solo = 1 AND at >= ?', from), secs: await one('SELECT sum(secs) FROM matches WHERE at >= ?', from), guests: await one("SELECT sum(n) FROM tally WHERE what = 'guests' AND day >= ?", Math.floor(from / DAY)), alone: await one("SELECT sum(n) FROM tally WHERE what = 'solo' AND day >= ?", Math.floor(from / DAY)), guestSecs: await one("SELECT sum(n) FROM tally WHERE what = 'secs' AND day >= ?", Math.floor(from / DAY)) });
      const today = Math.floor(t / DAY), days = Array.from({ length: 30 }, (_, i) => ({ day: (today - 29 + i) * DAY, n: 0, guests: 0 })), put = (k, l) => { for (const r of l) { const x = days[r.day - today + 29]; if (x) x[k] += r.n; } }; put('n', await d.all(`SELECT at / ${DAY} AS day, count(*) AS n FROM matches WHERE at >= ? GROUP BY 1`, (today - 29) * DAY)); put('guests', await d.all("SELECT day, n FROM tally WHERE what IN ('guests', 'solo') AND day > ?", today - 30));
      return { accounts: await one('SELECT count(*) FROM users'), all: await span(0), month: await span(t - 30 * DAY), week: await span(t - 7 * DAY), day: await span(t - DAY), days, maps: (await d.all('SELECT map, count(*) AS n, sum(secs) AS secs FROM matches GROUP BY map ORDER BY n DESC')).map((r) => ({ ...r })), armies: (await d.all("SELECT faction, nat, count(*) AS n, sum(result = 'won') AS won, sum(result = 'lost') AS lost FROM players WHERE kind = 'human' GROUP BY faction, nat ORDER BY n DESC")).map((r) => ({ ...r })) }; });
  }
  // may these two play together by invitation? from: the number of an account, to: the public number of another
  pair(from, to) { const { d } = this; return d.tx(async () => { const a = await d.get('SELECT id, pub, name FROM users WHERE id = ?', from), b = await d.get('SELECT id FROM users WHERE pub = ?', to); if (!a || !b || !await d.get('SELECT 1 FROM friends WHERE state = ? AND (a = ? AND b = ? OR a = ? AND b = ?)', FRIENDS, a.id, b.id, b.id, a.id)) return null; return { to: b.id, by: { id: a.pub, name: a.name } }; }); }
  // Friends, and requests in both directions. Every one with the number of the account, which is not for the browser
  pals(token) { return this.d.tx(async () => { const u = await this.whose(token); return u && this.circle(u); }); }
  // for use inside a tx
  async circle(u) {
    const get = async (sql, ...a) => (await this.d.all(`SELECT u.id AS user, u.pub AS id, u.name, u.xp, u.hide, f.id AS pic FROM friends r JOIN users u ON u.id = ${sql} LEFT JOIN pictures f ON f.user = u.id AND u.face = ${SHOWN} ORDER BY u.name`, ...a)).map(({ user, id, name, xp, hide, pic }) => ({ user, hide: !!hide, id, name, pic, rank: rank(xp) }));
    return { user: u.id, hide: !!u.hide, friends: await get(`CASE WHEN r.a = ? THEN r.b ELSE r.a END AND r.state = ${FRIENDS} AND ? IN (r.a, r.b)`, u.id, u.id), asks: await get(`r.a AND r.b = ? AND r.state = ${ASKED}`, u.id), sent: await get(`r.b AND r.a = ? AND r.state IN (${ASKED}, ${REFUSED})`, u.id) };
  }
  // asks somebody to be a friend, or agrees if they have asked before. who: { id: the public number } or { name }
  befriend(token, who) {
    const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; const v = who.id ? await d.get('SELECT id FROM users WHERE pub = ?', who.id) : await d.get('SELECT id FROM users WHERE key = ?', key(who.name)); if (!v) return { bad: who.id ? 'This player does not exist any more.' : 'There is no player with this name. Guests cannot be friends.' }; if (v.id === u.id) return { bad: 'This is you.' };
      const mine = await d.get('SELECT state FROM friends WHERE a = ? AND b = ?', u.id, v.id), theirs = await d.get('SELECT state FROM friends WHERE a = ? AND b = ?', v.id, u.id), many = async (id) => (await d.get('SELECT count(*) AS n FROM friends WHERE state = ? AND ? IN (a, b)', FRIENDS, id)).n >= PALS; if (mine?.state === FRIENDS || theirs?.state === FRIENDS) return this.circle(u);
      if (theirs) { if (theirs.state === DROPPED) await d.run('DELETE FROM friends WHERE a = ? AND b = ?', v.id, u.id); else { if (await many(u.id) || await many(v.id)) return { bad: `Nobody can have more than ${PALS} friends.` }; await d.run('DELETE FROM friends WHERE a = ? AND b = ?', u.id, v.id); await d.run('UPDATE friends SET state = ?, at = ? WHERE a = ? AND b = ?', FRIENDS, this.now(), v.id, u.id); return this.circle(u); } }
      if (mine) { if (mine.state === DROPPED) await d.run('UPDATE friends SET state = ? WHERE a = ? AND b = ?', REFUSED, u.id, v.id); return this.circle(u); } if ((await d.get('SELECT count(*) AS n FROM friends WHERE a = ? AND state IN (?, ?)', u.id, ASKED, REFUSED)).n >= OPENLY) return { bad: 'Too many of your requests are still open.' }; if ((await d.get('SELECT count(*) AS n FROM friends WHERE b = ? AND state = ?', v.id, ASKED)).n >= PALS) return { bad: 'This player has too many requests at the moment.' }; await d.run('INSERT INTO friends (a, b, at) VALUES (?, ?, ?)', u.id, v.id, this.now()); return this.circle(u); });
  }
  // ends a friendship, refuses a request or takes one back
  unfriend(token, pub) {
    const { d } = this; return d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; const v = await d.get('SELECT id FROM users WHERE pub = ?', pub); if (v) { await d.run('DELETE FROM friends WHERE state = ? AND (a = ? AND b = ? OR a = ? AND b = ?)', FRIENDS, u.id, v.id, v.id, u.id); await d.run('UPDATE friends SET state = ? WHERE a = ? AND b = ? AND state = ?', REFUSED, v.id, u.id, ASKED); await d.run('DELETE FROM friends WHERE a = ? AND b = ? AND state = ?', u.id, v.id, ASKED); await d.run('UPDATE friends SET state = ? WHERE a = ? AND b = ? AND state = ?', DROPPED, u.id, v.id, REFUSED); } return this.circle(u); });
  }
  hide(token, on) { return this.d.tx(async () => { const u = await this.whose(token); if (!u) return { out: true }; await this.d.run('UPDATE users SET hide = ? WHERE id = ?', on ? 1 : 0, u.id); return this.circle({ ...u, hide: on ? 1 : 0 }); }); }
  // For the owner of the game, see owner.mjs. A name stands for the player who has it, or one that looks like it
  reports() { return this.d.tx(async () => (await this.d.all('SELECT u.name, u.face, f.id AS pic, f.checked, count(r.id) AS n, count(DISTINCT r.by) AS accounts, max(r.at) AS at, group_concat(DISTINCT r.name) AS names FROM users u LEFT JOIN reports r ON r.user = u.id LEFT JOIN pictures f ON f.user = u.id GROUP BY u.id HAVING count(r.id) > 0 OR u.face <> 0 ORDER BY accounts DESC, n DESC')).map((r) => ({ ...r }))); }
  owner(what, name) {
    const { d } = this; return d.tx(async () => { const u = await d.get('SELECT id, name FROM users WHERE key = ?', key(name)); if (!u) return null; if (what === 'picture') { const f = await d.get('SELECT png FROM pictures WHERE user = ?', u.id); return { name: u.name, png: f ? Buffer.from(f.png) : null }; }
      if (what === 'fine') { await d.run('UPDATE pictures SET checked = 1 WHERE user = ?', u.id); await d.run('UPDATE users SET face = ? WHERE id = ?', SHOWN, u.id); } else if (what === 'remove' || what === 'block') { await d.run('DELETE FROM pictures WHERE user = ?', u.id); await d.run('UPDATE users SET face = ? WHERE id = ?', what === 'block' ? NONE : SHOWN, u.id); }
      else if (what === 'rename') { let p; do p = proper('Commander ' + randomInt(100, 100000)); while (await d.get('SELECT 1 FROM users WHERE key = ?', p.key)); await d.run('UPDATE users SET name = ?, key = ?, named = ? WHERE id = ?', p.name, p.key, this.now(), u.id); u.now = p.name; } else throw new Error('what?'); await d.run('DELETE FROM reports WHERE user = ?', u.id); return { name: u.name, now: u.now ?? u.name }; });
  }
  // the record against people and against computers only, and how somebody plays; for use inside a tx
  async about(u) {
    const { d } = this, sum = { people: [0, 0], computer: [0, 0] }; for (const r of await d.all("SELECT vs, result, count(*) AS n FROM players WHERE user = ? AND result IN ('won', 'lost') GROUP BY vs, result", u.id)) sum[r.vs ? 'people' : 'computer'][r.result === 'won' ? 0 : 1] = r.n;
      const last = (await d.all('SELECT p.play FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? AND p.play IS NOT NULL ORDER BY m.at DESC LIMIT 20', u.id)).map((x) => JSON.parse(x.play)), all = await d.get('SELECT count(*) AS n, coalesce(sum(m.secs), 0) AS secs FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ?', u.id), most = async (q) => ({ ...(await d.get(`SELECT ${q}, count(*) AS n FROM players p JOIN matches m ON m.id = p.match WHERE p.user = ? GROUP BY ${q} ORDER BY n DESC, max(m.at) DESC LIMIT 1`, u.id)) });
      return { rank: rank(u.xp), xp: u.xp, since: u.since, n: all.n, secs: all.secs, map: (await most('m.map')).map ?? null, side: all.n ? await most('p.faction, p.nat') : null, style: style(last), sum };
  }
}
