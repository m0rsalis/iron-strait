// Lamps mirrored in the water: the bright spot has to lie where a real mirror would show it, and a wood on the way hides it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { spot, Glints, shine, FAINT } from '../src/render/glints.js';
import { CAM_DIR } from '../src/render/globals.js';
import { N } from '../src/sim/map.js'; import { cellOf } from '../src/sim/world.js';

test('the spot is where the angle to the lamp equals the angle to the eye', () => {
  for (const [x, y, z] of [[0, 8, 0], [40, 3, -20], [-60, 14, 33]]) { const [a, b] = spot(x, y, z), L = new THREE.Vector3(x - a, y - .32, z - b).normalize(), h = L.add(CAM_DIR).normalize(); assert.ok(h.y > .99999, `${h.y}`); }
});
test('a wood between lamp and water takes most of the light, open ground none', () => {
  const g = Object.create(Glints.prototype); g.w = { block: new Uint8Array(N * N) }; assert.equal(g.free(0, 0, 20, 20), 1); for (let t = 4; t < 18; t++) g.w.block[cellOf(t) * N + cellOf(t)] = 2; assert.ok(g.free(0, 0, 20, 20) < .25);
});
test('only lamps that hang near water are mirrored, and beams never', () => {
  const g = Object.create(Glints.prototype), arr = () => ({ array: new Float32Array(64), clearUpdateRanges() {}, addUpdateRange() {} }); Object.assign(g, { w: { block: new Uint8Array(N * N) }, at: [arr(), arr()], g: {}, me: {} }); g.wet = (x) => x > 0;
  const lamps = { n: 3, at: [new Float32Array([5, 6, 5, 9, -90, 6, 5, 9, 5, 6, 5, 9]), new Float32Array([1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0]), new Float32Array([0, -1, 0, -1, 0, -1, 0, -1, 1, 0, 0, .9])].map((array) => ({ array })) }; g.update(lamps); assert.equal(g.n, 1); assert.equal(g.at[0].array[0], 5);
});
test('a lamp too dim to see on the water costs nothing, a bright one shines in full, and dusk brings them in without a jump', () => {
  assert.equal(shine(FAINT), 0); assert.equal(shine(.3), 1); for (let c = 0, l = 0; c < 1; c += .001) { const v = shine(c); assert.ok(v >= l && v - l < .02, `${c}`); l = v; }
  const g = Object.create(Glints.prototype), arr = () => ({ array: new Float32Array(64), clearUpdateRanges() {}, addUpdateRange() {} }); Object.assign(g, { w: { block: new Uint8Array(N * N) }, at: [arr(), arr()], g: {}, me: {} }); g.wet = () => true;
  const lamps = { n: 2, at: [new Float32Array([5, 6, 5, 9, 9, 6, 5, 9]), new Float32Array([.06, .05, .03, 0, .9, .6, .3, 0]), new Float32Array([0, -1, 0, -1, 0, -1, 0, -1])].map((array) => ({ array })) }; g.update(lamps); assert.equal(g.n, 1); assert.equal(g.at[0].array[0], 9); assert.ok(Math.abs(g.at[1].array[0] - .9) < 1e-6);
});
