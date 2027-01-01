// Units behind trees and houses are drawn as they are, in the shade, with a line in the owner's colour, see src/render/through.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { UNITS, BUILDINGS, ARMIES, isOf, sideOf } from '../src/sim/data.js'; import { Through, isUnit } from '../src/render/through.js'; import { Batch } from '../src/render/entities.js'; import { HALF, HN } from '../src/sim/map.js';
const plate = { U: new Proxy({}, { get: () => ({ value: null }) }) }, C = new THREE.Color(1, 0, 0), geo = () => { const g = new THREE.BoxGeometry(); g.userData.draw = [[0, 36], [0, 12]]; return g; };
test('every kind of unit of every army is shown, and no building', () => {
  let n = 0; for (const t in UNITS) for (const f of ARMIES()) for (const p of ['0', '1', 'e0']) { assert.ok(isUnit(t + f + '_' + p), t + f + '_' + p); n++; } assert.ok(n > 500, 'looked at ' + n);
  for (const t in BUILDINGS) if (!UNITS[t]) for (const k of ['0_0', '1_1s', '0_0#', '0_h']) assert.ok(!isUnit(t + k), t + k); assert.ok(!isUnit('chute0_0'));
});
// flat land with one house of nine metres in the middle
const land = () => { const t = { m: { H: new Float32Array(HN * HN) }, occ: new Float32Array(HN * HN) }, c = HALF / 2; for (let j = c - 2; j <= c + 2; j++) for (let i = c - 2; i <= c + 2; i++) t.occ[j * HN + i] = 9; return t; };
test('only what stands behind something is handed to the graphics chip', () => {
  const T = new Through(plate, new THREE.Scene(), land()); for (const [x, z, on] of [[-7, -7, true], [-9, -5, true], [9, 9, false], [-40, -40, false], [-30, 30, false], [30, -30, false]]) assert.equal(T.covered(x, 0, z, .9), on, x + ' ' + z);
  T.terrain.occ.fill(0); assert.ok(!T.covered(-7, 0, -7, .9), 'the house is gone'); const g = { aT: { array: new Float32Array([0, 0, 0, 1]) }, aE: { array: new Float32Array([6, 12, 0, 0]) } }, W = new Through(plate, new THREE.Scene(), { ...T.terrain, trees: { geometry: { attributes: g } } }); assert.ok(W.covered(-5, 0, -5, .9), 'a tree of twelve metres'); assert.ok(!W.covered(8, 0, 8, .9), 'in front of it');
});
test('the shapes follow the units of the moment, also when an army outgrows its first list', () => {
  const s = new THREE.Scene(), live = new THREE.Scene(), T = new Through(plate, s, land()), b = new Batch(geo(), new THREE.MeshBasicMaterial(), 0, live), h = new Batch(geo(), new THREE.MeshBasicMaterial(), 0, live), all = new Map([['tank0_0', b], ['power0_0', h]]), M = new THREE.Matrix4(); assert.ok(UNITS.tank && BUILDINGS.power);
  for (const n of [3, 200, 0, 7]) { for (let i = 0; i < n; i++) { b.add(M.makeTranslation(-7, 0, -7 - i * .001), i, 0, 0, 0, C); b.add(M.makeTranslation(60, 0, 60), 900, 0, 0, 0, C); } h.add(M.makeTranslation(-7, 0, -7), 0, 0, 0, 0, C); b.flush(); h.flush(); T.begin(all, 0); const q = T.root.children; assert.equal(q.length, 4, 'only the tanks: measured, painted, and two lines around them');
    assert.equal(T.root.visible, n > 0); for (const m of q) { assert.equal(m.visible ? m.count : 0, n); assert.equal(m.instanceMatrix, q[0].instanceMatrix, 'one list for all four'); } const A = q[0].geometry.attributes.aData.array, P = q[0].instanceMatrix.array; for (let i = 0; i < n; i++) { assert.equal(A[i * 4], i); assert.ok(Math.abs(P[i * 16 + 14] + 7 + i * .001) < 1e-4); assert.equal(q[0].geometry.attributes.aTeam.array[i * 3], 1); }
    assert.ok(q[0].renderOrder < 0, 'before everything that could stand in front'); T.end(); assert.ok(!T.root.visible, 'not in shadows and mirrors'); }
});
test('first the distances, then the paint, then the lines, and every paint keeps its own tone', () => {
  const T = new Through(plate, new THREE.Scene(), land()), M = new THREE.Matrix4().makeTranslation(-7, 0, -7), all = new Map(), tone = [[.3, .2, .1], [.1, .2, .1]];
  tone.forEach((t, f) => { const m = new THREE.MeshBasicMaterial(); m.userData.tone = t; const b = new Batch(geo(), m, 0, new THREE.Scene()); b.add(M, 0, 0, 0, 0, C); b.flush(); all.set('tank' + f + '_0', b); }); T.begin(all, 0); const q = T.root.children.slice().sort((a, b) => a.renderOrder - b.renderOrder); assert.equal(q.length, 8);
  assert.deepEqual(q.map((m) => m.material.colorWrite), [false, false, ...Array(6).fill(true)], 'measuring comes first for all, or a hull would be painted over the turret before it'); assert.deepEqual(q.map((m) => m.material.depthFunc === THREE.EqualDepth), [false, false, true, true, false, false, false, false]);
  assert.deepEqual([q[2], q[3]].map((m) => m.material.uniforms.uTone.value.toArray()), tone); const R = q.slice(4).map((m) => m.material.uniforms.uRing.value); assert.ok(R[0].x < R[2].x && R[0].z > R[2].z, 'the wider line is the fainter one'); assert.ok(R.every((r) => r.y < 1.3), 'lines lie behind the hull, which starts at 1.3 m');
});
