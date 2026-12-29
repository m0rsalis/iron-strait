import test from 'node:test'; import assert from 'node:assert/strict'; import { BUILDINGS } from '../src/sim/data.js'; import { fires, remains, spill, REACH } from '../src/render/ruin.js'; import { model, walls } from '../src/render/models.js';
const all = Object.entries(BUILDINGS).filter(([, d]) => !d.minor && !d.neutral);
test('a fire on a ruin is as large as a fire, whatever burns', () => { assert.ok(all.length > 12); for (const [n, d] of all) for (let k = 0; k < 40; k++) { const l = fires(d); assert.ok(l.length >= 2 && l.length <= 9, n); for (const f of l) { assert.ok(f.s > .3 && f.s <= (d.strip ? 1.06 : 1.5), `${n}: ${f.s}`); assert.ok(f.t > 5 && f.t <= 40, n); assert.ok(Math.abs(f.x) <= d.w * 2 && Math.abs(f.z) <= d.h * 2, `${n}: beside the ruin`); } } });
test('a runway leaves broken pavement with holes on its slope, other buildings leave rubble', () => {
  const g = { gx: .02, gz: .06 }, of = (t, turned = 0) => { const d = BUILDINGS[t]; return remains({ id: 7, x: 20, y: 3, z: -30, w: turned ? d.h : d.w, h: turned ? d.w : d.h, f: 0, q: 1, strip: !!d.strip, tar: 1, g }); };
  for (const turned of [0, 1]) { const a = of('runway', turned), d = BUILDINGS.runway, full = Math.round(d.w * 4 / 3.5) * Math.round(d.h * 4 / 3.5), W = (turned ? d.h : d.w) * 2, H = (turned ? d.w : d.h) * 2;
    assert.ok(a.slabs.length > full * .35 && a.slabs.length < full * .92, `${a.slabs.length} of ${full}`); assert.deepEqual(of('runway', turned), a, 'both players see the same');
    for (const s of a.slabs) { assert.ok(Math.abs(s[0] - 20) < W && Math.abs(s[2] + 30) < H, `beside the runway: ${s[0]}, ${s[2]}`); const up = s[1] - (3 + g.gx * (s[0] - 20) + g.gz * (s[2] + 30)); assert.ok(up > -.1 && up < .35, `${up} over the ground`); }
    assert.ok(a.heaps.length && a.heaps.every((h) => h[5] < .4), 'no high rubble on a runway'); }
  for (const t of ['hq', 'hangar', 'airport']) { assert.equal(of(t).slabs.length, 0, t); assert.ok(of(t).heaps.length > 0 && of(t).heaps.every((h) => h[5] > .6), t); }
});
test('a house loses more of its walls the worse it is hit, and what lies there stays where it is', () => {
  const plan = [-5, -3, 5, 3]; let most = 0; for (let id = 1; id < 60; id++) { assert.deepEqual(spill(plan, 0, id), []); assert.deepEqual(spill(plan, .1, id), [], 'a scratch'); let last = []; for (const d of [.15, .25, .35, .5, .64]) { const l = spill(plan, d, id), has = new Set(l.map(String)); for (const h of last) assert.ok(has.has(String(h)), 'a heap has moved'); last = l; } assert.ok(last.length > 6, `only ${last.length} heaps round a wreck`); most = Math.max(most, last.length); assert.deepEqual(spill(plan, .64, id), last, 'both players see the same'); }
  assert.ok(most < 20); const few = Array.from({ length: 60 }, (_, i) => spill(plan, .2, i + 1).length).reduce((a, b) => a + b), many = Array.from({ length: 60 }, (_, i) => spill(plan, .6, i + 1).length).reduce((a, b) => a + b); assert.ok(few > 0 && few < many * .5, `${few} and ${many}`);
});
test('rubble lies outside the wall it came from, and no further than the piece of landscape that is drawn anew', () => {
  const house = walls('house', 0), P = model('spill', house.stuff).parts[0].geo.attributes.position, [x0, z0, x1, z1] = house.plan; assert.ok(x0 < -2 && x1 > 2 && z0 < -2 && z1 > 2, String(house.plan)); let out = 0, all = 0, far = 0;
  for (let id = 1; id < 40; id++) for (const [x, z, q, l] of spill(house.plan, .6, id)) for (let i = 0; i < P.count; i += 7) { const c = Math.cos(q), s = Math.sin(q), X = x + (P.getX(i) * c + P.getZ(i) * s) * l, Z = z + (P.getZ(i) * c - P.getX(i) * s) * l, d = Math.max(x0 - X, X - x1, z0 - Z, Z - z1); all++; if (d > -.25) out++; far = Math.max(far, d); }
  assert.ok(all > 1e4); assert.ok(out / all > .85, `only ${(out / all).toFixed(2)} outside`); assert.ok(far > 2 && far < REACH, `reaches ${far.toFixed(1)} m`);
});
