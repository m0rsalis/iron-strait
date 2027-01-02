// Strongpoints (ground.js) and how the computer treats them (posts.js)
import path from 'node:path'; import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { pathToFileURL } from 'node:url'; import { spawn } from 'node:child_process'; import { gzipSync } from 'node:zlib';
import test from 'node:test'; import assert from 'node:assert/strict'; import { World } from '../src/sim/world.js'; import { AI } from '../src/sim/ai.js'; import { MAPS } from '../src/sim/map.js'; import { POINT, HOLD, pointsOf } from '../src/sim/ground.js'; import { build } from '../src/sim/match.js'; import { freeze, thaw } from '../src/sim/save.js';
const at = (id) => MAPS.findIndex((m) => m.id === id), cfg = (levels, o = {}, map = 'hohenfeld') => ({ map: at(map), seed: 5, credits: 0, hold: true, players: levels.map((l, i) => ({ faction: i % 2, nat: 0, level: l, color: i, team: i % 2, name: 'P' + i, start: i })), ...o });
const mk = (o, map) => { const w = build(cfg([null, null], o, map)); for (const u of w.units.slice()) if (u.d.w.length || u.d.harv) w.remove(u); return w; };
const run = (w, T, f) => { const t = w.time + T, l = []; while (w.time < t && !w.over) { w.step(); l.push(...w.events.splice(0)); if (f?.()) break; } return l; };
const squad = (w, p, o, type = 'rifle', dx = 3) => { const c = w.freeNear(o.x + dx, o.z + 4, type); return w.addSquad(type, p, c.x, c.z); };
const safe = (l) => l.forEach((u) => { u.hp = u.mhp = 1e6; });

