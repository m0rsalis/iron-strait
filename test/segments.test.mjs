// Large buildings made of segments: every one planned has to stand on its map, wall to wall and the same for both sides, and each segment is a building of its own.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { CELL } from '../src/sim/data.js'; import { joined } from '../src/sim/segments.js';
const world = (m, seed) => new World({ map: MAPS[m], seed, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, name: 'p' + i })) }), segs = (w) => w.blds.filter((b) => b.seg !== undefined);
const PLANNED = { 26: { wing: 14 }, 6: { row: 40 }, 7: { row: 40 }, 17: { dom: 50 }, 27: { wing: 6, term: 6 }, 28: { wing: 6 }, 29: { wing: 6, phouse: 8 } }; // both sides together

test('every planned segment stands on its map, whatever the match', () => {
  for (const [m, want] of Object.entries(PLANNED)) for (const seed of [1, 7, 991]) { const got = {}; for (const b of segs(world(+m, seed))) got[b.type] = (got[b.type] || 0) + 1; assert.deepEqual(got, want, `map ${m}, seed ${seed}`); }
});
test('segments stand wall to wall, never one in the other, and both sides have the same', () => {
  for (const m of Object.keys(PLANNED)) {
    const l = segs(world(+m, 3)); assert.ok(l.length);
    for (const a of l) {
      const W = a.d.w * CELL, H = a.d.h * CELL, next = l.filter((b) => b !== a && b.type === a.type && (b.x === a.x && Math.abs(b.z - a.z) === H || b.z === a.z && Math.abs(b.x - a.x) === W));
      assert.ok(next.length, `map ${m}: ${a.type} at ${a.x},${a.z} stands alone`); assert.ok(!l.some((b) => b !== a && Math.abs(b.x - a.x) < (a.d.w + b.d.w) * CELL / 2 && Math.abs(b.z - a.z) < (a.d.h + b.d.h) * CELL / 2), 'one stands in the other');
      assert.ok(l.some((b) => b.x === -a.x && b.z === -a.z && b.seg === a.seg && b.face === (a.face + 2) % 4), `map ${m}: no twin for ${a.x},${a.z}`);
    }
  }
});
test('a segment is held and falls by itself', () => {
  const w = world(29, 5), l = segs(w).filter((b) => b.type === 'phouse' && b.z > 0).sort((a, b) => a.x - b.x); assert.equal(l.length, 4); w.checkEnd = () => {};
  const men = [0, 1, 2].map((i) => { const s = w.freeNear(l[1].x + i * 2, l[1].z + 16, 'rifle'); return w.addUnit('rifle', 0, s.x, s.z); }); w.command(0, men.map((u) => u.id), { t: 'enter', id: l[1].id });
  for (let i = 0; i < 900; i++) w.step(); assert.equal(w.units.filter((u) => u.inside).length, 3, 'three men went in');
  const hp = l.map((b) => b.hp); w.kill(l[2], null); for (let i = 0; i < 100; i++) w.step();
  assert.ok(!w.ents.has(l[2].id), 'the third bay is gone'); for (const k of [0, 1, 3]) assert.ok(w.ents.has(l[k].id) && l[k].hp === hp[k], `bay ${k} is untouched`); assert.equal(w.units.filter((u) => u.inside).length, 3, 'the men next door stay inside');
});
test('ends, middles and corners follow from the plan', () => {
  assert.deepEqual(joined('wing', ['#=#', '..#']).map((q) => q.f), [0, 2, 3, 0]); assert.throws(() => joined('wing', ['#.#'])); assert.deepEqual(joined('phouse', ['0123']).map((q) => q.f), [0, 1, 2, 3]);
});
test('around a court every house looks to the street', () => {
  const D = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  for (const plan of [['#=#', '#.#'], ['#.#', '#=#']]) for (const t of ['row', 'dom']) { const l = joined(t, plan); assert.equal(l.length, 5); for (const q of l) { const [x, z] = D[q.face], s = q.f === 4 ? -1 : 1 /* its shops are on the back */; assert.notEqual(plan[q.j + z * s]?.[q.i + x * s], '.', `${t} ${plan.join('/')}: ${q.i},${q.j} turns its shops to the court`); } }
});
test('no segment of a city block stands on a street', () => {
  for (const m of [6, 7, 17]) { const w = world(m, 2), M = w.map; for (const b of segs(w)) for (let j = 0; j < b.d.h; j++) for (let i = 0; i < b.d.w; i++) assert.ok(!M.roadCell[(b.cz + j) * M.N + b.cx + i], `map ${m}: ${b.type} at ${b.x},${b.z}`); }
});
