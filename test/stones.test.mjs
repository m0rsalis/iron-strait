import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { stones, spread } from '../src/render/stones.js'; import { HN, HALF, heightAt, mulberry } from '../src/sim/map.js';
test('a set of rocks comes apart into its stones', () => {
  const box = (x, z, w) => new THREE.BoxGeometry(w, 1, 1).translate(x, .5, z), a = box(-3, 1, 2), b = box(3, -1, 1), n = a.attributes.position.count, set = new THREE.BufferGeometry(); // a box has seams: four corners, but 24 points
  for (const k of ['position', 'normal', 'uv']) set.setAttribute(k, new THREE.BufferAttribute(new Float32Array([...a.attributes[k].array, ...b.attributes[k].array]), a.attributes[k].itemSize)); set.setIndex([...a.index.array, ...[...b.index.array].map((i) => i + n)]);
  const s = stones(set); assert.equal(s.length, 2); assert.deepEqual(s.map((o) => o.r), [1, .5]); assert.ok(s[1].x - s[0].x > 5.9); for (const o of s) { assert.equal(o.geo.index.count, 36); assert.equal(o.geo.boundingBox.min.y, 0); assert.ok(Math.abs(o.geo.boundingBox.min.x + o.geo.boundingBox.max.x) < 1e-6); }
});
test('no stone hangs in the air, on flat land, on a slope and by an edge', () => {
  const set = [[-2.9, -1.8, 1.7, 1.5], [0, -1.8, 1.6, 1.3], [2.9, -1.8, 1, 1.1], [-2.7, 2, 1, 1.7], [.1, 2, 1.5, 1.2], [2.6, 1.8, 1.4, 1.2]].map(([x, z, r, h], i) => ({ x, z, r, h, long: i % 2 > 0 })), R = mulberry(7), land = (f) => { const H = new Float32Array(HN * HN); for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) H[j * HN + i] = f(i * 2 - HALF, j * 2 - HALF); return H; };
  const lands = { flat: land(() => 3), slope: land((x) => x * .4), edge: land((x) => Math.max(0, Math.min(14, x * 2.2))) }; let n = 0, leaning = 0;
  for (const [name, H] of Object.entries(lands)) for (let k = 0; k < 400; k++) { const x = (R() - .5) * 30, cliff = name === 'edge' && x > 1 && x < 6; spread(H, set, { x, z: (R() - .5) * 200, s: .5 + R() * 1.5, r: R() * 6.28, fl: 1, ...(cliff ? { cliff: [-1, 0, 2.2] } : {}) }, R, (i, p) => { n++; const y = heightAt(H, p.x, p.z), o = set[i]; if (p.lean) { leaning++; assert.ok(p.y < y + .3 * p.s && p.lean[0] < 0, 'pushed into the face'); return; } for (const [a, b] of [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]]) assert.ok(p.y <= heightAt(H, p.x + a * o.r * p.s, p.z + b * o.r * p.s) + .06, `${name}: a stone ${p.y - y} over the ground`); }); }
  assert.ok(n > 4000 && leaning > 100, n + ' ' + leaning);
});
