// The landscapes that are laid out by hand (alps.js and its like): nobody is shut in, nobody has an advantage, and the ways across work
import test from 'node:test'; import assert from 'node:assert/strict'; import { MAPS, OWN, generateMap, seatsOf, N, HN, HALF, fit } from '../src/sim/map.js'; import { seat } from '../src/sim/match.js'; import { onBridge } from '../src/sim/lay.js'; import { tiles } from '../src/render/size.js';
const L = MAPS.filter((m) => OWN[m.lay]).map((d) => [d, generateMap(d)]), cell = (v) => Math.floor((v + HALF) / 4), at = (x, z) => cell(z) * N + cell(x);
const flood = (g, from, ok) => { const seen = new Uint8Array(N * N), q = [from]; seen[from] = 1; while (q.length) { const i = q.pop(); for (const d of [1, -1, N, -N]) if (!seen[i + d] && ok(g.block[i + d])) { seen[i + d] = 1; q.push(i + d); } } return seen; };

test('there are some, and a tank gets from every base to every other, to all supplies and to every derrick', () => {
  assert.ok(L.length >= 2); for (const [d, g] of L) { fit(g.N); const seen = flood(g, at(g.starts[0].x, g.starts[0].z), (b) => b === 0); for (const p of [...g.starts, ...g.nodes]) assert.ok(seen[at(p.x, p.z)], `${d.id}: ${p.x},${p.z}`); for (const b of g.neutral) { let n = 0; for (let x = -1; x < 5; x++) for (let z = -1; z < 5; z++) n += seen[(b.cz + z) * N + b.cx + x]; assert.ok(n, `${d.id}: ${b.t} at ${b.cx},${b.cz}`); } }
});

test('open ground that no tank can reach is closed, so that nothing is sent there or built there', () => { for (const [d, g] of L) { fit(g.N); const seen = flood(g, at(g.starts[0].x, g.starts[0].z), (b) => b !== 1); let bad = 0; for (let i = 0; i < N * N; i++) if (g.block[i] === 0 && !seen[i]) bad++; assert.equal(bad, 0, d.id); } });

test('both halves are the same land', () => {
  for (const [d, g] of L) { fit(g.N); let far = 0, diff = 0; for (let k = 0; k < HN * HN; k++) far = Math.max(far, Math.abs(g.H[k] - g.H[HN * HN - 1 - k])); for (let i = 0; i < N * N; i++) if ((g.block[i] === 1) !== (g.block[N * N - 1 - i] === 1)) diff++; assert.ok(diff < N * N * .02, `${d.id}: ${diff} cells differ, ${far.toFixed(1)} m`);
    for (const l of [g.starts, g.nodes]) for (const p of l) assert.ok(l.some((q) => Math.hypot(q.x + p.x, q.z + p.z) < 5), `${d.id}: nothing opposite ${p.x},${p.z}`); }
});

test('bridges carry a tank from end to end, and beside them is water or a drop', () => {
  let n = 0; for (const [d, g] of L) for (const b of g.bridges) { fit(g.N); n++; let side = 0; for (let a = -b.len / 2; a <= b.len / 2; a += 2) { assert.equal(g.block[at(b.x + b.ux * a, b.z + b.uz * a)], 0, `${d.id}: ${a} m along the bridge`); assert.deepEqual(onBridge(b, b.x + b.ux * a, b.z + b.uz * a).map((v) => Math.round(v) + 0), [Math.round(a) + 0, 0]); for (const s of [-1, 1]) side += g.block[at(b.x + b.ux * a + b.uz * s * (b.w / 2 + 6), b.z + b.uz * a - b.ux * s * (b.w / 2 + 6))] ? 1 : 0; } assert.ok(side >= 2, `${d.id}: only ${side} blocked places beside the bridge`); } assert.ok(n >= 2);
});

test('two or three teams get bases next to each other', () => {
  for (const [d, g] of L) { fit(g.N); const n = seatsOf(d), S = g.starts, D = (a, b) => Math.hypot(S[a].x - S[b].x, S[a].z - S[b].z); assert.equal(S.length, n); for (const t of [2, 3]) { if (n % t || n === t) continue; /* with one base for each there are no allies */ const teams = Array.from({ length: n }, (_, i) => i % t), s = seat(S, teams, () => .5); for (let i = 0; i < n; i++) { const own = Math.min(...teams.flatMap((q, j) => (j !== i && q === teams[i] ? [D(s[i], s[j])] : []))), near = S.map((_, k) => k).filter((k) => k !== s[i]).map((k) => D(s[i], k)).sort((a, b) => a - b); assert.ok(own <= near[Math.min(2, near.length - 1)] + 1, `${d.id}, ${t} teams: an ally ${own | 0} m away, neighbours at ${near.map((v) => v | 0)}`); } } }
});

test('the ground of every map can be cut into whole tiles, or it is not drawn at all', () => {
  for (const d of MAPS) { const n = 2 * (d.size || 144), c = tiles(n); assert.ok(c && Number.isInteger(n / c), `${d.id}: ${n} squares`); assert.ok(n / c <= 40, `${d.id}: tiles of ${n / c}`); }
});
