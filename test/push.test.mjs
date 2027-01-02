// Blasts and rotors press on trees and grass: see src/render/push.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Push, front, quick, wash, SPAN, STEP, KNOTS } from '../src/render/push.js'; import { G } from '../src/render/globals.js';
const at = (P, x, z) => { const m = KNOTS - 1, i = ((Math.floor(z / STEP) & m) * KNOTS + (Math.floor(x / STEP) & m)) * 4; return [P.a[i], P.a[i + 1]]; };
test('the front of a blast reaches near trees first, throws them away from it, lets them swing back and settle', () => {
  const first = (r) => { for (let t = 0; t < 3; t += .01) if (front(4, r, t) > .05) return t; return 99; };
  assert.ok(first(6) < first(18), 'near before far'); assert.equal(front(4, 18, .1), 0, 'nothing before it arrives');
  const l = Array.from({ length: 300 }, (_, i) => front(4, 8, i * .01)); assert.ok(Math.max(...l) > 2, 'a howitzer shell is felt'); assert.ok(Math.min(...l) < -.3, 'they swing back past upright');
  assert.ok(Math.abs(front(4, 8, 3.4)) < .1, 'and come to rest'); assert.ok(Math.max(...l) > 2 * Math.max(...l.map((_, i) => front(4, 24, i * .01))), 'weaker farther off');
});
test('a rotor presses outwards round the hub, less the higher it is', () => {
  assert.equal(wash(0, 8, 8), 0); assert.ok(wash(8, 8, 8) > 2); assert.ok(wash(8, 8, 8) > wash(8, 8, 18)); assert.equal(wash(8, 8, 26), 0); assert.equal(wash(25, 8, 8), 0);
});
test('the map presses away from the middle, also where the world has negative places, and goes quiet again', () => {
  for (const [x, z] of [[0, 0], [-141, 97], [SPAN * .9, -SPAN * 1.2]]) {
    const P = new Push(); P.update(1 / 60, []); assert.equal(G.uPushOn.value, 0, 'costs nothing while all is quiet'); P.hit(x, z, 4); for (let i = 0; i < 18; i++) P.update(1 / 60, []); assert.equal(G.uPushOn.value, 1);
    assert.ok(at(P, x + 8, z)[0] > .5 && at(P, x - 8, z)[0] < -.5 && at(P, x, z + 8)[1] > .5 && at(P, x, z - 8)[1] < -.5, 'at ' + x + ', ' + z); for (let i = 0; i < 400; i++) P.update(1 / 60, []); assert.equal(G.uPushOn.value, 0);
    for (let i = 0; i < 60; i++) P.update(1 / 60, [[x, z, 8, 10]]); assert.ok(at(P, x + 8, z)[0] > .8 && at(P, x - 8, z)[0] < -.8); for (let i = 0; i < 200; i++) P.update(1 / 60, []); assert.equal(G.uPushOn.value, 0); assert.ok(P.a.every((v) => Math.abs(v) < 6));
  }
});
test('the kept landscape and the trees drawn live both look it up', () => {
  const r = (f) => readFileSync(new URL('../src/render/' + f, import.meta.url), 'utf8'); assert.match(r('plate.js'), /pushAt\(w\.xz\)/); assert.match(r('terrain.js'), /uPlate < \.5\) sway \+= pushAt/); assert.match(r('fx.js'), /this\.push\.update\(dt, l, /);
});
test('a blast that nobody can see bends no grass', () => {
  const P = new Push(), far = { x: 0, z: 0, r: 100 }; P.hit(400, 0, 4); P.update(1 / 60, [], far); assert.equal(G.uPushOn.value, 0); P.hit(20, 0, 4); for (let i = 0; i < 18; i++) P.update(1 / 60, [], far); assert.equal(G.uPushOn.value, 1); assert.ok(at(P, 28, 0)[0] > .5);
  const Q = new Push(); Q.hit(160, 160, 4); Q.update(1 / 60, []); Q.hit(20, 0, 4); for (let i = 0; i < 18; i++) Q.update(1 / 60, []); for (let x = -90; x < 90; x += 7) assert.deepEqual(at(P, x, 5), at(Q, x, 5), 'on view nothing changes'); /* one 400 m away would fall on the same knots, which was wrong before */
});
test('the tables say what the formula says', () => { for (let r = 0; r < 60; r += .7) for (let t = 0; t < 3.6; t += .05) assert.ok(Math.abs(quick(6, r, t, .3) - front(6, r, t, .3)) < .01, r + ' ' + t); });
