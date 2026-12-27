// The trodden ground of a base: only look, but it has to lie where people walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { marks, Yards, FULL, REACH } from '../src/render/yard.js';
const bld = (id, x, z, o = {}) => ({ id, x, z, p: 0, build: 1, d: { w: 2, h: 2, ...o.d }, ...o, d: { w: 2, h: 2, ...o.d } });
test('a way leads all along between neighbours, and none to an enemy, a wall or somebody far away', () => {
  const a = bld(1, 0, 0), b = bld(2, 30, 0), far = bld(3, 0, REACH + 5), foe = bld(4, -25, 0, { p: 1 }), wall = bld(5, 0, -20, { d: { minor: 1 } }), m = marks(a, [a, b, far, foe, wall]);
  for (let x = 8; x < 24; x++) assert.ok(m.some((q) => Math.hypot(q[0] - x, q[1]) < 6), `gap at ${x}`); assert.ok(!m.some((q) => q[0] < -11 || q[1] < -11 || q[1] > 14)); for (const q of m) assert.ok(q.every(Number.isFinite) && q[5] > 0 && q[5] <= 1);
});
test('nothing is trodden into water', () => { const a = bld(1, 0, 0); assert.ok(marks(a, [a]).length > 7); assert.ok(marks(a, [a], (x) => x > 0).every((q) => q[0] > 0)); });
test('a new building starts on clean grass and wears in once; one that stood before is worn at once; one nobody has seen shows nothing', () => {
  const old = bld(1, 0, 0), site = bld(2, 200, 0, { build: .4 }), hid = bld(3, -200, 0), n = { 1: [], 2: [], 3: [] }, y = new Yards({ blds: [old, site, hid] }, (b) => b.id !== 3, (x, z, r, w, l, k, s) => n[x > 100 ? 2 : x < -100 ? 3 : 1].push(s)); y.update(.1); assert.ok(n[1].length > 7); assert.equal(n[2].length, 0); site.build = 1; for (let t = 0; t < 4; t += .5) y.update(.5); const early = Math.max(...n[2]); for (let t = 0; t < FULL + 5; t += .5) y.update(.5); assert.ok(early < .6 && Math.max(...n[2]) > .8, `${early}`); assert.equal(n[3].length, 0);
  const c = n[1].length + n[2].length; for (let t = 0; t < 30; t += .5) y.update(.5); assert.equal(n[1].length + n[2].length, c, 'goes on marking for ever');
});
