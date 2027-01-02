// Maps of more than one size: the big ones for six and eight sides, and whether matches on maps of different sizes leave each other alone.
import { load as spent } from '../src/sim/path.js';
import test from 'node:test'; import assert from 'node:assert/strict';
import { MAPS, N, HALF, generateMap, seatsOf } from '../src/sim/map.js'; import { World } from '../src/sim/world.js'; import { astar } from '../src/sim/path.js'; import { check, exec } from '../src/sim/cmd.js'; import { AI } from '../src/sim/ai.js'; import { freeze as save, thaw as load } from '../src/sim/save.js';
const BIG = MAPS.filter((m) => m.size), G = BIG.map((m) => [m, generateMap(m)]), of = (id) => MAPS.find((m) => m.id === id);
const mk = (id, n = 2, level = 2) => { const w = new World({ map: of(id), seed: 5, credits: 9000, players: Array.from({ length: n }, (_, i) => ({ faction: i & 1, team: i, level })) }); for (const p of w.players) if (level != null) p.ai = new AI(w, p, level); return w; };
const road = (g, a, b, ok = (k) => g.block[k] === 0 || g.block[k] === 2) => { const c = (v) => Math.floor((v + g.HALF) / 4), p = astar(g.N, c(a.x), c(a.z), c(b.x), c(b.z), (k) => ok(k) ? 1 : 0, g.N * g.N, .9); if (!p || p.partial) return Infinity; let L = 0; for (let i = 1; i < p.length; i++) L += (p[i] % g.N !== p[i - 1] % g.N && (p[i] / g.N | 0) !== (p[i - 1] / g.N | 0) ? 1.414 : 1) * 4; return L; };

