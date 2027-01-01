// Villages: there are enough houses, and an army can still move and fight between them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { World } from '../src/sim/world.js'; import { MAPS, generateMap } from '../src/sim/map.js';
const COUNTRY = [0, 1, 2, 3, 5, 9, 10, 12, 13, 18, 19, 20, 21, 23, 24, 26, 27, 28, 29, 30], HOME = new Set(['house', 'house2', 'barn', 'chalet', 'inn', 'church', 'mud', 'mudh']), DRY = [11, 14, 15, 22, 25, 31];
const mk = (m) => new World({ map: MAPS[m], seed: 1, credits: 0, players: [0, 1].map((i) => ({ faction: i, team: i, level: null, color: i, name: 'p' + i, start: i })) });
// every cell gets the number of the piece of ground it belongs to; size: how large each piece is
const pieces = (w, foot) => { const N = w.map.N, of = new Int32Array(N * N), size = [0]; for (let s = 0; s < N * N; s++) { if (of[s] || !w.passable(s, foot)) continue; const id = size.length, q = [s]; of[s] = id; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % N, z = i / N | 0; for (const [X, Z] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) { const j = Z * N + X; if (X < 1 || Z < 1 || X >= N - 1 || Z >= N - 1 || of[j] || !w.passable(j, foot)) continue; of[j] = id; q.push(j); } } size.push(q.length); } return { of, size }; };
const ring = (w, b) => { const N = w.map.N, { w: W, h: H } = b.d, l = []; for (let z = -1; z <= H; z++) for (let x = -1; x <= W; x++) if (x < 0 || z < 0 || x >= W || z >= H) l.push((b.cz + z) * N + b.cx + x); return l; };

test('the villages of every country map have streets of houses', () => {
  let all = 0; for (const m of COUNTRY) { const n = mk(m).blds.filter((b) => HOME.has(b.type)).length; all += n; assert.ok(n >= 15, `${MAPS[m].name}: ${n} houses`); }
  assert.ok(all > COUNTRY.length * 34, `${all} houses on ${COUNTRY.length} maps`);
});

test('dry country has mud villages, with ploughed land where a plough can go', () => {
  for (const m of DRY) {
    const w = mk(m), M = w.map, n = w.blds.filter((b) => /^mud/.test(b.type)).length, k = M.crop.kind; assert.ok(n >= (m === 31 ? 25 /* guns look over half of Akkaya */ : 30), `${M.def.name}: ${n} houses`);
    let land = 0; for (let i = 0; i < k.length; i++) if (k[i]) { land++; assert.ok(!M.roadCell[i] && !M.block[i], `${M.def.name}: a field on a road or a rock, cell ${i}`); } assert.ok(land > (M.own ? 500 : 20), `${M.def.name}: ${land} cells of fields`);
    for (const t of [...M.trees, ...M.rocks]) if (!(t.c >= 0)) assert.ok(!k[Math.floor((t.z + M.N * 2) / 4) * M.N + Math.floor((t.x + M.N * 2) / 4)], `${M.def.name}: something grows in a field at ${t.x}, ${t.z}`);
  }
});

test('men reach every house, and no house shuts in a vehicle', () => {
  let seen = 0;
  for (const m of [...COUNTRY, ...DRY]) {
    const w = mk(m), foot = pieces(w, true), veh = pieces(w, false);
    for (const b of w.blds) {
      if (!HOME.has(b.type)) continue; seen++; const r = ring(w, b), at = `${MAPS[m].name}: ${b.type} at ${b.x}, ${b.z}`;
      assert.ok(r.some((i) => foot.size[foot.of[i]] > 300), at + ' cannot be reached on foot');
      // whatever lies next to a planned house is open ground, or was shut in by woods and rocks before
      if (w.map.neutral.some((q) => q.plan && q.cx === b.cx && q.cz === b.cz)) assert.ok(new Set(r.filter((i) => veh.of[i]).map((i) => veh.of[i])).size === 1, at + ' cuts the ground for vehicles in two');
    }
  }
  assert.ok(seen > 850, `only ${seen} houses looked at`);
});

test('a truck whose place at the pile is taken loads from behind the others', () => {
  const w = mk(5), n = w.nodes[0]; w.checkEnd = () => {}; for (const u of [...w.units]) w.remove(u); n.amt = n.max = 1e6; const u = w.addUnit('truck', 0, n.x + 15, n.z); u.d = { ...u.d, harv: 1e6 };
  w.setOrder(u, { t: 'harvest', node: n.id }); u.order.at = n.id; u.order.bay = 0; w.requestPath = (q) => { q.path = null; q.wantPath = false; }; // no way to its place, whatever it asks
  let first = 0; for (let i = 0; i < 20 * 12; i++) { w.step(); w.events.length = 0; if (u.loading) first ||= w.time; } assert.ok(first > 3 && first < 8, `loads after ${first} s`);
});
test('green maps have fields around their villages, and nobody ploughs a road, a wood or a base', () => {
  let maps = 0; for (const def of MAPS) { const M = generateMap(def); if (!M.crop?.strips?.length) continue; maps++; const { N, HALF } = M, k = M.crop.kind; let n = 0, kinds = new Set();
    for (let i = 0; i < N * N; i++) if (M.crop.tone[i]) { n++; kinds.add(k[i]); const x = (i % N + .5) * 4 - HALF, z = ((i / N | 0) + .5) * 4 - HALF; assert.ok(k[i] && !M.block[i] && !M.roadCell[i], `${def.name}: a field where none can be`); assert.ok(M.starts.every((s) => Math.hypot(s.x - x, s.z - z) >= 56), `${def.name}: a field in a base`); for (const b of M.neutral) if (/house|barn|chalet|inn/.test(b.t)) assert.ok(Math.hypot((b.cx + 1) * 4 - HALF - x, (b.cz + 1) * 4 - HALF - z) > 4, `${def.name}: a field inside a house`); }
    assert.ok(n > 150, `${def.name}: only ${n} cells of field`); assert.equal(kinds.size, 3, `${def.name}: one kind of crop is missing`); }
  assert.ok(maps >= 13, `fields on ${maps} maps only`);
});
