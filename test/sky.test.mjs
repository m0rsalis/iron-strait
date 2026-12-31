// The light that changes during a match: no jumps, no sudden brightness on the way into the night, and the light of the map itself is left alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sky, phase, TIMES, LEAD, DARK, FALL, shower, storm, CALM } from '../src/render/sky.js';
import { GRADE } from '../src/render/post.js';
import { LOOK, otherLook } from '../src/render/engine.js';
import { G } from '../src/render/globals.js';

const all = Object.entries(LOOK).map(([n, L]) => [n, new Sky(L, otherLook(n, L, false), n)]);
const lum = (S) => { const o = S.now; return (o.int * (o.col.r * .3 + o.col.g * .59 + o.col.b * .11) * .45 / Math.PI + o.env * .5) * o.exp; };
test('the clock runs round without a jump', () => {
  const T = TIMES.reduce((a, b) => a + b); let min = 1, max = 0; for (let t = 0; t < T * 2; t += .5) { const a = phase(t), b = phase(t + .5); assert.ok(Math.abs(a - b) < .5 / Math.min(TIMES[1], TIMES[3]) + 1e-9, `jump at ${t}`); min = Math.min(min, a); max = Math.max(max, a); } assert.equal(min, 0); assert.equal(max, 1); assert.equal(phase(0), 0); assert.ok(TIMES[0] - LEAD > 180, 'a match begins in the light of its map');
});
test('the light of the map is exactly the one the landscape was drawn in', () => { for (const [n, S] of all) { S.wet = S.rain0; S.update(0); assert.equal(S.moves, false, n); for (const v of [...S.sunK.toArray(), S.ambK.x]) assert.ok(Math.abs(v - 1) < 1e-6, `${n} ${v}`); assert.ok(Math.abs(S.now.exp - LOOK[n].exp) < 1e-9 && Math.abs(S.now.env - LOOK[n].env) < 1e-9, n); } });
test('it gets darker evenly towards the night, on every map', () => {
  for (const [n, S] of all) { let last = null, top = 0; S.wet = S.rain0; for (let i = 0; i <= 400; i++) { S.force = S.dark ? 1 - i / 400 : i / 400; S.update(0); const l = lum(S); assert.ok(Number.isFinite(l) && l > 0, n); if (last !== null) { assert.ok(Math.abs(l - last) / last < .03, `${n}: a jump at ${i / 400}`); if (i / 400 < .66) assert.ok(l < last * 1.002, `${n}: brighter at ${i / 400}: ${last} ${l}`); } last = l; top = Math.max(top, l); } assert.ok(last < top * .62, `${n}: a night is dark (${(last / top).toFixed(2)})`); delete S.force; }
});
test('the windows change once in the evening and once in the morning', () => { for (const [n, S] of all) { let c = 0; S.update(0); for (let t = 0; t < TIMES.reduce((a, b) => a + b); t += 1) if (S.update(t)) c++; assert.equal(c, 2, n); } S0(); function S0() { const S = all[0][1]; S.force = DARK + .01; S.update(0); assert.ok(S.lit); S.force = DARK - .03; assert.equal(S.update(0), false, 'no flicker at the turning point'); delete S.force; } });
test('showers come and go: every map has its own limits, a match begins in the weather of its map, and all players see the same', () => {
  for (const n of Object.keys(LOOK)) { assert.ok(FALL[n], n); const [a, b] = FALL[n]; for (const k of [0, 1, 7, 42]) { let lo = 9, hi = -9, last = shower(n, 0, k, a); assert.equal(last, a); for (let t = 1; t < 2400; t++) { const v = shower(n, t, k, a); assert.ok(v >= a - 1e-9 && v <= b + 1e-9, `${n} ${v}`); assert.ok(Math.abs(v - last) < .05, `${n}: a jump at ${t}`); last = v; lo = Math.min(lo, v); hi = Math.max(hi, v); } assert.ok(hi - lo > (b - a) * .7, `${n} ${k}: the weather changes (${lo.toFixed(2)} ${hi.toFixed(2)})`); } }
  assert.equal(shower('summer', 500, 3, .35), shower('summer', 500, 3, .35)); assert.notEqual(shower('summer', 500, 3, .35), shower('summer', 500, 4, .35));
});
test('sandstorms: only in the desert, never at the start, rare, without a jump, and the same for everybody', () => {
  for (const n of Object.keys(LOOK)) if (n !== 'desert') for (let t = 0; t < 3000; t += 50) { const s = storm(n, t, 4); assert.equal(s, storm(n, 0, 1), n); /* some dust may hang in the air, but always the same and too little to take light */ if (n === 'dust' || n === 'steppe') assert.ok(s > 0 && s <= CALM, n); else assert.equal(s, 0, n); } let full = 0, any = 0, all = 0;
  for (let k = 0; k < 97; k++) { let last = storm('desert', 0, k); assert.equal(last, CALM); for (let t = 1; t < 2400; t++) { const v = storm('desert', t, k); assert.ok(v >= CALM && v <= 1 && Math.abs(v - last) < .06, `jump at ${t} in ${k}`); last = v; all++; if (v > .4) any++; if (v > .85) full++; } assert.equal(storm('desert', 777, k), storm('desert', 777, k)); }
  assert.ok(any / all > .08 && any / all < .35, `${any / all}`); assert.ok(full / all > .01 && full / all < .15, `${full / all}`);
});
test('heavier clouds take the sun, not the colour of the map', () => { for (const [n, S] of all) { S.force = 0; S.wet = FALL[n][0]; S.update(0); const a = S.now.int, c = S.now.col.getHex(); S.wet = FALL[n][1]; S.update(0); assert.ok(S.now.int < a && S.now.int > a * .3, n); assert.equal(S.now.col.getHex(), c); assert.ok(S.sunK.x > 0); delete S.force; delete S.wet; } });
test('the very first moment of a match already has its light: no black screen', () => { for (const n of Object.keys(LOOK)) { const L = LOOK[n], S = new Sky(L, otherLook(n, L, false), n, 5); GRADE.exp_.value = 0; GRADE.sat.value = 0; S.update(0); assert.ok(Math.abs(GRADE.exp_.value - L.exp) < 1e-9, `${n} ${GRADE.exp_.value}`); assert.ok(Math.abs(GRADE.sat.value - L.sat) < 1e-9, n); } });
test('rain at night does not turn the night black, and water never lies there without a shine once the last light is gone', () => {
  for (const [n, S] of all) { const night = (x) => S.fill({}, 1, x), dry = night(0), wet = night(.8); assert.ok(wet.env > dry.env * 1.2, `${n}: clouds give nothing back, ${wet.env} ${dry.env}`); assert.ok(wet.int > dry.int * .6, `${n}: the moon is gone`); const day = S.fill({}, 0, .8), clear = S.fill({}, 0, 0); assert.ok(day.env < clear.env && day.int < clear.int * .6, n + ': rain by day has to be grey'); }
  const S = new Sky(LOOK.harvest, otherLook('harvest', LOOK.harvest, false), 'harvest'), at = (k) => { S.force = k; S.wet = 0; S.update(0); S.set(false); return G.uSeaN.value; }; assert.equal(at(0), 0); assert.ok(at(.65) > .3); assert.equal(at(.85), 1); assert.equal(at(1), 1);
});
test('it gets darker until deep night and never darker than that: the moon is up before the sky has gone black', () => {
  for (const [n, S] of all) { S.wet = S.rain0; const v = []; for (let e = 0; e <= 1.0001; e += .05) { S.force = S.dark ? 1 - e : e; S.update(0); v.push(lum(S)); } for (let i = 1; i < v.length; i++) assert.ok(v[i] < v[i - 1] * 1.02, `${n}: brighter again at ${(i * .05).toFixed(2)}, ${v[i - 1].toFixed(2)} to ${v[i].toFixed(2)}`); assert.ok(Math.min(...v) > v[20] * .985, `${n}: ${Math.min(...v).toFixed(2)} before a night of ${v[20].toFixed(2)}`); assert.ok(v[20] > .68, `${n}: a night of ${v[20].toFixed(2)}`); S.force = S.wet = undefined; }
});
test('night comes to the towns too: their lamps light the streets, so the sky does not have to', () => {
  for (const n of ['summer', 'dusk', 'evening']) { const S = new Sky(LOOK[n], otherLook(n, LOOK[n], true), n), at = (k) => { S.wet = S.rain0; S.force = k; S.update(0); return lum(S); }, day = at(0); assert.ok(at(.8) < day * .7, `${n}: ${at(.8).toFixed(2)} of ${day.toFixed(2)} left in the evening`); assert.ok(at(1) < day * .58 && at(1) > .68, `${n}: a night of ${at(1).toFixed(2)}`); }
});
