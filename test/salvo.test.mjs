// Many blasts at once must not hide the fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fx } from '../src/render/fx.js';
import { G } from '../src/render/globals.js';
const P = Fx.prototype, at = (f, t, x) => { G.uTime.value = t; return P.room(P.press.call(f, x, 0, 4)); };
test('the first shell of a salvo is whole, the rest stand back and clear early', () => {
  const f = {}, l = [0, .1, .2, .3, .4].map((t, i) => at(f, 100 + t, i * 6)); assert.equal(l[0].size, 1); for (let i = 1; i < 5; i++) assert.ok(l[i].size < l[i - 1].size && l[i].clear > l[i - 1].clear, 'shell ' + i);
  assert.ok(l.reduce((a, q) => a + q.size ** 2, 0) < 3, 'all five cover ' + l.reduce((a, q) => a + q.size ** 2, 0).toFixed(2) + ' times what one does'); assert.ok(l.every((q) => q.size >= .46 && q.clear <= 1));
});
test('a blast far away, or long after, is whole again', () => { const f = {}; for (let i = 0; i < 6; i++) at(f, 200 + i * .1, 0); assert.equal(at(f, 201, 60).size, 1); assert.equal(at(f, 212, 0).size, 1); });
