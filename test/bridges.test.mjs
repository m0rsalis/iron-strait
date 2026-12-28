// Whoever crosses a bridge stays on it: on top of the deck, over a gentle ramp at both ends, and never down its side.
import test from 'node:test'; import assert from 'node:assert/strict';
import { MAPS, HALF, N, fit } from '../src/sim/map.js'; import { World } from '../src/sim/world.js'; import { onBridge } from '../src/sim/lay.js';
const pos = (c) => (c + .5) * 4 - HALF; let seen = 0;
for (const m of MAPS) { const w = new World({ map: m, seed: 3, credits: 9999, players: [0, 1].map((i) => ({ faction: i, team: i, level: null })) }); if (!w.map.bridges?.length) continue; seen += w.map.bridges.length;
  test(`${m.id}: no way down the side of a bridge, and nobody sinks into it`, () => {
    fit(w.map.N); const free = (k) => !w.block[k] || w.block[k] === 2;
    for (const b of w.map.bridges) { for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const [A, S] = onBridge(b, pos(i), pos(j)); if (Math.abs(A) > b.len / 2 + 14 || Math.abs(S) > b.w / 2 + 12 || !free(j * N + i)) continue; for (const [a, c] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { if (!free((j + c) * N + i + a)) continue; for (let t = 0; t < 8; t++) { const h = (q) => w.h(pos(i) + a * q / 2, pos(j) + c * q / 2), s = Math.abs(h(t + 1) - h(t)) / (Math.hypot(a, c) * .5); assert.ok(s < 1.2, `a slope of ${s.toFixed(1)} at ${A.toFixed(0)} along, ${S.toFixed(0)} beside`); } } }
      for (const t of ['truck', 'tank', 'rifle']) for (const side of [-1, 1]) for (const [oa, os] of [[0, 0], [14, 22], [14, -22]]) { const at = (k, a, s) => { const A = (b.len / 2 + 8 + a) * k; return w.freeNear(b.x + b.ux * A + b.uz * s, b.z + b.uz * A - b.ux * s, t); }, p = at(side, oa, os), q = at(-side, oa, -os), u = w.addUnit(t, 0, p.x, p.z); w.command(0, [u.id], { t: 'move', x: q.x, z: q.z }); let on = 0; const T = w.time; let l = [u.x, u.z, u.y];
        while (w.time < T + 60 && Math.hypot(u.x - q.x, u.z - q.z) > 5) { w.step(); w.events.length = 0; const [a] = onBridge(b, u.x, u.z), d = Math.hypot(u.x - l[0], u.z - l[1]); if (d > .4) { assert.ok(Math.abs(u.y - l[2]) / d < .5, `${t} climbs ${(Math.abs(u.y - l[2]) / d).toFixed(2)} at ${a.toFixed(0)}`); l = [u.x, u.z, u.y]; } if (Math.abs(a) < b.len / 2 + 2) { on++; assert.ok(Math.abs(b.h - u.y) < .2, `${t} is ${(b.h - u.y).toFixed(2)} m below the deck at ${a.toFixed(0)}`); } } assert.ok(on > 10, 'it went another way'); assert.ok(Math.hypot(u.x - q.x, u.z - q.z) < 7, t + ' never arrived'); w.remove(u); w.step(); } }
  });
}
test('there are bridges to look at', () => assert.ok(seen >= 6, String(seen)));
