// Loose stones make way for buildings and trenches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Terrain } from '../src/render/terrain.js';
import { HN } from '../src/sim/map.js';
const rock = (x, z, k) => ({ p: { x, z, s: 1, r: 0, v: 0 }, k, im: { off: [], setMatrixAt(i, M) { this.off.push([i, M.elements[0]]); }, instanceMatrix: {} } });
const at = (...l) => ({ m: { H: new Float32Array(HN * HN).fill(2) }, loose: l.map(([x, z], k) => rock(x, z, k)) }), trench = { x: 10, z: 10, d: { w: 1, h: 1 } };
test('stones under a building go, its neighbours stay', () => {
  const t = at([10, 10], [11.5, 9], [30, 10], [10, -12]); Terrain.prototype.clearRocks.call(t, trench); assert.deepEqual(t.loose.map((o) => o.im.off.length), [1, 1, 0, 0]); assert.deepEqual(t.loose[1].im.off[0], [1, 0]);
});
test('during a match the stone only goes together with a new picture of its spot, and only once', () => {
  const t = at([10, 10]), jobs = [], plate = { change: (r, f) => jobs.push([r, f]) }; Terrain.prototype.clearRocks.call(t, trench, plate); Terrain.prototype.clearRocks.call(t, trench, plate); assert.equal(jobs.length, 1); assert.equal(t.loose[0].im.off.length, 0); assert.ok(jobs[0][0].every(Number.isFinite) && jobs[0][0][2] > jobs[0][0][0]); jobs[0][1](); assert.equal(t.loose[0].im.off.length, 1);
});
