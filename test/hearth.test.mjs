// Damaged buildings burn where the camera sees it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import * as THREE from 'three';
import { setReal } from '../src/render/real.js'; import { model } from '../src/render/models.js'; import { BUILDINGS } from '../src/sim/data.js'; import { CAM_DIR } from '../src/render/globals.js'; import { alight, hearths, face } from '../src/render/hearth.js'; import { Fx } from '../src/render/fx.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }; setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
const geos = (t) => model(t, 0).parts.filter((p) => !p.spin && !(p.shape > 0)).map((p) => p.geo), ray = new THREE.Raycaster(), hidden = (ms, p) => { ray.set(new THREE.Vector3(...p).addScaledVector(CAM_DIR, .05), CAM_DIR); return ray.intersectObjects(ms).length > 0; };
test('no fire of a building is hidden behind the building, whichever way it stands', () => {
  let n = 0, inside = 0; for (const t of ['hq', 'factory', 'power', 'barracks', 'depot', 'hangar', 'radar', 'atgun', 'high', 'flats', 'house', 'church']) for (let k = 0; k < 4; k++) {
    const g = geos(t), ms = g.map((q) => { const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ side: 2 })); m.rotation.y = k * Math.PI / 2; m.updateMatrixWorld(); return m; }), l = hearths(g, k, 6, 5 + k); assert.ok(l.length >= 1, t + ' has nowhere to burn');
    for (const p of l) { n++; assert.ok(!hidden(ms, p.slice(0, 3)), `${t} turned ${k}: hidden at ${p.map((v) => v.toFixed(1))}`); assert.ok(p[1] > .5, t + ' burns on the ground'); } if (t === 'factory') inside += hidden(ms, [0, 3, 0]); if (BUILDINGS[t].w > 2) assert.ok(l.some((p) => p[5]) && l.some((p) => !p[5]), t + ': roof and wall'); for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(l[i][0] - l[j][0], l[i][1] - l[j][1], l[i][2] - l[j][2]) > 2.5, t + ': two fires in one place');
  } assert.ok(n > 150, 'only ' + n); assert.equal(inside, 4, 'the check itself sees what is hidden');
});
test('the worse the damage the more places burn, and a sound house does not', () => {
  assert.equal(alight(.6, 12), 0); assert.equal(alight(.54, 12), 1); assert.ok(alight(.2, 12) >= 4); assert.ok(alight(.1, 1) <= 2); for (let a = 1; a < 40; a++) { let was = 0; for (let h = .6; h > 0; h -= .02) { const n = alight(h, a); assert.ok(n >= was && n <= 6); was = n; } }
});
test('fires of a house live as long as they are fed, die down and end with the house', () => {
  const b = { id: 7, type: 'factory', x: 40, y: 2, z: -10, p: 0, d: BUILDINGS.factory }, st = { lk: { r: 1, sw: [0, 0, 0, 0] } }, fx = { fires: [], en: { state: () => st, look: () => st.lk, facOf: () => 0, inView: () => true }, p() {} }, feed = (hp, alive) => Fx.prototype.ablaze.call(fx, b, hp, alive);
  feed(.5, 1); assert.equal(fx.fires.length, 1); feed(.2, 1); const n = fx.fires.length; assert.ok(n >= 4); for (let i = 0; i < 50; i++) feed(.2, 1); assert.equal(fx.fires.length, n, 'the same fires, not new ones'); assert.ok(fx.fires.every((f) => f.t > 8 && f.y > b.y && Math.hypot(f.x - b.x, f.z - b.z) < 16));
  for (const f of fx.fires) f.t = 0; fx.fires.length = 0; feed(.2, -1); assert.equal(fx.fires.length, 0, 'burnt out'); feed(.2, .3); assert.ok(fx.fires.length === n && fx.fires.every((f) => f.t < 5), 'nearly burnt out: small'); st.lk.sw[1] = 1; feed(.2, 1); assert.ok(fx.fires.every((f) => f.y < b.y + .5), 'cut open it burns on the ground floor');
});
test('a shot goes off on the wall that faces the gun, whichever way the building stands', () => {
  let n = 0; for (const t of ['hq', 'factory', 'barracks', 'power', 'depot', 'flats', 'house', 'church']) for (let k = 0; k < 4; k++) {
    const g = geos(t), ms = g.map((q) => { const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ side: 2 })); m.rotation.y = k * Math.PI / 2; m.updateMatrixWorld(); return m; });
    for (let a = 0; a < 6.28; a += .7) {
      const d = [-Math.sin(a), 0, -Math.cos(a)], o = [Math.sin(a) * 40, 1.7, Math.cos(a) * 40], p = face(g, k, o, d, 0), r = new THREE.Raycaster(new THREE.Vector3(...o), new THREE.Vector3(...d)).intersectObjects(ms)[0]; assert.equal(!!p, !!r, `${t} turned ${k}, from ${a}`); if (!p) continue;
      n++; assert.ok(Math.hypot(p[0] - r.point.x, p[1] - r.point.y, p[2] - r.point.z) < .02, `${t} turned ${k}, from ${a}: ${p} and not ${r.point.toArray()}`); assert.ok(p[3] * d[0] + p[5] * d[2] <= 1e-6, 'the wall faces the gun'); assert.ok(Math.abs(Math.hypot(p[3], p[4], p[5]) - 1) < 1e-3);
    }
  } assert.ok(n > 230, 'only ' + n);
});
test('what strikes a building shows on the outside of the wall, on the side of the gun, and a man beside the wall draws no shot to it', () => {
  const b = { id: 3, type: 'house', kind: 'b', x: 50, y: 2, z: -30, p: -1, build: 1, d: BUILDINGS.house }, st = { lk: { r: 1, f: 0, shape: 0 } }, fx = Object.assign(Object.create(Fx.prototype), { en: { state: () => st, look: () => st.lk, facOf: () => 0 }, w: { blds: [b] } });
  for (let a = 0; a < 6.28; a += .4) { const bx = Math.sin(a), bz = Math.cos(a), f = fx.facing(b, bx, bz); if (!f) continue; const out = (f.x - b.x) * bx + (f.z - b.z) * bz; assert.ok(out > 1, `from ${a.toFixed(1)}: ${out.toFixed(1)} m in front of the middle`); assert.ok(f.y > b.y && f.y < b.y + 5, 'at the height of a gun'); } assert.ok([...st.walls.values()].filter(Boolean).length > 8, 'too few walls found');
  assert.equal(fx.housed(b.x, b.z), b); assert.equal(fx.housed(b.x + b.d.w * 2 - .2, b.z, -.8), undefined); assert.equal(fx.housed(b.x + 60, b.z), undefined);
});
test('a bullet in a wall knocks pale plaster away from the wall, more of it the heavier the round', () => {
  const chips = (k, nx, nz) => { const l = []; Object.assign(Object.create(Fx.prototype), { p: (t, x, y, z, vx, vy, vz, life, a, b, c) => l.push({ x, z, vx, vz, c }), light() {} }).chip(5, 3, 5, { nx, ny: 0, nz }, k); return l; }, mean = (l, f) => l.reduce((a, q) => a + f(q), 0) / l.length;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const l = []; for (let i = 0; i < 40; i++) l.push(...chips(1, nx, nz)); assert.ok(l.every((q) => (q.x - 5) * nx + (q.z - 5) * nz >= 0), 'never inside the wall'); assert.ok(mean(l, (q) => q.vx * nx + q.vz * nz) > 1.2, 'away from the wall'); assert.ok(Math.abs(mean(l, (q) => q.vx * nz + q.vz * nx)) < .4, 'to no side in particular'); assert.ok(l.every((q) => q.c[0] > q.c[2]), 'plaster, not blue'); }
  const n = (k) => { let a = 0; for (let i = 0; i < 40; i++) a += chips(k, 1, 0).length; return a / 40; }; assert.ok(n(2) > n(1) * 1.4, 'a cannon tears out more'); assert.ok(n(2) < 26, 'and still not too much for a long burst: ' + n(2));
});
import { G } from '../src/render/globals.js';
test('a building under the fire of many guns does not vanish in its own dust', () => {
  const st = {}, f = Object.assign(Object.create(Fx.prototype), { en: { state: () => st } }), t0 = G.uTime.value; assert.equal(f.thick({}, 1), 1, 'one rifle');
  let q = 1; for (let i = 0; i < 200; i++) { G.uTime.value += .02; q = f.thick({}, 2); } assert.ok(q < .2, 'a company firing: ' + q); G.uTime.value += 5; assert.equal(f.thick({}, 1), 1, 'and after a pause it is as before'); G.uTime.value = t0;
});
import { seats } from '../src/render/hearth.js';
test('a wreck burns on its armour and beside it, never inside', () => {
  const box = (w, h, l, y, z = 0) => new THREE.BoxGeometry(w, h, l).translate(0, y, z), hull = box(3, 1.4, 7, .9), tur = box(2, .8, 2.4, .4), m = { parts: [{ geo: hull }, { geo: tur, spin: 'tur', pivot: [0, 1.6, -.5] }, { geo: box(9, .1, 9, 5), spin: 'rotor' }] };
  for (const yaw of [0, .9, 2.6]) { // however it stood and wherever the turret looked
    const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(40, 3, -12), t = M.clone().multiply(new THREE.Matrix4().makeRotationY(yaw * 2).setPosition(0, 1.6, -.5)), q = seats({ ...m }, [{ M }, { M: t }, { M }], false);
    assert.ok(Math.abs(q.top[1] - (2.4 - .3)) < .02 && Math.abs(q.top[2] + .5) < .02, 'out of the roof of the turret: ' + q.top); assert.ok(Math.abs(q.back[1] - (1.6 - .25)) < .02 && q.back[2] < -1.5, 'over the engine: ' + q.back); assert.ok(q.hatch[1] > 1.2 && q.hatch[2] > 1.5, 'the driver sits in front'); assert.ok(q.side > 1.5 && q.side < 3, 'beside the tracks: ' + q.side);
  }
  const M = new THREE.Matrix4(), q = seats(m, [{ M }, { M: new THREE.Matrix4().setPosition(0, 1.6, -.5) }, { M }], true); assert.ok(Math.abs(q.top[1] - 1.3) < .02, 'the turret has been thrown off: out of the hole it left, ' + q.top);
});
test('only the largest fire of a wreck smokes, and all of them end with it', () => {
  const M = new THREE.Matrix4(), m = { parts: [{ geo: new THREE.BoxGeometry(3, 1.4, 7) }] }, n = []; for (let i = 0; i < 40; i++) { const f = Object.assign(Object.create(Fx.prototype), { fires: [], later: [] }); f.torch({ x: 0, z: 0 }, { m, parts: [{ M }] }, 0); f.later.forEach((l) => l.f()); n.push(f.fires.length); assert.equal(f.fires.filter((q) => !q.lick).length, 1); assert.ok(f.fires.every((q) => q.t < 35 && q.fs < .9), 'small tongues'); assert.ok(f.later.every((l) => l.t < 4)); }
  assert.ok(Math.min(...n) >= 3 && Math.max(...n) === 5, String(n)); const f = Object.assign(Object.create(Fx.prototype), { fires: [], later: [] }); f.torch({ x: 0, z: 0 }, { m, air: true, parts: [{ M }] }, 0); assert.equal(f.fires.length + f.later.length, 1, 'an aircraft falls as one ball of fire');
});
