// The motion table must take any point of a moved object back to where it was a frame ago.
import test from 'node:test';
import assert from 'node:assert';
import * as THREE from 'three';
import { Motion } from '../src/render/post.js';
const M = (x, y, z, ry, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1.3, 1.3, 1.3));
const back = (t, a, p) => { const o = (a - 2) * 12, r = (k) => t.data[o + k * 4] * p.x + t.data[o + k * 4 + 1] * p.y + t.data[o + k * 4 + 2] * p.z + t.data[o + k * 4 + 3]; return new THREE.Vector3(r(0), r(1), r(2)); };
test('takes points back', () => { const t = new Motion(8), a = M(-200, 3, 170, 1), b = M(-199.6, 3.02, 170.2, 1.04, .02), id = t.add(a, b), id2 = t.add(b, a); assert.deepEqual([id, id2], [2, 3]); for (const p of [[0, 0, 0], [3, 1, -2], [-1, 2, 4]]) { const l = new THREE.Vector3(...p); assert.ok(back(t, id, l.clone().applyMatrix4(b)).distanceTo(l.clone().applyMatrix4(a)) < 1e-3); assert.ok(back(t, id2, l.clone().applyMatrix4(a)).distanceTo(l.clone().applyMatrix4(b)) < 1e-3); } });
test('still, teleported and surplus objects report no motion', () => { const t = new Motion(1), a = M(0, 0, 0, 0); assert.equal(t.add(a, a), 1); assert.equal(t.add(a, M(50, 0, 0, 0)), 1); assert.equal(t.add(a, M(1, 0, 0, 0)), 2); assert.equal(t.add(a, M(1, 0, 0, 0)), 1); });
test('row numbers survive a half float', () => { for (const v of [2, 777, 2001]) assert.equal(THREE.DataUtils.fromHalfFloat(THREE.DataUtils.toHalfFloat(v)), v); });
