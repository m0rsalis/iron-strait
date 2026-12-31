// Vehicles do not stand in one heap: src/sim/elbow.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { MAPS } from '../src/sim/map.js';
import { boxes, hullOf } from '../src/sim/lines.js';

const field = () => { const w = new World({ map: MAPS[5], seed: 3, credits: 0, players: [0, 1].map((i) => ({ faction: i, nat: 0, color: i, team: i, name: 'p' + i, start: i })) }); w.checkEnd = () => {}; for (const u of w.units.slice()) w.remove(u); return w; };
const run = (w, s) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; } };
const gaps = (l) => l.flatMap((u, i) => l.slice(0, i).map((o) => boxes(u, o, hullOf(u.type, 0), hullOf(o.type, 0))[0]));
const ring = (w, x, z, n, r) => Array.from({ length: n }, (_, i) => { const q = w.freeNear(x + Math.sin(i / n * 6.28) * r, z + Math.cos(i / n * 6.28) * r, 'tank'); return w.addUnit('tank', 0, q.x, q.z); });

test('sent to one spot one by one, tanks end up beside each other', () => {
  const w = field(), l = ring(w, 0, 0, 8, 46); run(w, .5); for (const u of l) w.command(0, [u.id], { t: 'move', x: 0, z: 0 }); run(w, 35);
  assert.ok(l.every((u) => Math.hypot(u.x, u.z) < 26), 'and still where they were sent'); assert.ok(l.every((u) => !u.ranked), 'no formation'); assert.ok(Math.min(...gaps(l)) > .9, 'narrowest gap ' + Math.min(...gaps(l)).toFixed(2));
});
test('a heap left over from a fight loosens by itself', () => {
  const w = field(), l = ring(w, 0, 0, 7, 5.2); for (const u of l) w.setOrder(u, { t: 'idle' }); const tight = (k) => gaps(l).filter((g) => g < k).length, before = tight(1); assert.ok(before >= 3, 'they do start in a heap: ' + before); run(w, 30); assert.equal(tight(1), 0);
});
test('who was told to hold and who stands in a formation do exactly what they did before', () => {
  const held = (off) => { const w = field(), l = ring(w, 0, 0, 7, 5.2); if (off) w.elbow = () => {}; run(w, .2); for (const u of l) { u.hold = 1; u.hx = u.x; u.hz = u.z; } run(w, 20); return l.map((u) => [u.x, u.z]); }; assert.deepEqual(held(false), held(true));
  const v = field(), g = ring(v, -60, 60, 12, 24); run(v, .5); v.command(0, g.map((u) => u.id), { t: 'move', x: 20, z: 0 }); run(v, 45); const q = g.map((u) => [u.x, u.z]); assert.ok(g.every((u) => u.order.t === 'idle' && u.ranked)); run(v, 20); assert.ok(g.every((u, i) => Math.hypot(u.x - q[i][0], u.z - q[i][1]) < 1));
});
test('the first one gets the very spot, and no free place is taken beyond a wall', () => {
  const w = field(), [a, b] = ring(w, 0, 0, 2, 40); const s = w.spotFor(a, 0, 0); assert.deepEqual([s.x, s.z], [0, 0]); w.command(0, [a.id], { t: 'move', x: 0, z: 0 }); const t = w.spotFor(b, 0, 0); assert.ok(Math.hypot(t.x, t.z) > 7 && Math.hypot(t.x, t.z) < 12);
  const pass = w.passAt.bind(w), walled = (x, z) => { const d = Math.hypot(x, z); return d > 1.5 && d < 3.8; }; w.passAt = (x, z, u) => !walled(x, z) && pass(x, z, u); const n = w.spotFor(b, 0, 0); assert.deepEqual([n.x, n.z], [0, 0], 'everything free lies outside the wall');
});
test('no free place in a minefield one knows of', () => {
  const w = field(), [a, b] = ring(w, 0, 0, 2, 40); w.command(0, [a.id], { t: 'move', x: 0, z: 0 }); const t = w.spotFor(b, 0, 0), bad = new Set(); const c = (v) => Math.floor((v + w.map.HALF) / 4); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) bad.add((c(t.z) + j) * w.map.N + c(t.x) + i); w.mined = () => bad;
  const n = w.spotFor(b, 0, 0); assert.ok(Math.hypot(n.x, n.z) > 7); assert.ok(!bad.has(c(n.z) * w.map.N + c(n.x)), 'it takes another one');
});
test('no vehicle stays with a corner in a building: it rolls clear, digs in where all of it has room, and sets up its gun clear of the wall', () => {
  const beside = (type, dx, dz, hd) => { const w = field(), c = w.freeNear(0, 0, 'tank'), q = Math.floor((c.x + w.map.HALF) / 4), r = Math.floor((c.z + w.map.HALF) / 4), b = w.addBuilding('power', 0, q, r, true), u = w.addUnit(type, 0, b.x + dx, b.z + dz); u.hd = hd; w.setOrder(u, { t: 'idle' }); return [w, u]; };
  for (const [type, dx, dz, hd] of [['tank', 0, 6, 0], ['ifv', 8, 1, 1.57], ['jeep', 0, 5.5, .3], ['arty', 8, 0, 1.2]]) { const [w, u] = beside(type, dx, dz, hd); assert.equal(w.hullFits(u), false, `${type}: a corner is in the wall`); run(w, 14); assert.ok(w.hullFits(u), `${type} still is in the wall at ${u.x.toFixed(1)}, ${u.z.toFixed(1)}`); if (type === 'arty') { run(w, 12); assert.equal(u.dep, 1, 'and is set up in the end'); assert.ok(w.hullFits(u)); } }
  const [w, u] = beside('tank', 0, 6, 0); w.command(0, [u.id], { t: 'dig' }); run(w, 40); assert.ok(u.berm, 'it is dug in'); assert.ok(w.hullFits(u));
});
