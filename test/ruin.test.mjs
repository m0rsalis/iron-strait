import test from 'node:test'; import assert from 'node:assert/strict'; import { BUILDINGS } from '../src/sim/data.js'; import { fires, remains } from '../src/render/ruin.js';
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
