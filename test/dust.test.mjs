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
import { G } from '../src/render/globals.js';
const bright = (c) => c[0] * .3 + c[1] * .59 + c[2] * .11;
test('what hangs over a crater is the ground: pale and sand-coloured in the desert, dark in the rain', () => {
  const old = (theme, wet, dirt) => { const w = G.uWet.value; G.uWet.value = wet; try { return Fx.prototype.stuff.call({ dirt, theme }, 'how'); } finally { G.uWet.value = w; } };
  const [y, sand] = old('desert', 0, LOOK.desert.dirt), [, wet] = old('desert', 1, LOOK.desert.dirt); assert.ok(bright(sand) > bright(y) * 1.8, 'no paler than when young'); assert.ok(bright(sand) > bright(wet) * 1.25, 'as dark as in the rain');
  const d = LOOK.desert.dirt, k = sand[1] / sand[0] / (d[1] / d[0]); assert.ok(k > .82 && k < .92, `green against red ${k.toFixed(2)} of the sand's`); // measured on screen: .86 comes out in the hue of the sand, for the light in a cloud is greyer than on the ground. 1 would be olive, .8 brick
});
test('a missile among soldiers or into open ground throws up earth; on a tank or a wall it goes off as a warhead, in the air it burns, and over water it raises a column', () => {
  const hit = (t, w = 'atgm', wet = false) => { const did = []; Fx.prototype.event.call({ seen: () => true, wet: () => wet, w: { h: () => 1, ents: new Map(t ? [[7, t]] : []) }, fire: () => did.push('fire'), housed: () => t?.kind === 'b', strike: (o, s, heat) => did.push(heat ? 'warhead' : 'shot'), shell: () => did.push('earth'), plume: () => did.push('water') }, { t: 'hit', x: 0, y: 1, z: 0, w, id: t ? 7 : 0 }); return did.join(); };
  assert.equal(hit({ d: { cls: 'inf' } }), 'earth'); assert.equal(hit(null), 'earth'); assert.equal(hit({ d: { cls: 'veh' } }), 'warhead'); assert.equal(hit({ kind: 'b', d: {} }), 'warhead', 'a building'); assert.equal(hit({ alt: 13, d: { cls: 'air' } }, 'sam'), 'fire', 'an aircraft'); assert.equal(hit({ d: { cls: 'ship' } }), 'fire', 'a ship'); assert.equal(hit(null, 'sam'), 'fire', 'high in the air'); assert.equal(hit(null, 'atgm', true), 'water');
});
import { gather, NG } from '../src/render/lit.js'; import { Lights } from '../src/render/lights.js';
test('the flash of a gun is fierce at its source and dies away quickly; a lamp lights its pool evenly', () => {
  const ray = (w) => { const s = gather(new Float32Array(NG * NG * 3), [0, 1, 0, 10], [1, 1, 1, 0], [0, -1, 0, w], 1, -12, -12, .5), r = []; for (let d = 0; d < 22; d++) r.push(s[(24 * NG + 24 + d) * 3]); return r; }, lamp = ray(-1), gun = ray(-2);
  for (let i = 1; i < gun.length; i++) assert.ok(gun[i] <= gun[i - 1], 'brighter again further out'); assert.ok(gun[0] > lamp[0] * .8, `weak at the source: ${gun[0]} against ${lamp[0]}`); assert.ok(gun[10] < gun[0] * .3, `half way out still ${(gun[10] / gun[0]).toFixed(2)} of the middle`); assert.ok(lamp[10] > lamp[0] * .5, 'the lamp lost its pool'); assert.equal(gun[21], 0);
});
test('only flashes get that falloff, and the ground is lit by the same rule as the smoke', () => {
  const l = new Lights({ add() {} }, { units: [], blds: [] }, { inView: () => true }, 0), cam = { matrixWorld: { elements: [] }, projectionMatrixInverse: {} }; l.inv.value.multiplyMatrices = () => {}; l.flash(0, 0, 0, 20, [1, 1, 1], 5, .2); l.update(.01, cam, [{ x: 5, y: 0, z: 5, s: 1, t: 9 }]);
  assert.equal(l.n, 2); assert.equal(l.at[2].array[3], -2, 'the flash'); assert.equal(l.at[2].array[7], -1, 'the fire'); assert.match(l.me.material.fragmentShader, /vD\.w < -1\.5\) f \*= 1\.50 \/ \(1\. \+ 14\.00 \* d2 \/ R2\)/);
});
