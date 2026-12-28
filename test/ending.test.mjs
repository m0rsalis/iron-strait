// The end of a match has a picture for every army, won and lost; and the ground gives off what it is made of.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { NATIONS } from '../src/sim/data.js'; import { Fx } from '../src/render/fx.js';
test('every army has its two pictures', () => { let n = 0; for (const f of [0, 1]) NATIONS[f].forEach((_, i) => { for (const k of ['win', 'loss']) { const b = readFileSync(new URL(`../public/end/${k}${f + 2 * i}.webp`, import.meta.url)); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); assert.ok(b.length > 20000 && b.length < 400000, `${k}${f + 2 * i}: ${b.length}`); n++; } }); assert.equal(n, 16); });
test('sand gives off more dust than grass, a road more than a field, wet earth hardly any, snow is white', () => {
  const road = new Float32Array(289 * 289), at = (theme, wet, snow, r = 0) => { road.fill(r); return Fx.prototype.under.call({ w: { map: { road } }, dirt: [.3, .24, .16], theme }, 0, 0, wet, snow); };
  assert.ok(at('desert', 0, false)[0] > at('clear', 0, false)[0] * 2); assert.ok(at('clear', 0, false, 1)[0] > at('clear', 0, false)[0] * 2); assert.ok(at('rain', 1, false, 1)[0] < .35); const s = at('winter', 0, true)[1], d = at('desert', 0, false)[1]; assert.ok(Math.min(...s) > .9); assert.ok(d[0] > d[2] * 1.3, 'the colour of the earth');
});
