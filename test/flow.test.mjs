import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS, fit } from '../src/sim/map.js'; import * as M from '../src/sim/map.js'; import { flow, RIVERS } from '../src/render/flow.js';
const map = (id) => new World({ map: MAPS.find((d) => d.id === id), seed: 5, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' })) }).map;
test('every river on every map runs, and its net fits the way the water goes', () => {
  assert.ok(RIVERS.size >= 8); for (const [id, pace] of RIVERS) { assert.ok(MAPS.some((d) => d.id === id), id); assert.ok(pace > 0 && pace <= 1, id); const m = map(id), n = M.HN, H = m.H, before = H.slice(), F = flow(H, n); assert.ok(F, id); assert.ok(H.every((v, k) => v === before[k]), 'the rules must not notice'); let wet = 0, runs = 0, fits = 0, asked = 0, down = 0;
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const k = y * n + x; for (let i = 0; i < 4; i++) assert.ok(Number.isFinite(F[k * 4 + i]), id); if (H[k] >= .3) continue; wet++; const u = F[k * 4 + 2], w = F[k * 4 + 3], l = Math.hypot(u, w); if (l < .5) continue; runs++; if (u + w * .35 > 0) down++;
      if ([k - 1, k + 1, k - n, k + n].some((g) => H[g] >= .3)) continue; asked++; const at = (g, i) => F[g * 4 + i], ax = (at(k + 1, 0) - at(k - 1, 0)) / 4, az = (at(k + n, 0) - at(k - n, 0)) / 4, cx = (at(k + 1, 1) - at(k - 1, 1)) / 4, cz = (at(k + n, 1) - at(k - n, 1)) / 4, a = Math.hypot(ax, az), c = Math.hypot(cx, cz); if ((ax * u + az * w) / a > .95 && (cx * -w + cz * u) / c > .9 && a > .25 && a < 4 && c / a > .6 && c / a < 1.6) fits++; }
    assert.ok(runs / wet > .9, `${id}: only ${runs} of ${wet} points run`); assert.ok(fits / asked > .93, `${id}: the net fits at ${fits} of ${asked} points`); assert.ok(down / runs > .85, `${id}: ${down} of ${runs} run the same way`); }
});
test('dry land and a round pond have no current', () => {
  const n = 81, dry = new Float32Array(n * n).fill(2); assert.ok(flow(dry, n) === null); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.hypot(x - 40, y - 40) < 15) dry[y * n + x] = -3; assert.ok(flow(dry, n) === null, 'a pond runs'); fit();
});
