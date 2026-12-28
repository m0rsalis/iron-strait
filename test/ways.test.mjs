// Roads as they are drawn (src/render/ways.js): straight edges, ends that peter out, and never a road the rules do not know, or the other way round.
import test from 'node:test'; import assert from 'node:assert/strict'; import { ways, middle, loose, FADE, WIDE } from '../src/render/ways.js'; import { MAPS, generateMap } from '../src/sim/map.js';
const line = (...p) => p.map(([x, z]) => ({ x, z })), n = 101, half = 100, at = (w, x, z) => w[(z + half) / 2 * n + (x + half) / 2];
test('a straight road has a straight edge', () => { const l = line(...Array.from({ length: 41 }, (_, i) => [-80 + i * 4, .6])), w = ways([l], n, half); for (const z of [-4, -2, 0, 2, 4]) { const v = []; for (let x = -50; x <= 50; x += 2) v.push(at(w, x, z)); assert.ok(Math.max(...v) - Math.min(...v) < .01, 'scalloped at ' + z); } assert.ok(at(w, 0, 0) > .99); assert.equal(at(w, 0, 8), 0); });
test('a loose end peters out, a joined one does not', () => {
  const a = line([-60, 0], [60, 0]), b = line([0, 0], [0, 60]), w = ways([a, b], n, half); assert.ok(loose([a, b], b, false)); assert.ok(!loose([a, b], b, true)); assert.equal(at(w, 0, 60), 0); assert.ok(at(w, 0, 52) < at(w, 0, 44)); assert.ok(at(w, 0, 60 - FADE - 4) > .99); for (let z = 0; z <= 30; z += 2) assert.ok(at(w, 0, z) > .99, 'gap at the junction, ' + z);
});
test('on every map the drawn roads are those of the rules, but for loose ends', () => {
  let seen = 0; for (const def of MAPS) { const m = generateMap(def); if (m.city) continue; const HN = m.N * 2 + 1, HALF = m.HALF, w = ways(m.roadLines, HN, HALF), ends = m.roadLines.flatMap((l) => [loose(m.roadLines, l, true) && l[0], loose(m.roadLines, l, false) && l.at(-1)]).filter(Boolean); assert.ok(m.roadLines.length); let bad = 0, all = 0;
    for (let k = 0; k < w.length; k++) { const x = k % HN * 2 - HALF, z = (k / HN | 0) * 2 - HALF; if (w[k] > .5) assert.ok(m.road[k] > .05, `${def.name}: drawn, but none at ${x},${z}`); if (m.road[k] < .95 || ends.some((e) => Math.hypot(e.x - x, e.z - z) < FADE + 6)) continue; all++; if (w[k] < .7) bad++; } assert.ok(all > 100, def.name + ' ' + all); assert.equal(bad, 0, `${def.name}: ${bad} of ${all} missing`); seen++; } assert.ok(seen > 8);
});
test('the ruts know how far it is to the middle of the road', () => {
  const N = n * 2, a = line([-60, 0], [60, 0]), b = line([0, 0], [0, 60]), w = middle([a, b], n, half), m = (x, z) => w[(z + half) * N + x + half] / 255 * WIDE; assert.equal(w.length, N * N);
  for (const x of [-20, -8, 9, 20]) { assert.equal(m(x, 0), 0); for (const z of [1, 2, 4]) assert.ok(Math.abs(m(x, -z) - z) < .03, `${x},${-z}: ${m(x, -z)}`); assert.equal(w[(half - 7) * N + x + half], 255); } assert.equal(m(0, 0), 0); assert.ok(Math.abs(m(3, 30) - 3) < .03, 'the second road'); assert.ok(m(0, 58) > 2.5 && m(0, 30) === 0, 'a loose end runs out');
});
