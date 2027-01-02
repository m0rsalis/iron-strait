// Multiplayer: one server for all games. It keeps the rooms, collects everybody's commands into turns and plays every match along by itself, so
// that it knows how it stands, can tell a computer that has fallen out of step, and can bring back a player who lost the connection.
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { TURN, SUM, build, apply, seat, drawn } from '../src/sim/match.js'; import { check } from '../src/sim/cmd.js'; import { MAPS, generateMap, seatsOf } from '../src/sim/map.js'; import { COLORS, FACTIONS, NATIONS, LEVELS, DT } from '../src/sim/data.js';
import { accept } from './ws.mjs'; import { Watch } from './watch.mjs'; import { simver } from './simver.mjs'; import { FORWARDED, clean, visitor, session } from './visitor.mjs';
export { clean, visitor };
const ROOMS = 12, CONNS = 64, EACH = { rooms: 3, conns: 12 }, LOG = 6e6, CREDITS = [5000, 10000, 20000, 50000], int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
// A pass phrase is often passed on by voice: capitals and extra spaces do not count. Nothing else is dropped, so that no phrase can turn out to be empty
const phrase = (s) => (typeof s === 'string' ? s.normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 40).trim() : ''), hash = (s) => createHash('sha256').update(phrase(s).toLowerCase()).digest(), TRIES = 5;
export class Play {
  // o: { drop, gone, turn, hello: times in ms; log: how many characters of a match are kept for those who come back; book: the line to the accounts (see book.mjs), without it there are none; guess: ms until one more pass phrase may be tried; least: ms a match must have lasted to go into the record; lan: { on, urls, set(on) }; id: the name of this server, when several versions run side by side }
  constructor(o = {}) { this.o = { drop: 30000, gone: 180000, load: 90000, hello: 10000, guess: 20000, log: LOG, least: 60000, turn: DT * TURN * 1000, ...o }; this.v = simver(); this.conns = new Set(); this.rooms = new Map(); this.nextRoom = 1; this.starts = []; }
  // req has already passed the check of its Host and Origin. Behind a proxy on this computer everybody seems to call from here, so
  // a forwarded request is never taken for the person at this computer
  upgrade(req, sock, head) { const by = visitor(req), no = this.conns.size >= CONNS ? '503 Busy' : by && [...this.conns].filter((u) => u.by === by).length >= EACH.conns ? '429 Too Many Requests' : ''; if (no) { sock.end(`HTTP/1.1 ${no}\r\nConnection: close\r\n\r\n`); return; } const c = accept(req, sock, head); if (c) this.join(c, /^(::ffff:)?127\.|^::1$/.test(req.socket.remoteAddress || '') && !FORWARDED.some((h) => h in req.headers), by, session(req)); }
  join(c, local = false, by = null, pass = null) {
    const u = { c, local, by, pass, acc: null, hold: null, name: 'Player', room: null, seat: -1, hi: false, tok: 160, at: Date.now(), n: 0 }; this.conns.add(u); u.send = (o) => c.send(o); const mute = setTimeout(() => { if (!u.hi) c.close(1008, 'no hello'); }, this.o.hello); mute.unref?.(); c.onclose = () => { clearTimeout(mute); this.conns.delete(u); this.left(u, false); };
    c.onmessage = (s) => { const now = Date.now(); u.tok = Math.min(160, u.tok + (now - u.at) * .05); u.at = now; if (--u.tok < 0) return c.close(1008, 'too many messages'); this.take(u, s); }; return u;
  }
  // one message. While the accounts are being asked about this player, the next ones wait their turn
  take(u, s) {
    const { c } = u; if (u.hold) { if (u.hold.length >= 20) c.close(1008, 'too many messages'); else u.hold.push(s); return; } let m; try { m = JSON.parse(s); } catch { return c.close(1007); } if (!m || typeof m !== 'object' || typeof m.k !== 'string') return c.close(1008); if (!u.hi && m.k !== 'hello') return c.close(1008); const f = Object.hasOwn(ON, m.k) && ON[m.k]; if (f) try { f.call(this, u, m); } catch (e) { console.error('message', m.k, e); c.close(1011); } /* whatever one player sends, the others play on */
  }
  // Who this is. A player who is signed in plays under the name of the account; everybody else is marked as a guest and cannot use such a name
  who(u, wish, then) {
    u.wish = wish; const { book } = this.o; if (!book) { u.name = wish; return then(); } u.hold = [];
    book.hello(u.pass, wish).then((a) => { if (!u.c.open) return; if (!a) u.name = wish; else if (a.user) { u.acc = a.user.id; u.pub = a.user.pub; u.name = a.user.name; } else { u.acc = u.pub = null; u.name = (a.taken ? 'Player' : wish) + ' (guest)'; } u.known = !!a; then(); if (a?.taken) this.err(u, `The name ${wish} belongs to a player with an account. Sign in if it is yours, or choose another one.`); if (a?.down && u.pass) this.err(u, 'The accounts cannot be reached at the moment. You are playing as a guest.'); })
      .catch((e) => { console.error('who', e); u.c.close(1011); }).finally(() => { const l = u.hold || []; u.hold = null; for (const s of l) if (u.c.open) this.take(u, s); });
  }
  lan(u) { const l = this.o.lan; return { on: !!l?.on, urls: l?.on ? l.urls : [], can: !!l && u.local }; }
  list() { return [...this.rooms.values()].map((r) => ({ id: r.id, name: r.name, by: r.seats[r.host]?.pub || undefined, title: r.title, lock: !!r.pass, map: r.map, hold: r.hold, sky: r.sky, run: !!r.w, n: r.seats.filter((s) => s.kind === 'human').length, free: r.seats.some((s) => s.kind === 'open') })); }
  lobby() { const l = { k: 'rooms', l: this.list() }; for (const u of this.conns) if (u.hi && !u.room) u.send(l); }
  err(u, s) { u.send({ k: 'err', s }); }
  // May this player into the room? Everybody has a few tries, then one more every now and then; a new connection does not bring new ones
  pass(r, u, s) {
    if (!r.pass || u.pub && r.asked?.get(u.pub) > Date.now()) return true; /* somebody in there has asked this player in */ if (typeof s !== 'string') { this.err(u, 'This game needs a pass phrase. Reload the page to be asked for it.'); return false; }
    const now = Date.now(), t = r.tries.get(u.by) || { n: TRIES, at: now }; t.n = Math.min(TRIES, t.n + (now - t.at) / this.o.guess); t.at = now; if (t.n < 1) { this.err(u, 'Too many wrong pass phrases. Wait a little, then try again.'); return false; }
    if (timingSafeEqual(hash(s), hash(r.pass))) return true; t.n--; r.tries.set(u.by, t); this.err(u, 'That is not the pass phrase of this game.'); return false;
  }
  view(r) { return { id: r.id, name: r.name, title: r.title, pass: r.pass, map: r.map, credits: r.credits, hold: r.hold, sky: r.sky, host: r.host, run: !!r.w, seats: r.seats.map(({ kind, name, pub, faction, nat, rnd, color, team, level, start, ready, on }) => ({ kind, name, ...(pub && { id: pub }), /* the number others may see */ faction, nat, rnd: !!rnd, color, team, level, start, ready, on })) }; }
  tell(r, o) { const s = JSON.stringify(o); for (const x of r.seats) if (x.u) x.u.c.send(s); }
  sync(r) { const h = r.seats[r.host]; if (h?.kind === 'human') r.name = h.name; const v = this.view(r); for (const x of r.seats) if (x.u) x.u.send({ k: 'room', r: v, me: r.seats.indexOf(x) }); this.lobby(); }
  color(r, not, want) { const used = r.seats.filter((s) => s !== not && (s.kind === 'human' || s.kind === 'ai')).map((s) => s.color); if (int(want, 0, COLORS.length - 1) && !used.includes(want)) return want; return COLORS.findIndex((_, i) => !used.includes(i)); }
  sit(r, i, u) { const s = r.seats[i]; Object.assign(s, { kind: 'human', name: u.name, acc: u.acc, pub: u.pub ?? null, u, on: true, ready: false, level: 1, token: randomBytes(18).toString('base64url') }); s.color = this.color(r, s, s.color); u.room = r; u.seat = i; u.send({ k: 'seat', token: s.token }); }
  // a player goes: for good (own wish) or because the connection broke
  left(u, wish) {
    const r = u.room, s = r?.seats[u.seat]; u.room = null; if (!r || s?.u !== u) return; s.u = null; s.on = false;
    if (!r.w) { this.free(s); } else { const pid = s.pid, p = r.w.players[pid]; clearTimeout(s.drop); if (wish) { this.out(r, pid, true); s.token = null; this.takeover(r, s, 'left'); } else { this.tell(r, { k: 'who', pid, s: 'lost' }); s.drop = setTimeout(() => { if (r.w && !s.on) { this.out(r, pid); this.takeover(r, s, 'gone'); } }, this.o.drop); if (!p.alive) clearTimeout(s.drop); } this.gather(r); }
    if (r.host === r.seats.indexOf(s) && !r.w) r.host = Math.max(0, r.seats.findIndex((x) => x.kind === 'human')); this.empty(r); if (this.rooms.has(r.id)) this.sync(r); else this.lobby();
  }
  // where a side begins: null leaves it to chance. The host may give a place that is taken to somebody else, the two then change places
  place(r, s, k, host) { const o = k === null ? null : r.seats.find((x) => x !== s && x.start === k && (x.kind === 'human' || x.kind === 'ai')); if (o) { if (!host) return; o.start = s.start; } s.start = k; }
  free(s) { Object.assign(s, { kind: 'open', name: '', start: null, acc: null, pub: null, u: null, on: false, ready: false, token: null }); clearTimeout(s.drop); }
  takeover(r, s, why) { if (r.w.alone || s.ai || !r.w.players[s.pid].alive) return; s.ai = true; r.cmds.push([s.pid, ['ai', 1]]); this.tell(r, { k: 'who', pid: s.pid, s: why }); }
  // a room nobody is in is given up; one whose players have all lost the connection is kept for a while
  empty(r) { clearTimeout(r.gone); if (r.seats.some((s) => s.u)) return; if (r.w && r.seats.some((s) => s.token)) { r.gone = setTimeout(() => { this.record(r); this.close(r); }, this.o.gone); return; } if (r.w) this.record(r); this.close(r); }
  // A player gives up, or has been away for so long that the computer plays on (that one may still come back). If only people were left on the other
  // side and all of them had gone before, leaving is no defeat but a victory; a lost connection is one only if they had really given up
  out(r, pid, good) { const p = r.w.players[pid], x = r.who?.[pid]; if (!x || !p.alive || x.out === 'good') return; const foes = r.w.players.filter((q) => q.alive && q.team !== p.team); x.won = foes.length > 0 && foes.every((q) => r.who[q.id].kind === 'human' && r.who[q.id].out && (good || r.who[q.id].out === 'good') && !r.who[q.id].won); x.out = good ? 'good' : 'away'; }
  // How the match went, for the accounts in it. team: the winner; without one everybody has left before the end
  record(r, team) {
    const { book } = this.o, l = r.who, ms = r.n * TURN * DT * 1000; if (!book || !l || l.length < 2 /* somebody alone, trying things out */ || ms < this.o.least) return; r.who = null; const people = l.map((x) => x.kind === 'human'), play = r.eye.sum(r.w);
    book.note({ id: r.key, map: r.cfg.map, at: r.at, secs: Math.round(ms / 1000), players: l.map((x, i) => ({ user: x.acc, name: x.name, kind: x.kind, faction: x.faction, nat: x.nat, level: x.level, play: x.acc ? play[i] : null, team: x.team, vs: l.some((y, k) => people[k] && y.team !== x.team), result: x.out && (x.kind === 'human') ? (x.won ? 'won' : x.out === 'away' && team === undefined ? 'none' : 'lost') : team === undefined ? (r.w.players[i].alive ? 'none' : 'lost') : team < 0 ? 'none' : team === x.team ? 'won' : 'lost' })) });
  }
  close(r, why) { clearTimeout(r.timer); clearTimeout(r.gone); clearTimeout(r.wait); for (const s of r.seats) { clearTimeout(s.drop); if (s.u) { const u = s.u; s.u = null; u.room = null; u.send({ k: 'out', s: why }); if (this.old) u.c.close(1001); } } r.w = null; this.rooms.delete(r.id); this.lobby(); this.rest(); }
  stop(why) { for (const r of [...this.rooms.values()]) this.close(r, why); for (const u of [...this.conns]) u.c.close(1001); }
  // A newer version has taken over. Nothing new begins here; running matches go on until they are over, but no longer than `ms`. Then comes done()
  retire(ms, done) {
    if (this.old) return; this.old = done; this.end = setTimeout(() => this.stop('The game has been updated, and this match had to end.'), ms);
    for (const r of [...this.rooms.values()]) if (!r.w) this.close(r, NEWER); for (const u of [...this.conns]) if (!u.room) u.c.close(1001); this.rest();
  }
  rest() { if (!this.old || this.rooms.size) return; const f = this.old; this.old = () => {}; clearTimeout(this.end); for (const u of [...this.conns]) u.c.close(1001); f(); }
  start(r) {
    const act = r.seats.filter((s) => s.kind === 'human' || s.kind === 'ai'), teams = act.map((s) => s.team), st = this.starts[r.map] ||= generateMap(MAPS[r.map]).starts, at = seat(st, teams, Math.random, act.map((s) => s.start)); act.forEach((s, i) => { s.pid = i; s.ai = s.kind === 'ai'; s.loaded = false; });
    let bot = 0; const army = act.map((s) => { const { faction, nat } = drawn(s, () => randomInt(1 << 20) / (1 << 20)); return { faction, nat }; }); r.cfg = { arrive: true, map: r.map, credits: r.credits, hold: r.hold, sky: r.sky, seed: randomInt(1, 1e9), players: act.map((s, i) => ({ ...army[i], color: s.color, team: s.team, level: s.kind === 'ai' ? s.level : null, name: s.kind === 'ai' ? `${LEVELS[s.level].name} ${++bot}` : s.name, start: at[i] })) };
    r.who = act.map((s, i) => ({ acc: s.acc || null, name: r.cfg.players[i].name, kind: s.kind, ...army[i], level: s.kind === 'ai' ? s.level : null, team: s.team, out: null })); r.key = randomBytes(12).toString('base64url'); r.at = Date.now(); r.w = build(r.cfg); r.eye = this.o.book ? new Watch(r.w) : null; r.n = 0; r.log = []; r.size = 0; r.from = 0; r.cmds = []; r.paused = null; r.live = false; for (const s of act) if (s.u) { s.u.send({ k: 'go', cfg: r.cfg, pid: s.pid }); s.u.n = 0; } r.wait = setTimeout(() => this.begin(r), this.o.load); this.sync(r);
  }
  // everybody who is here has loaded: off it goes. Asked again whenever somebody has loaded or left
  gather(r) { if (r.live || !r.w || !r.seats.some((x) => x.u)) return; const l = r.seats.filter((x) => x.u && !x.loaded).map((x) => x.name); if (l.length) this.tell(r, { k: 'wait', l }); else this.begin(r); }
  begin(r) { if (r.live || !r.w) return; clearTimeout(r.wait); r.live = true; this.tell(r, { k: 'begin' }); r.due = performance.now(); this.next(r); }
  next(r) {
    if (!r.w || r.paused !== null) return; const here = r.seats.filter((s) => s.u && s.loaded); // the slowest computer sets the pace, within reason
    const lag = Math.max(0, ...here.map((s) => r.n - s.u.n).filter((l) => l < 300)); if (r.seats.some((s) => s.u)) { try { this.turn(r); } catch (e) { console.error('match', r.id, e); this.close(r); return; } } if (!r.w) return;
    r.due = Math.max(r.due + this.o.turn * (lag > 60 ? 3 : lag > 15 ? 1.4 : 1), performance.now() - 400); r.timer = setTimeout(() => this.next(r), Math.max(0, r.due - performance.now()));
  }
  // the commands of a match, for those who come back. Of a match that is too long only the end is kept: a short break can still be made up for,
  // but nobody can begin it from the start any more
  keep(r, e) { const n = JSON.stringify(e).length + 1; r.log.push([...e, n]); r.size += n; let i = 0; while (r.size > this.o.log && i < r.log.length) { r.size -= r.log[i][2]; r.from = r.log[i++][0] + 1; } if (i) r.log.splice(0, i); }
  turn(r) {
    const w = r.w, c = r.cmds, m = { k: 't', n: r.n }; r.cmds = []; if (c.length) { m.c = c; this.keep(r, [r.n, c]); } if (r.n % SUM === 0) m.s = w.sum(); this.tell(r, m); if (r.eye) for (const [pid, x] of c) if (x[0] !== 'ai') r.eye.order(w, pid); apply(w, c); for (let i = 0; i < TURN; i++) w.step(); r.eye?.look(w); w.events.length = 0; r.n++;
    if (w.over) { const team = w.over.team; clearTimeout(r.timer); this.record(r, team); r.w = null; r.log = []; for (const s of r.seats) { clearTimeout(s.drop); s.ready = false; if (s.kind === 'human' && !s.u) this.free(s); s.ai = false; } if (!r.seats[r.host]?.u) r.host = Math.max(0, r.seats.findIndex((s) => s.kind === 'human')); this.tell(r, { k: 'over', team }); if (this.old) return this.close(r, NEWER); this.empty(r); if (this.rooms.has(r.id)) this.sync(r); }
  }
}
const NEWER = 'The game has been updated, so this room is closed. New games run on the new version.';
const seatAt = (i) => ({ kind: i < 2 ? 'open' : 'closed', name: '', faction: i % 2, nat: 0, color: i, team: i, level: 1, start: null, ready: false, on: false, u: null, token: null });
const free = (r) => r.seats.findIndex((s) => s.kind === 'open');
// what a player may say, and what comes of it. `this` is the Play
const ON = {
  hello(u, m) { if (u.hi) return; if (m.v !== this.v) { u.send({ k: 'old', v: this.v }); return u.c.close(1000); } this.who(u, clean(m.name, 16, 'Player'), () => { u.hi = true; u.send({ k: 'hi', at: this.o.id, names: true, lan: this.lan(u), l: this.list(), ...(u.known && { acc: { name: u.acc ? u.name : null } }) }); }); },
  name(u, m) { const n = clean(m.name, 16, 'Player'); if (u.acc || n === u.wish) return; this.who(u, n, () => { const r = u.room; if (r && !r.w) { r.seats[u.seat].name = u.name; this.sync(r); } }); },
  host(u, m) {
    if (u.room) return; if (this.old) return u.c.close(1001); if (this.rooms.size >= ROOMS) return this.err(u, 'The server is full.'); if (u.by && [...this.rooms.values()].filter((x) => x.by === u.by).length >= EACH.rooms) return this.err(u, `There are already ${EACH.rooms} games from your network. Join one of them or wait until one ends.`); const r = { id: this.nextRoom++, by: u.by, name: u.name, title: clean(m.title, 30), pass: phrase(m.pass), tries: new Map(), map: int(m.map, 0, MAPS.length - 1) ? m.map : 0, credits: CREDITS.includes(m.credits) ? m.credits : 10000, hold: m.hold === true, sky: m.sky === true, host: 0, w: null, seats: [] }; for (let i = 0; i < seatsOf(MAPS[r.map]); i++) r.seats.push(seatAt(i));
    if (m.rnd === true) r.seats[0].rnd = true; if (int(m.faction, 0, FACTIONS.length - 1)) { r.seats[0].faction = m.faction; r.seats[1].faction = m.faction ? 0 : 1; } if (int(m.nat, 0, NATIONS[r.seats[0].faction].length - 1)) r.seats[0].nat = m.nat; if (int(m.color, 0, COLORS.length - 1)) { const o = r.seats.find((s) => s.color === m.color); if (o) o.color = 0; r.seats[0].color = m.color; } this.rooms.set(r.id, r); this.sit(r, 0, u); this.sync(r);
  },
  join(u, m) { const r = this.rooms.get(m.id); if (u.room) return; if (!r) return this.err(u, 'That game is gone.'); if (r.w) return this.err(u, 'That game has already started.'); const i = free(r); if (i < 0) return this.err(u, 'That game is full.'); if (u.acc && r.seats.some((s) => s.acc === u.acc)) return this.err(u, 'You are already in this game, in another window.'); if (!this.pass(r, u, m.pass)) return; this.sit(r, i, u); this.sync(r); },
  // A friend is asked in. The account service knows whether they are friends and tells the friend; here the door is opened, for this one player and for a while
  invite(u, m) {
    const r = u.room, { book } = this.o; if (!r || r.w || !book?.invite || typeof m.id !== 'string' || !/^[0-9a-f]{18}$/.test(m.id)) return; if (!u.acc) return this.err(u, 'Sign in to ask your friends in.'); u.tok -= 8; if (free(r) < 0) return this.err(u, 'There is no open seat. Open one first.');
    book.invite({ from: u.acc, to: m.id, room: r.id, title: r.title || u.name + '’s game', map: r.map }).then((ok) => { if (ok && u.room === r) { (r.asked ||= new Map()).set(m.id, Date.now() + 600000); u.send({ k: 'asked', id: m.id }); } else if (!ok) this.err(u, ok === null ? 'The accounts cannot be reached at the moment.' : 'Only friends can be asked in.'); }).catch((e) => console.error('invite', e));
  },
  leave(u) { if (!u.room) return; this.left(u, true); u.send({ k: 'rooms', l: this.list() }); },
  // a changed seat: everybody their own side, colour, team and readiness; the host also the computers, free seats and all teams
  set(u, m) {
    const r = u.room; if (!r || r.w || !int(m.i, 0, r.seats.length - 1) || !m.f || typeof m.f !== 'object') return; const s = r.seats[m.i], me = u.seat === m.i, host = u.seat === r.host, f = m.f; if (!me && !host) return;
    if (host && !me && ['open', 'closed', 'ai'].includes(f.kind) && f.kind !== s.kind) { if (s.u) { const x = s.u; this.free(s); x.room = null; x.send({ k: 'out', s: 'The host has closed your seat.' }); x.send({ k: 'rooms', l: this.list() }); } this.free(s); s.kind = f.kind; if (f.kind === 'ai') s.color = this.color(r, s, s.color); }
    const mine = me || host && s.kind !== 'human'; if (mine && typeof f.rnd === 'boolean') s.rnd = f.rnd; if (mine && int(f.faction, 0, FACTIONS.length - 1)) s.faction = f.faction; if (mine && int(f.nat, 0, NATIONS[s.faction].length - 1)) s.nat = f.nat; if (mine && int(f.color, 0, COLORS.length - 1)) s.color = this.color(r, s, f.color); if (host && s.kind === 'ai' && int(f.level, 0, LEVELS.length - 1)) s.level = f.level; if (int(f.team, 0, r.seats.length - 1)) s.team = f.team; if (f.start === null || int(f.start, 0, r.seats.length - 1)) this.place(r, s, f.start, host); if (me && typeof f.ready === 'boolean') s.ready = f.ready; /* nobody else takes it back, whatever they change: their own screen tells them what is different */ this.sync(r);
  },
  opt(u, m) {
    const r = u.room; if (!r || r.w || u.seat !== r.host) return; if (int(m.map, 0, MAPS.length - 1)) { // another map may have room for more or for fewer
      const n = seatsOf(MAPS[m.map]); if (r.seats.slice(n).some((s) => s.kind === 'human')) return this.err(u, `${MAPS[m.map].name} is a map for ${n}. Somebody sits in seat ${n + 1} or above and would have to leave first.`);
      r.map = m.map; r.seats.length = Math.min(r.seats.length, n); while (r.seats.length < n) r.seats.push(seatAt(r.seats.length)); for (const s of r.seats) { if (s.start >= n) s.start = null; if (s.team >= n) s.team = [...Array(n).keys()].find((t) => !r.seats.some((x) => x.team === t && (x.kind === 'human' || x.kind === 'ai'))) ?? n - 1; }
    }
    if (CREDITS.includes(m.credits)) r.credits = m.credits; if (typeof m.hold === 'boolean') r.hold = m.hold; if (typeof m.sky === 'boolean') r.sky = m.sky; this.sync(r);
  },
  start(u) { const r = u.room; if (!r || r.w || u.seat !== r.host) return; const a = r.seats.filter((s) => s.kind === 'human' || s.kind === 'ai'); if (a.length > 1 && new Set(a.map((s) => s.team)).size < 2) return this.err(u, 'Everybody is on the same team.'); const late = a.filter((s) => s.u && s.u !== u && !s.ready).map((s) => s.name); if (late.length) return this.err(u, `Not ready yet: ${late.join(', ')}.`); this.start(r); },
  // how far a computer has loaded, in per cent: the others see it while they wait
  load(u, m) { const r = u.room, s = r?.seats[u.seat]; if (r?.w && !r.live && !s.loaded && int(m.v, 0, 99)) this.tell(r, { k: 'load', pid: s.pid, v: m.v }); },
  loaded(u) { const r = u.room, s = r?.seats[u.seat]; if (!r?.w) return; s.loaded = true; if (r.live) return; this.tell(r, { k: 'load', pid: s.pid, v: 100 }); this.gather(r); },
  c(u, m) { const r = u.room, s = r?.seats[u.seat]; if (!r?.w || !r.live || s.ai) return; let c = check(m.c, r.w); /* first of all: what is not a command may be anything, nested thousands of levels deep too */ if (!c || r.cmds.length >= 400) return; if (c[0] === 'quit') this.out(r, s.pid, true);
    if (c[0] === 'order') { c[1] = c[1].filter((i) => { const e = r.w.ents.get(i); return e?.kind === 'u' && e.p === s.pid; }); if (!c[1].length) return; } /* the match would ignore the rest, but it would be kept and sent to everybody */
    c = JSON.parse(JSON.stringify(c)); /* exactly what the others will read, down to the sign of a zero */ r.cmds.push([s.pid, c]); },
  // something went wrong in the page of a player. It goes into the log of the server, a few times for each connection, and on one line
  oops(u, m) { if (typeof m.s !== 'string' || (u.oops = (u.oops || 0) + 1) > 12) return; console.error('in a page:', m.s.slice(0, 900).replace(/[^\x20-\x7e]+/g, ' | ')); },
  at(u, m) { if (u.room?.w && int(m.n, 0, u.room.n)) u.n = m.n; },
  pause(u, m) { const r = u.room; if (!r?.w || !r.live || typeof m.on !== 'boolean' || m.on === (r.paused !== null)) return; clearTimeout(r.timer); r.paused = m.on ? u.name : null; this.tell(r, { k: 'pause', on: m.on, by: u.name }); if (!m.on) { r.due = performance.now(); this.next(r); } },
  chat(u, m) { const s = clean(m.s, 160), r = u.room; if (!s || !r) return; u.tok -= 8; this.tell(r, { k: 'chat', by: u.name, color: r.seats[u.seat].color, s }); },
  // back after a lost connection. n: the first turn the player does not have yet; 0 for the whole match
  back(u, m) {
    u.tok -= 20; /* the whole match may be a long answer */ if (typeof m.token !== 'string' || m.token.length < 20) return; let r = null, s = null; if (u.room) { r = u.room; s = r.seats[u.seat]; if (s.token !== m.token) return; } else for (const x of this.rooms.values()) for (const y of x.seats) if (y.token && y.token === m.token) { r = x; s = y; } if (!r) return u.send({ k: 'lost' });
    const from = r.w && int(m.n, 0, r.n) ? m.n : 0; if (r.w && from < r.from) { if (u.room) this.left(u, true); return u.send({ k: 'lost' }); }
    if (s.u && s.u !== u) { const o = s.u; o.room = null; o.c.close(1000, 'opened elsewhere'); } if (!r.w) { s.u = u; s.on = true; u.room = r; u.seat = r.seats.indexOf(s); return this.sync(r); }
    clearTimeout(s.drop); clearTimeout(r.gone); s.u = u; s.on = true; u.room = r; u.seat = r.seats.indexOf(s); s.loaded = m.n > 0; u.n = from; u.send({ k: 'log', cfg: r.cfg, pid: s.pid, from, to: r.n, l: r.log.filter(([n]) => n >= from).map(([n, c]) => [n, c]), live: r.live, paused: r.paused }); if (r.who?.[s.pid]?.out === 'away') r.who[s.pid].out = null; if (s.ai) { s.ai = false; r.cmds.push([s.pid, ['ai', null]]); } this.tell(r, { k: 'who', pid: s.pid, s: 'back' }); this.sync(r);
  },
  lan(u, m) { const l = this.o.lan; if (!l || !u.local || typeof m.on !== 'boolean') return; Promise.resolve(l.set(m.on)).then(() => { for (const x of this.conns) if (x.hi) x.send({ k: 'lan', lan: this.lan(x) }); }, (e) => this.err(u, 'Could not open the game to the network: ' + e.message)); },
};
