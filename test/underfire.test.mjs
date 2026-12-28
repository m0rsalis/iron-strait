// How a firefight looks: men come down behind the weapon between bursts, and by day their shots do not light up the field
import test from 'node:test'; import assert from 'node:assert/strict'; import { act } from '../src/render/body.js'; import { K } from '../src/render/man.js'; import { Lights } from '../src/render/lights.js';

const lit = (night, r, i) => { const o = { flashes: [], night, exp: 1 }; Lights.prototype.flash.call(o, 0, 1, 0, r, [1, 1, 1], i, .1); return o.flashes[0].i / i; };
test('a rifle hardly lights the ground by day and fully at night, a big blast shows at any hour', () => {
  assert.ok(lit(.1, 8, 2) < .2, 'rifle by day: ' + lit(.1, 8, 2)); assert.equal(lit(1, 8, 2), 1); assert.ok(lit(.1, 34, 7) > .65 && lit(.1, 34, 7) < .8); assert.ok(lit(.1, 17, 4) > lit(.1, 8, 2));
});
test('a kneeling or standing man comes down after his burst and is up again when he fires', () => {
  for (const pst of [0, 1]) {
    const foe = { x: 0, z: 20, y: 0, d: { cls: 'inf' } }, w = { time: 5, ents: new Map([[2, foe]]) }, e = { id: 1, type: 'rifle', x: 0, z: 0, y: 0, tgt: 2, cd: [1.5], sup: 0, pst, order: {} }, s = { ph: 0, shot: 0, kick: 0, rest: new Float32Array(64), last: null };
    let first = null, low = 9, end = 0; for (let f = 0; f < 30 * 6; f++) { const c = (f / 30) % 1.5; if (c < 1 / 60) s.shot = 0; e.cd[0] = 1.5 - c; w.time += 1 / 30; const o = act(e, s, w, 1 / 30, 0, 'rifle', false); if (f > 90) { const y = o[K.hy]; low = Math.min(low, y); if (e.cd[0] < .06) end = y; if (c < 1 / 60) first ??= y; } }
    assert.ok(end - low > .08, 'comes down by ' + (end - low).toFixed(3)); assert.ok(Math.abs(end - first) < .03, 'up when he fires');
  }
});
