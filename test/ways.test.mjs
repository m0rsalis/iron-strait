// The quick search with its lists must find the very ways the plain one finds, and a place nobody can reach must not cost a look at the whole map
import test from 'node:test'; import assert from 'node:assert/strict';
import { astar, trail, costs, shore, load } from '../src/sim/path.js'; import { build } from '../src/sim/match.js';
const K = [7, 9, 6, 8], [WIRE, BAGS, DITCH, PAVE] = K; // as in works.js and data.js
const world = (map, n = 2) => build({ map, seed: 3, credits: 5000, arrive: false, hold: false, players: Array.from({ length: n }, (_, i) => ({ faction: i & 1, nat: 0, color: i, level: null, team: i, name: 'p' + i, start: i })) });
const plain = { foot: (b) => b === 0 || b === 5 || b === BAGS || b === DITCH ? 1 : b === 2 || b === PAVE ? 1.5 : b === WIRE ? 5 : 0, track: (b, r) => b === DITCH ? 3 : b === WIRE || b === BAGS ? 4 : b === PAVE ? 1.6 : b ? 0 : r ? .88 : 1, wheel: (b, r) => b === DITCH ? 3 : b === WIRE || b === BAGS ? 4 : b === PAVE ? 1.6 : b ? 0 : r ? .72 : 1 };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
test('the quick search finds the same ways as the plain one', () => {
  for (const map of [5, 6, 18]) { const w = world(map), N = w.block.length ** .5, rc = w.map.roadCell, bl = w.block; for (let i = 0; i < 300; i++) bl[rnd() * bl.length | 0] = [0, 1, 2, 5, 6, 7, 8, 9][rnd() * 8 | 0]; let ways = 0;
    for (const kind of ['foot', 'track', 'wheel']) { const S = costs(N, bl, rc, K); for (let i = 0; i < 40; i++) { const a = [0, 0, 0, 0].map(() => 2 + (rnd() * (N - 4) | 0)), p = astar(N, ...a, (k) => plain[kind](bl[k], rc[k]), N * N * .68, .9), q = trail(N, ...a, S[kind], N * N * .68, .9); assert.deepEqual(q && [...q], p && [...p]); assert.equal(q?.partial, p?.partial); if (p && !p.partial && p.length > 20) ways++; } } assert.ok(ways > 20, 'long ways were among them: ' + ways); }
});
test('the lists are made anew when something is built', () => {
  const w = world(5), N = w.block.length ** .5; let k = 0; while (w.block[k] || w.map.roadCell[k]) k++; assert.equal(costs(N, w.block, w.map.roadCell, K).foot[k], 1); w.block[k] = 3; assert.equal(costs(N, w.block, w.map.roadCell, K).foot[k], 0); assert.equal(costs(N, w.block, w.map.roadCell, K).men[k], 0);
});
test('a place nobody can reach: the nearest one that can be reached, without a look at the whole map', () => {
  const w = world(5), N = w.block.length ** .5, c = N >> 1, u = w.addUnit('tank', 0, 0, 0); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) w.block[(c + 20 + j) * N + c + i] = Math.max(Math.abs(i), Math.abs(j)) === 4 ? 1 : 0; /* a yard with a wall around it */
  const at = (i) => (i + .5) * 4 - N * 2; u.gx = at(c); u.gz = at(c + 20); load.n = 0; w.solvePath(u); assert.ok(u.path.length); assert.equal(u.walled, true); const e = u.path[u.path.length - 1], d = Math.hypot(e.x - at(c), e.z - at(c + 20)); assert.ok(d > 16 && d < 30, 'ends at the wall: ' + d); assert.ok(load.n < N * N / 12, 'squares looked at: ' + load.n);
});
