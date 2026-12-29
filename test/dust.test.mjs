// Puffs of dust may be paler or darker than one another, never of another hue
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { pale } from '../src/render/fx.js';
test('a puff keeps its hue whatever its brightness', () => {
  const c = [.6, .5, .4], seen = new Set(); for (let i = 0; i < 50; i++) { const p = pale(c); assert.ok(Math.abs(p[0] / p[1] - 1.2) < 1e-9 && Math.abs(p[2] / p[1] - .8) < 1e-9, 'hue moved: ' + p); seen.add(p[0].toFixed(3)); } assert.ok(seen.size > 10, 'all puffs alike');
});
test('no effect rolls dice for each colour channel on its own', () => {
  const dir = new URL('../src/render/', import.meta.url), bad = /map\(\(?\w+\)? => [^)]*\b(R|Math\.random)\(\)/; assert.match('C0.map((q) => q * (.8 + R() * .3))', bad);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) { const m = readFileSync(new URL(f, dir), 'utf8').match(bad); assert.ok(!m, f + ': ' + m?.[0]); }
});
import { soak } from '../src/render/fx.js'; import { boost } from '../src/render/lit.js'; import { LOOK } from '../src/render/engine.js';
test('a downpour turns dust into dark grey spray and leaves drier maps alone', () => {
  const c = [.45, .38, .27], w = soak(c, 1), warm = (q) => q[0] / q[2]; assert.deepEqual(soak(c, .78), c); assert.ok(w[1] < c[1] * .75 && warm(w) < 1.1 && warm(c) > 1.5, String(w));
});
test('a rainy day is lit as a day: smoke gets no extra light of the night, lamps burn at part of their strength', () => {
  const L = LOOK.rain; assert.ok(boost(L.night, L.amb[1]) < .1, 'boost ' + boost(L.night, L.amb[1])); assert.ok(L.night > .55 && L.night < .8, 'night ' + L.night); assert.ok(boost(LOOK.night.night, LOOK.night.amb[1]) > 5);
});
test('dusk is darker than a rainy day and not yet night', () => { assert.ok(LOOK.dusk.night > LOOK.rain.night && LOOK.dusk.night < .85, 'night ' + LOOK.dusk.night); });
import { Fx } from '../src/render/fx.js';
test('a tank that turns on the spot ploughs the ground at the four ends of its tracks, thrown the way they slide; one that rolls or rests does not', () => {
  const go = (yw, spd, secs = 1, h = 2) => { const out = [], scars = [], f = { w: { h: () => h }, dirt: [.3, .25, .2], under: () => [1, [.5, .4, .3]], stamp: (...a) => scars.push(a), p: (...a) => out.push(a) }, s = { x: 0, z: 0, hd: 0, sw: { yw } }; for (let t = 0; t < secs; t += .05) { s.hd += yw * .05; Fx.prototype.grind.call(f, { spd }, s); } return { out, scars, hd: s.hd }; };
  for (const yw of [1.2, -1.2]) { const { out, scars } = go(yw, 0); assert.ok(out.length > 60, `only ${out.length} pieces`); assert.ok(scars.length >= 16 && scars.length % 4 === 0, scars.length + ' scars'); for (const a of [...out, ...scars]) assert.ok(a.every((v) => Array.isArray(v) || Number.isFinite(v)), 'not a number');
    // a turn to the left moves the front to the left: hd grows from +z towards +x
    let right = 0; for (const [, x, , z, vx, , vz] of out) right += Math.sign((vx * z - vz * x) * yw); assert.ok(right > out.length * .8, `${right} of ${out.length} fly the way the track slides`);
    for (const [x, z, , , l] of scars) { const r = Math.hypot(x, z); assert.ok(r > 3 && r < 4 && l < 1.5, `scar at ${r.toFixed(1)} m, ${l.toFixed(1)} long`); } }
  assert.equal(go(0, 0).out.length, 0, 'at rest'); assert.equal(go(1.2, 6).out.length, 0, 'rolling'); assert.equal(go(1.2, 0, 1, .2).out.length, 0, 'under water');
});