test('every map gets its strongpoints: opposite each other, apart, away from the bases, with firm ground around', () => {
  for (const m of MAPS) {
    const w = new World({ map: m, seed: 3, credits: 0, hold: true, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' + i })) }), P = w.points, most = pointsOf(w.map.N, w.map.starts.length); if (w.map.id === 'skerries' || m.id === 'skerries') { assert.equal(P.length, 0, 'islands have none'); continue; }
    assert.ok(w.map.starts.length > 4 ? P.length >= 3 && P.length <= most : P.length === 3, `${m.id}: ${P.length} of ${most}`); for (const o of P) { assert.ok(P.some((q) => Math.hypot(q.x + o.x, q.z + o.z) < 9) || o.id === 0, m.id + ': one side has a shorter way'); for (const s of w.map.starts) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) > POINT.base, m.id + ': in a base'); for (const q of P) assert.ok(q === o || Math.hypot(q.x - o.x, q.z - o.z) > 80, m.id + ': too close together'); }
  }
});
test('where only an island lies in the middle, the third one is there, and a computer does not try to walk to it', () => {
  const w = build(cfg([3, 3], {}, 'nordsund')), I = w.points.filter((o) => o.isle); assert.equal(I.length, 1); assert.ok(Math.hypot(I[0].x, I[0].z) < 45); let went = 0; run(w, 420, () => { for (const p of w.players) for (const s of p.ai.party || []) if (s.at === I[0].id) went++; }); assert.equal(went, 0); assert.ok(w.points.filter((o) => !o.isle).some((o) => o.p >= 0), 'the others are taken');
  const m = mk({}, 'nordsund'), o = m.points.find((q) => q.isle); safe(squad(m, 0, o)); run(m, 20); assert.equal(o.p, 0, 'whoever lands there gets it');
});
test('a squad takes a strongpoint in some ten seconds, one that is held in twice the time, and vehicles take none', () => {
  const w = mk(), o = w.points[1]; const c = w.freeNear(o.x + 4, o.z + 4, 'tank'); const tank = w.addUnit('tank', 0, c.x, c.z); run(w, 20); assert.equal(o.p, -1, 'a tank took it'); w.remove(tank);
  const a = squad(w, 0, o); let t = w.time; const e = run(w, 40, () => o.p === 0); assert.equal(o.p, 0); const first = w.time - t; assert.ok(first > 6 && first < 14, first + ' s'); assert.ok(e.some((x) => x.t === 'point' && x.i === 1 && x.p === 0)); for (const u of a) w.remove(u);
  run(w, 5); assert.equal(o.p, 0, 'it stays ours when nobody is there'); squad(w, 1, o); t = w.time; const f = run(w, 60, () => o.p === 1), second = w.time - t; assert.equal(o.p, 1); assert.ok(second > first * 1.6, `${second} s after ${first}`); assert.ok(f.some((x) => x.t === 'point' && x.p === -1 && x.was === 0), 'the loser is told');
});
test('a squad of either side needs the same time', () => { const T = [0, 1].map((p) => { const w = mk(), o = w.points[1], l = squad(w, p, o), t = w.time; run(w, 40, () => o.p === p); return [w.time - t, l.length]; }); assert.notEqual(T[0][1], T[1][1], 'the squads are of one size'); assert.ok(Math.abs(T[0][0] - T[1][0]) < 1, T.join(' ')); });
test('while both sides are there nobody gets it, and one armed vehicle is enough to keep it open', () => {
  const w = mk(), o = w.points[1]; safe(squad(w, 0, o)); const c = w.freeNear(o.x - 5, o.z - 4, 'tank'), t = w.addUnit('tank', 1, c.x, c.z); safe([t]); run(w, 25); assert.equal(o.hot, true); assert.equal(o.p, -1); w.remove(t); run(w, 25); assert.equal(o.p, 0);
});
test('it pays whoever holds it, and the flag of somebody who is beaten comes down', () => {
  const w = mk(), o = w.points[1], p = w.players[0]; for (const q of w.players) q.credits = 0; run(w, 20); const idle = p.credits; o.p = 0; o.by = 0; o.up = 1; p.credits = 0; run(w, 20); assert.ok(Math.abs(p.credits - idle - POINT.pay * 20) < POINT.pay, `${p.credits} against ${idle}`); assert.equal(w.players[1].credits, idle); assert.ok(w.score[0] > 0 && !w.score[1]);
  p.alive = false; w.tickPoints(); assert.equal(o.p, -1);
});
test('two of three strongpoints win in 20 to 25 minutes, all of them in 15', () => { const time = (k) => { const w = mk(); w.points.length = 3; w.points.forEach((o, i) => { o.p = i < k ? 0 : -1; o.by = o.p; o.up = i < k ? 1 : 0; }); let n = 0; while (!w.over) { w.tickPoints(); n++; } return n * 5 / 20 / 60; }; const two = time(2), all = time(3); assert.ok(two > 20 && two < 25, two + ' min'); assert.ok(all > 14 && all < 16, all + ' min'); });
test('holding the ground wins', () => { const w = mk(); for (const o of w.points) { o.p = 1; o.by = 1; o.up = 1; } w.score[1] = HOLD - 20; const e = run(w, 60); assert.equal(w.over?.team, 1); assert.equal(w.over.held, 1); assert.ok(w.time > 15 && w.time < 26, w.time + ' s'); assert.ok(e.some((x) => x.t === 'over' && x.held)); });
test('annihilation has no strongpoints: nothing is paid, nothing is won by standing about, and dumps fill up at the full pace', () => {
  const w = mk({ hold: false }), v = mk(); assert.equal(w.points.length, 0); assert.ok(v.points.length > 0); w.score[1] = HOLD * 2; run(w, 20); assert.ok(!w.over); assert.equal(w.score[0], 0); for (const q of [w, v]) { q.nodes[0].amt = 1000; run(q, 30); } const a = w.nodes[0].amt - 1000, b = v.nodes[0].amt - 1000; assert.ok(b > 20 && a > b * 1.6, `${a} against ${b}`);
  const c = build(cfg([3, 3], { credits: 10000, hold: false })); run(c, 120); assert.ok(!c.players[0].ai.party?.length); for (const q of [w, v]) { q.surrender(0); q.checkEnd(); assert.equal(q.over?.team, 1, 'destroying the enemy wins either way'); assert.ok(!q.over.held); }
});
test('nobody can build on one', () => { const w = mk(), o = w.points[1], H = w.map.HALF; w.players[0].seen.fill(1); w.players[0].vis.fill(1); const cx = Math.floor((o.x + H) / 4), cz = Math.floor((o.z + H) / 4); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) assert.ok(w.nobuild[(cz + j) * w.map.N + cx + i]); });
test('a match put away keeps its strongpoints, and one from before there were any goes on without', () => {
  const w = mk({ hold: true }); w.points[2].p = 1; w.points[2].by = 1; w.points[2].up = 1; run(w, 10); const text = freeze(w), v = thaw(text); assert.deepEqual(v.points, w.points); assert.deepEqual(v.score, w.score); assert.equal(v.cfg.hold, true); run(v, 5); run(w, 5); assert.deepEqual(v.score, w.score);
  const old = mk({ hold: undefined }); delete old.points; delete old.score; const n = thaw(freeze(old), true); assert.deepEqual(n.points, []); run(n, 10);
});
test('the computer sends squads out, holds the nearest strongpoints and digs in there', () => {
  const w = build(cfg([3, 3], { credits: 10000 })), p = w.players[0]; let most = 0, dug = 0; run(w, 330, () => { most = Math.max(most, w.points.filter((o) => o.p === 0).length); for (const s of p.ai.party || []) if (s.ids.some((i) => { const u = w.ents.get(i), o = w.points[s.at]; return u?.hole && Math.hypot(u.x - o.x, u.z - o.z) < 14; })) dug = 1; }); assert.ok(most >= 2, `it held ${most} at once`); assert.ok(dug, 'nobody dug in');
});
test('one squad for each, the rest of the army stays free, and a conscript sends one only', () => {
  const go = (lv) => { const w = build(cfg([lv, null])), p = w.players[0], a = p.ai; w.time = 400; for (let i = 0; i < 8; i++) squad(w, 0, { x: p.start.x + 20, z: p.start.z + 20 }, 'rifle', i * 3); const all = w.units.filter((u) => u.p === 0 && u.sq); let pool = all; for (let i = 0; i < 9; i++) { w.time += 20; pool = a.hold(all); } return { L: a.party, pool, all, P: w.points }; };
  const e = go(3); assert.equal(e.L.length, e.P.length); assert.equal(new Set(e.L.map((s) => s.at)).size, e.L.length); assert.ok(e.pool.length >= (8 - e.P.length) * 4, 'the rest is free'); for (const s of e.L) for (const i of s.ids) assert.ok(!e.pool.some((u) => u.id === i)); assert.equal(go(0).L.length, 1);
});
test('it leaves alone what is guarded too well, and sends a larger attack there instead', () => {
  const w = build(cfg([3, null])), p = w.players[0], a = p.ai; w.time = 400; const o = w.points.slice().sort((x, y) => Math.hypot(x.x - p.start.x, x.z - p.start.z) - Math.hypot(y.x - p.start.x, y.z - p.start.z))[0]; for (const q of w.points) for (let i = 0; i < 3; i++) p.known.set(9e5 + q.id * 9 + i, { id: 9e5 + q.id * 9 + i, type: 'atgun', p: 1, x: q.x + i * 6, z: q.z + 8 }); squad(w, 0, { x: p.start.x + 20, z: p.start.z + 20 }); a.hold(w.units.filter((u) => u.p === 0 && u.sq)); assert.equal(a.party.length, 0, 'it ran into the guns'); p.known.clear(); w.time += 30; a.hold(w.units.filter((u) => u.p === 0 && u.sq)); assert.equal(a.party[0]?.at, o.id, 'the nearest one');
  for (const q of w.points) { q.p = 1; q.by = 1; q.up = 1; } let n = 0; for (let i = 0; i < 200; i++) if (a.contest(p.start.x, p.start.z, 'main')) n++; assert.ok(n > 110 && n < 190, n + ' of 200'); for (const q of w.points) q.p = 0; assert.equal(a.contest(p.start.x, p.start.z, 'main'), null);
});
test('the check of a finished match knows a victory by ground', async () => {
  // the rules in a copy where holding wins after one minute, so that the match is short
  const root = mkdtempSync(path.join(tmpdir(), 'ground-')); try {
    cpSync('src/sim', path.join(root, 'src/sim'), { recursive: true }); writeFileSync(path.join(root, 'package.json'), '{"type":"module"}'); const f = path.join(root, 'src/sim/ground.js'), s = readFileSync(f, 'utf8'); assert.ok(s.includes('HOLD = 900')); writeFileSync(f, s.replace('HOLD = 900', 'HOLD = 40'));
    const c = { ...cfg([null, 2], { arrive: true, hold: true, credits: 10000 }, 'hexenklippen') }; c.players[1].name = 'Veteran 1'; const w = (await import(pathToFileURL(path.join(root, 'src/sim/match.js')).href)).build(c); while (!w.over && w.time < 400) { w.step(); w.events.length = 0; } assert.equal(w.over?.held, 1); assert.equal(w.over.team, 1);
    const run = (m) => new Promise((ok) => { const p = spawn(process.execPath, ['accounts/replay.mjs', root, '999', '5'], { stdio: ['pipe', 'pipe', 'inherit'] }); let o = ''; p.stdout.on('data', (d) => { o += d; }); p.on('close', () => ok(JSON.parse(o))); p.stdin.end(gzipSync(JSON.stringify(m))); }), r = await run({ cfg: c, end: w.tick, sum: w.sum(), log: [] }); assert.equal(r.no, undefined, r.no); assert.ok(JSON.stringify(r).includes('"won"'), JSON.stringify(r).slice(0, 300));
  } finally { rmSync(root, { recursive: true, force: true }); }
});
