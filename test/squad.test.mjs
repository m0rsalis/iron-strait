// Infantry is trained, moved, promoted and lost as squads.
import test from 'node:test'; import assert from 'node:assert/strict'; import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { UNITS, DT, unitDef, DOCTRINE } from '../src/sim/data.js'; import { exec } from '../src/sim/cmd.js';
const mk = (o = {}) => { const w = new World({ map: MAPS[5], seed: 4, credits: 20000, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, name: 'p' })), ...o }); for (const p of w.players) p.seen.fill(1); return w; }, run = (w, s, f) => { for (let i = 0; i < s / DT; i++) { w.step(); f?.(w.events); w.events.length = 0; } }, men = (w, t, p = 0) => w.units.filter((u) => u.type === t && u.p === p);
const base = (w) => { const h = w.blds.find((b) => b.p === 0); for (const [t, d] of [['power', 7], ['power', 11], ['barracks', -7], ['factory', -13], ['radar', 15], ['tech', -19]]) w.addBuilding(t, 0, h.cx + d, h.cz, true); w.step(); };
for (const [t, d] of Object.keys(UNITS).map((t) => [t, unitDef(t, 0)])) if (d.cls === 'inf') test(`the barracks trains ${d.squad || 1} × ${t} in one go, for the price of all of them`, () => {
  const w = mk(), p = w.players[0]; base(w); const had = men(w, t).length, c = p.credits; let told = 0; assert.ok(exec(w, 0, ['make', t, 1])); const t0 = w.time; while (p.q.inf.length && w.time - t0 < 200) run(w, .05, (E) => { told += E.filter((e) => e.t === 'unit').length; });
  const l = men(w, t).slice(had); assert.equal(l.length, d.squad || 1); assert.equal(told, 1); assert.ok(Math.abs(c - p.credits - w.cost(p, t)) < 2, 'paid ' + (c - p.credits)); if (d.squad) { assert.equal(new Set(l.map((u) => u.sq)).size, 1); assert.deepEqual(w.mates(l[0]), l); } else assert.ok(!l[0].sq);
});
test('a squad arrives together and nobody stands on anybody', () => {
  const w = mk(), s = w.players[0].start, l = w.addSquad('rifle', 0, s.x, s.z + 30), c = w.freeNear(s.x + Math.sign(-s.x) * 70, s.z + Math.sign(-s.z) * 40, 'tank', 30); let ways = 0; const f = w.solvePath; w.solvePath = function (u) { if (l.includes(u)) ways++; return f.call(this, u); }; exec(w, 0, ['order', l.map((u) => u.id), { t: 'move', x: c.x, z: c.z }]); run(w, 3); assert.ok(ways < 5, ways + ' separate ways'); run(w, 32);
  for (const u of l) assert.ok(Math.hypot(u.x - c.x, u.z - c.z) < 12, 'left behind'); for (const a of l) for (const b of l) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .9, 'on top of each other');
});
test('experience is shared, and a squad is forgotten with its last man', () => {
  const w = mk(), s = w.players[0].start, l = w.addSquad('rifle', 0, s.x, s.z + 30), foe = w.addUnit('truck', 1, s.x + 9, s.z + 50); let n = 0; w.events.length = 0; const worth = foe.d.cost, need = l[0].d.cost * l.length * 3 * DOCTRINE[0].learn; for (let k = 0; k * worth <= need; k++) { const e = k ? w.addUnit('truck', 1, s.x + 9, s.z + 50) : foe; w.kill(e, l[2]); } n = w.events.filter((e) => e.t === 'promote').length; assert.equal(n, 1); assert.ok(l.every((u) => u.rank === 1), 'all of them');
  const id = l[0].sq; for (const u of l) { assert.ok(w.sqs.has(id)); w.kill(u, null); } assert.ok(!w.sqs.has(id));
});
// Flat desert, so that nothing but the rules decides where they stand. gap: from each man to the nearest of his comrades, the middle value and the least
const gap = (l) => { const g = l.map((u) => Math.min(...l.filter((o) => o !== u).map((o) => Math.hypot(o.x - u.x, o.z - u.z)))).sort((a, b) => a - b); return [g[g.length >> 1], g[0]]; }, desert = () => { const w = new World({ map: MAPS.find((m) => m.id === 'ain-zaghra'), seed: 5, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' })) }); w.checkEnd = () => {}; for (const u of w.units.slice()) w.remove(u); return w; };
test('a squad keeps its distance: on the march, when it halts and while it shoots', () => {
  for (const f of [0, 1]) {
    const w = desert(), l = w.addSquad('rifle', f, 62, -150), on = []; exec(w, f, ['order', l.map((u) => u.id), { t: 'move', x: 58, z: -60 }]); run(w, 5); for (let i = 0; i < 6; i++) { run(w, .8); on.push(gap(l)[0]); } assert.ok(Math.min(...on) > 3.2, 'on the march ' + on.map((v) => v.toFixed(1))); run(w, 25); assert.ok(l.every((u) => u.order.t === 'idle')); assert.ok(gap(l)[1] > 3, 'halted ' + gap(l)[1]);
    const X = l.reduce((s, u) => s + u.x, 0) / l.length, Z = l.reduce((s, u) => s + u.z, 0) / l.length; assert.ok(Math.hypot(X - 58, Z + 60) < 4, 'around the place they were sent to'); const at = l.map((u) => [u.x, u.z]); run(w, 20); l.forEach((u, i) => assert.ok(Math.hypot(u.x - at[i][0], u.z - at[i][1]) < .1, 'nobody shuffles about'));
    // thrown together in a heap, they open out again as soon as they have somebody to shoot at
    const foe = w.addUnit('tank', 1 - f, X, Z + 24); foe.hp = foe.mhp = 1e7; foe.d = { ...foe.d, w: [] }; l.forEach((u, i) => { u.x = X + (i & 1 ? .75 : -.75); u.z = Z + (i >> 1) * 1.5; w.hashMove(u); u.hx = u.x; u.hz = u.z; }); assert.ok(gap(l)[0] < 1.6); exec(w, f, ['order', l.map((u) => u.id), { t: 'attack', id: foe.id }]); run(w, 12); assert.ok(gap(l)[0] > 3.4, 'shooting ' + gap(l)[0]);
  }
});
