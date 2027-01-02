// The bog and the lava field: ground that carries men and no vehicles, and what follows from it
import test from 'node:test'; import assert from 'node:assert/strict'; import { MAPS, N, HALF, generateMap, fit } from '../src/sim/map.js'; import { World } from '../src/sim/world.js';
const IDS = ['chornaya-lamba', 'kaldahraun'], at = (id) => MAPS.findIndex((m) => m.id === id), cell = (x, z) => Math.floor((z + HALF) / 4) * N + Math.floor((x + HALF) / 4);
const reach = (block, from, ok) => { const seen = new Uint8Array(N * N), q = [from]; seen[from] = 1; while (q.length) { const i = q.pop(); for (const d of [1, -1, N, -N]) if (!seen[i + d] && ok(block[i + d])) { seen[i + d] = 1; q.push(i + d); } } return seen; };
const play = (id) => { const d = MAPS[at(id)], n = d.seats || 4; return new World({ map: d, hold: true, seed: 3, credits: 10000, players: Array.from({ length: n }, (_, i) => ({ faction: i & 1, nat: 0, color: i, team: i & 1, level: null, name: 'p' + i, start: i })) }); };

test('men cross the soft ground and vehicles do not', () => {
  for (const id of IDS) { const g = generateMap(MAPS[at(id)]); fit(g.N); let soft = 0; for (let i = 0; i < N * N; i++) if (g.block[i] === 5) { soft++; assert.ok(g.nobuild[i], 'nobody builds there'); } assert.ok(soft > N * N * .15, `${id}: ${soft} cells`);
    const men = reach(g.block, cell(g.starts[0].x, g.starts[0].z), (b) => b !== 1); let shut = 0; for (let i = 0; i < N * N; i++) if (g.block[i] === 5 && !men[i]) shut++; assert.equal(shut, 0, id);
    const w = play(id); let n = 0; for (let i = N * 20; i < N * (N - 20); i++) if (w.map.block[i] === 5) { assert.ok(w.passable(i, true), 'a man'); assert.ok(!w.passable(i, false), 'a tank'); n++; } assert.ok(n); }
});

test('whoever closes the causeways of the bog has closed it to vehicles, and not to men', () => {
  const g = generateMap(MAPS[at('chornaya-lamba')]); fit(g.N); const b = g.block.slice(), from = cell(g.starts[0].x, g.starts[0].z), foe = cell(g.starts[1].x, g.starts[1].z); assert.ok(reach(b, from, (v) => v === 0)[foe]);
  for (const z of [-6, -142, 128]) for (let q = -18; q <= 18; q += 2) for (let x = -116; x <= -108; x += 2) if (b[cell(x, z + q)] === 0) b[cell(x, z + q)] = 1; const t = reach(b, from, (v) => v === 0); assert.ok(!t[foe] && t[cell(g.starts[2].x, g.starts[2].z)], 'the partner stands on the same ridge'); assert.ok(reach(b, from, (v) => v !== 1)[foe]);
});

test('the lava has three roads through it, and a way round for vehicles on either side', () => {
  const g = generateMap(MAPS[at('kaldahraun')]); fit(g.N); const shut = (from, to) => { const b = g.block.slice(); for (let x = from; x < to; x += 2) for (let z = -3; z <= 3; z += 2) b[cell(x, -110 + z)] = b[cell(-x, 110 - z)] = 1; return !!reach(b, cell(g.starts[2].x, g.starts[2].z), (v) => v === 0)[cell(g.starts[3].x, g.starts[3].z)]; };
  assert.ok(shut(-230, 230), 'round it on the sand'); assert.ok(!shut(-384, 384), 'a wall from edge to edge holds'); let n = 0, was = 0; for (let x = -200; x < 200; x += 4) { const o = g.block[cell(x, -112)] === 0 ? 1 : 0; if (o && !was) n++; was = o; } assert.equal(n, 3);
});

test('the victory points lie equally far from both sides, and vehicles and men get to each', () => {
  for (const id of IDS) { const w = play(id), g = w.map; assert.equal(w.points.length, id === 'kaldahraun' ? 7 : 3); const near = (s, p) => Math.min(...g.starts.filter((_, i) => i % 2 === s).map((q) => Math.hypot(q.x - p.x, q.z - p.z))), sum = [0, 0]; const t = reach(g.block, cell(g.starts[0].x, g.starts[0].z), (v) => v === 0);
    for (const p of w.points) { assert.ok(t[cell(p.x, p.z)], `${id}: ${p.x},${p.z}`); assert.ok(w.points.some((q) => Math.hypot(q.x + p.x, q.z + p.z) < 6)); sum[0] += near(0, p); sum[1] += near(1, p); } assert.ok(Math.abs(sum[0] - sum[1]) < 12 * w.points.length, `${id}: ${sum}`); }
});
