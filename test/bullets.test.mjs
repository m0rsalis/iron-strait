import test from 'node:test'; import assert from 'node:assert/strict';
import { Fx } from '../src/render/fx.js'; import { HN } from '../src/sim/map.js';
test('a bullet throws up dirt on open ground and sparks only on armour', () => {
  const H = new Float32Array(HN * HN).fill(2), f = Object.assign(Object.create(Fx.prototype), { w: { H, h: (x) => (x < -50 ? -3 : 2), blds: [{ x: 20, z: 0, d: { w: 3, h: 2 } }] }, sea: {} }), veh = (armor) => ({ d: { cls: 'veh', armor } });
  assert.equal(f.meets(0, 3, 0, null), 'soil'); assert.equal(f.meets(0, 9, 0, null), 'other', 'up in the air'); assert.equal(f.meets(20, 3, 0, null), 'other', 'a wall'); assert.equal(f.meets(-60, 1, 0, null), 'other', 'water');
  assert.equal(f.meets(0, 3, 0, veh('heavy')), 'steel'); assert.equal(f.meets(0, 3, 0, veh('none')), 'other', 'a truck');
  const seen = []; Object.assign(f, { p: (k, x, y, z, vx, vy, vz, life, a, b, c, al) => seen.push([k, vy, c, al]), dirt: [.4, .3, .2] }); f.spurt(0, 0, 1, 0, false); assert.ok(seen.length >= 6); assert.ok(seen.every((q) => q[0] !== 3 && (q[1] > 0 || q[0] === 2 /* the jet grows by itself */)), 'no sparks, and all of it goes up'); assert.equal(seen.filter((q) => q[0] === 2).length, 1, 'one jet'); assert.ok(seen.length <= 7, 'the grains are shared with all smoke on the map'); for (const q of seen) assert.ok(q[2][2] / q[2][0] < .75, 'brown like the ground, not grey: ' + q[2]); const c = seen[0][2]; assert.ok(c[0] > c[1] && c[1] > c[2] && c[0] > .5, 'pale earth: ' + c);
});
