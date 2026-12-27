// A match with nobody else in it: a quiet place to try things out. It goes on until its only player gives up, and nobody ever counts it.
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { once } from 'node:events'; import { Play } from '../server/play.mjs'; import { build, apply } from '../src/sim/match.js';
const sleep = (t) => new Promise((r) => setTimeout(r, t)), until = async (f, what) => { const e = Date.now() + 8000; while (!f()) { if (Date.now() > e) throw new Error('waited in vain for ' + what); await sleep(4); } };
const one = { map: 0, seed: 3, credits: 10000, players: [{ faction: 0, nat: 0, color: 0, team: 0, level: null, name: 'Ada', start: 0 }] }, two = { ...one, players: [...one.players, { faction: 1, nat: 0, color: 1, team: 1, level: null, name: 'Ben', start: 1 }] };
const steps = (w, n) => { for (let i = 0; i < n; i++) w.step(); };
test('without an opponent a match goes on, even when everything has been sold, until the player gives up', () => {
  const w = build(one); steps(w, 100); assert.equal(w.over, null); for (const e of [...w.blds, ...w.units]) if (e.p === 0) w.kill(e, null); steps(w, 100); assert.equal(w.over, null); assert.equal(w.players[0].alive, true);
  apply(w, [[0, ['quit']]]); assert.equal(w.over?.team, -1); assert.equal(w.players[0].alive, false);
});
test('with an opponent nothing has changed: whoever has lost everything has lost', () => { const w = build(two); steps(w, 40); assert.equal(w.over, null); for (const e of [...w.blds, ...w.units]) if (e.p === 0) w.kill(e, null); steps(w, 40); assert.equal(w.over?.team, 1); });
test('a host may start alone; it is not recorded, no computer takes over, and giving up ends it', async () => {
  const notes = [], book = { hello: async () => ({ user: { id: 7, pub: 'ada', name: 'Ada' } }), note: (m) => notes.push(m) }, p = new Play({ turn: 4, drop: 60, least: 0, book }), s = http.createServer().on('upgrade', (q, k, h) => p.upgrade(q, k, h)); s.listen(0, '127.0.0.1'); await once(s, 'listening');
  const join = async () => { const w = new WebSocket(`ws://127.0.0.1:${s.address().port}/play`), u = { w, got: [], send: (m) => w.send(JSON.stringify(m)), has: (k) => u.got.find((m) => m.k === k) }; w.onmessage = (e) => u.got.push(JSON.parse(e.data)); await once(w, 'open'); u.send({ k: 'hello', v: p.v, name: 'Ada' }); await until(() => u.has('hi'), 'the greeting'); return u; };
  try {
    const a = await join(); a.send({ k: 'host', map: 0, credits: 10000 }); await until(() => a.has('seat'), 'the seat'); a.send({ k: 'start' }); await until(() => a.has('go'), 'the start'); assert.equal(a.has('go').cfg.players.length, 1); a.send({ k: 'loaded' }); const r = [...p.rooms.values()][0]; await until(() => r.n > 20, 'the match');
    a.w.close(); await sleep(200); assert.equal(r.seats[0].ai, false, 'a computer has taken over'); assert.ok(p.rooms.has(r.id), 'the room is gone');
    const b = await join(); b.send({ k: 'back', token: a.has('seat').token, n: 0 }); await until(() => b.has('log'), 'the way back'); const n = r.n; await until(() => r.n > n + 5, 'the match to go on');
    b.send({ k: 'c', c: ['quit'] }); await until(() => b.has('over'), 'the end'); assert.equal(b.has('over').team, -1); await until(() => b.got.some((m) => m.k === 'room' && !m.r.run), 'the room'); assert.deepEqual(notes, []);
  } finally { p.stop(); s.close(); s.closeAllConnections(); }
});
