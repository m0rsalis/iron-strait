import test from 'node:test'; import assert from 'node:assert/strict'; import { BUILDINGS } from '../src/sim/data.js'; import { HN } from '../src/sim/map.js'; import { fires, remains } from '../src/render/ruin.js';
const all = Object.entries(BUILDINGS).filter(([, d]) => !d.minor && !d.neutral);
test('a fire on a ruin is as large as a fire, whatever burns', () => { assert.ok(all.length > 12); for (const [n, d] of all) for (let k = 0; k < 40; k++) { const l = fires(d); assert.ok(l.length >= 2 && l.length <= 9, n); for (const f of l) { assert.ok(f.s > .3 && f.s <= 1.5, `${n}: ${f.s}`); assert.ok(f.t > 5 && f.t <= 40, n); assert.ok(Math.abs(f.x) <= d.w * 2 && Math.abs(f.z) <= d.h * 2, `${n}: beside the ruin`); } } });
test('an airport leaves broken pavement with holes, and rubble only where its buildings stood', () => {
  const H = new Float32Array(HN * HN).fill(3), of = (t, id = 7) => { const d = BUILDINGS[t]; return remains({ id, bays: d.bays, x: 20, z: -30, w: d.w, h: d.h, f: 0, q: 1 }, H); }, a = of('airport'), full = Math.floor(12 * 4 / 3.5) * Math.floor(9 * 4 / 3.5);
  assert.ok(a.slabs.length > full * .4 && a.slabs.length < full * .9, `${a.slabs.length} of ${full}`); assert.ok(a.slabs.every((s) => Math.abs(s[0] - 20) < 25 && Math.abs(s[2] + 30) < 19 && s[1] > 2.9 && s[1] < 3.7)); assert.deepEqual(of('airport'), a, 'both players see the same'); assert.ok(a.heaps.filter((h) => h[5] > .6).every((h) => h[1] < -30 - 9), 'high rubble at the back only');
  assert.equal(of('hq').slabs.length, 0); assert.ok(of('hq').heaps.length > 0);
});
