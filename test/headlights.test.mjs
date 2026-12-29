import test from 'node:test'; import assert from 'node:assert/strict'; import { headlights } from '../src/render/lights.js'; import { hullOf } from '../src/sim/lines.js';
test('a vehicle has two headlights, at the front corners of its own hull, that shine ahead whichever way it faces', () => {
  for (const t of ['jeep', 'truck', 'tank', 'scud']) for (const a of [0, 1, 2.6, -2]) {
    const [W, L] = hullOf(t, 0), l = headlights(10, -20, a, W, L), at = l.map(([x, z]) => [(x - 10) * Math.sin(a) + (z + 20) * Math.cos(a), (x - 10) * Math.cos(a) - (z + 20) * Math.sin(a)]); assert.equal(l.length, 2);
    for (const [f] of at) assert.ok(f > L * .6 && f <= L, `${t}: ${f.toFixed(1)} m ahead of the middle, half length ${L}`); assert.ok(at[0][1] * at[1][1] < 0 && Math.abs(at[0][1] - at[1][1]) > W, t + ' has both on one side'); assert.ok(at.every(([, s]) => Math.abs(s) < W), t + ' has a lamp beside the hull');
    l.forEach(([, , X, Z], i) => { assert.ok(X * Math.sin(a) + Z * Math.cos(a) > .99, t + ' does not shine ahead'); assert.ok((X * Math.cos(a) - Z * Math.sin(a)) * at[i][1] > 0, t + ' squints'); });
  }
});