test('there are large maps for six and for eight, with and without a sea', () => { for (const n of [6, 8]) for (const sea of [true, false]) assert.ok(BIG.some((m) => seatsOf(m) === n && !!m.sea === sea), `${n} ${sea}`); for (const [m, g] of G) assert.deepEqual([g.N, g.HALF, g.H.length], [m.size, m.size * 2, (m.size * 2 + 1) ** 2]); });
test('nobody starts next door: it is at least 300 m by road to the nearest base, for everybody about as far', () => {
  for (const [m, g] of G) { const near = g.starts.map((s) => Math.min(...g.starts.filter((q) => q !== s).map((q) => road(g, s, q)))); const close = m.id === 'kaldahraun'; /* made for three against three: allies camp side by side there, and it is the enemy who has to be far away */ assert.ok(Math.min(...near) > (close ? 190 : 300), `${m.id}: ${near.map(Math.round)}`); if (close) for (const [i, s] of g.starts.entries()) for (const [j, q] of g.starts.entries()) if (i % 2 !== j % 2) assert.ok(road(g, s, q) > 600, `${m.id}: ${i} ${j}`); assert.ok(Math.max(...near) < Math.min(...near) * 1.3, `${m.id}: ${near.map(Math.round)}`); }
});
test('every base has a supply site at its door and every place its twin', () => {
  for (const [m, g] of G) { for (const s of g.starts) { const d = Math.min(...g.nodes.map((n) => Math.hypot(n.x - s.x, n.z - s.z))); assert.ok(d > 34 && d < 76, `${m.id}: ${Math.round(d)}`); } for (const l of [g.starts, g.nodes]) for (const p of l) assert.ok(l.some((q) => q.x === -p.x && q.z === -p.z)); let diff = 0; for (let i = 0; i < g.N * g.N; i++) if ((g.block[i] === 1) !== (g.block[g.N * g.N - 1 - i] === 1)) diff++; assert.ok(diff < g.N * g.N * (g.des ? .14 : .004) /* every dune is steep on the side away from the wind, so a dune and its twin are closed on different sides */, `${m.id}: ${diff} cells differ from their twins`); }
});
test('a tank reaches every supply site that is not on an island', () => {
  for (const [m, g] of G) { const cut = g.nodes.filter((n) => road(g, g.starts[0], n, (k) => g.block[k] === 0 /* not through the woods */) === Infinity).length, isles = { ravnsoy: 6, valdemar: 8 }[m.id] || 0; assert.equal(cut, isles, m.id); }
});
test('a preview of another map does not change the size of the one that is played', () => { const w = mk('donauried', 2, null); w.step(); assert.equal(N, 192); generateMap(of('grauwald')); assert.equal(N, 192); assert.equal(HALF, 384); });
test('two matches on maps of different sizes, step by step in turn, run exactly as each of them alone', () => {
  const run = (...l) => { const W = l.map((id) => mk(id)); for (let i = 0; i < 20 * 45; i++) for (const w of W) { w.step(); w.events.length = 0; } return W.map((w) => w.sum()); }; const both = run('donauried', 'grauwald'); assert.deepEqual(both, [...run('donauried'), ...run('grauwald')]);
});
test('orders reach the far corner of a large map and nothing outside it, whatever was played last', () => {
  const a = mk('donauried', 2, null), b = mk('grauwald', 2, null), t = [a, b].map((w) => w.addUnit('jeep', 0, w.players[0].start.x + 20, w.players[0].start.z).id), go = (id, v) => ['order', [id], { t: 'move', x: v, z: -v }];
  assert.ok(check(go(t[0], 360), a)); assert.equal(check(go(t[1], 360), b), null); assert.ok(check(go(t[0], 360), a)); assert.equal(check(go(t[0], 390), a), null); assert.equal(exec(b, 0, go(t[1], 360)), false); assert.equal(exec(a, 0, go(t[0], 360)), true);
});
test('a match on a large map can be saved, and goes on the same', () => {
  const w = mk('ravnsoy', 6); for (let i = 0; i < 20 * 20; i++) { w.step(); w.events.length = 0; } const s = save(w); mk('grauwald', 2, null); const v = load(s); assert.equal(v.sum(), w.sum()); for (let i = 0; i < 200; i++) { w.step(); v.step(); w.events.length = v.events.length = 0; } assert.equal(v.sum(), w.sum());
});
test('soldiers can walk up to every pump and house of a map without islands', () => {
  for (const m of MAPS) { if (m.sea) continue; const w = mk(m.id, 2, null), n = w.map.N, H = w.map.HALF, c = (v) => Math.floor((v + H) / 4), st = w.players[0].start; let k = c(st.z) * n + c(st.x); while (!w.passable(k, true)) k++; const seen = new Uint8Array(n * n), q = [k]; seen[k] = 1; while (q.length) { const i = q.pop(); for (const d of [1, -1, n, -n]) if (!seen[i + d] && w.passable(i + d, true)) { seen[i + d] = 1; q.push(i + d); } }
    for (const b of w.blds) { if (b.p >= 0) continue; let ok = 0; for (let z = -6; z <= 6; z++) for (let x = -6; x <= 6; x++) { const X = c(b.x) + x, Z = c(b.z) + z; if (seen[Z * n + X] && w.distTo({ x: X * 4 + 2 - H, z: Z * 4 + 2 - H }, b) < 3.7) ok++; } assert.ok(ok > 1, `${m.id}: ${b.type} at ${b.x},${b.z}`); } }
});
test('whoever asks for a way that does not exist costs one search, not one for every try; after a while it is looked for again', () => {
  const w = mk('grauwald', 2, null), s = w.players[0].start, u = w.addUnit('rifle', 0, s.x + 20, s.z), n = w.map.N, c = (v) => Math.floor((v + w.map.HALF) / 4), k = c(u.z) * n + c(u.x), box = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]; for (const d of box) w.block[k + d] = 4; const x = u.x + 60, z = u.z; const was = w.block; spent.n = spent.shores = 0;
  const ask = () => { w.requestPath(u, x, z); w.solvePath(u); return spent.n + spent.shores; }; const one = ask(); assert.ok(one > 0); assert.equal(u.path, null); assert.equal(ask(), one, 'the second time nobody looks'); assert.equal(u.nopath, 2); w.time += 6; for (const d of box) was[k + d] = 0; ask(); assert.ok(u.path?.length, 'the way is open again');
});
test('a truck whose way is closed goes to another dump, and nobody tries that one again for a minute', () => {
  const w = mk('altmark', 2, null), p = w.players[0]; p.seen.fill(1); const u = w.addUnit('truck', 0, p.start.x + 22, p.start.z), n = w.bestNode(u), N2 = w.map.N, c = (v) => Math.floor((v + w.map.HALF) / 4); for (let z = -6; z <= 6; z++) for (let x = -6; x <= 6; x++) if (Math.max(Math.abs(x), Math.abs(z)) === 6) w.block[(c(n.z) + z) * N2 + c(n.x) + x] = 4;
  w.setOrder(u, { t: 'harvest', node: n.id }); for (let i = 0; i < 20 * 25 && u.order.node === n.id; i++) { w.step(); w.events.length = 0; } assert.notEqual(u.order.node, n.id); w.step(); assert.ok(u.order.node != null && u.order.node !== n.id); assert.notEqual(w.bestNode(u).id, n.id); w.time += 61; assert.equal(w.bestNode(w.addUnit('truck', 0, p.start.x + 22, p.start.z)).id, n.id);
});
