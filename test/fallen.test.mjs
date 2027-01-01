// How a man goes down follows what killed him: the picture works it out from the shot and the burst, the rules know nothing of it.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { Entities } from '../src/render/entities.js'; import { BACK, FACE, SIDE, TRIP, FLUNG, HURLED, cause, dragged, goes, lands, lies, lingers, path, rests } from '../src/render/fallen.js';
import { P, agony, endOf, fall } from '../src/render/acts.js'; import { Blood, LIFE, MARKS, POOL } from '../src/render/blood.js'; import { G } from '../src/render/globals.js'; import { K, NK } from '../src/render/man.js'; import { UNITS } from '../src/sim/data.js';
import { setReal } from '../src/render/real.js'; import { readFileSync } from 'node:fs';
{ const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }; setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0); }
const seq = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647, W = (o = {}) => ({ time: 10, ents: new Map([[5, { x: 0, z: 0 }]]), ...o }), man = (o = {}) => ({ id: 3, x: 10, z: 0, lastHit: 10, lastBy: 5, ...o });
test('a shell throws a man away from where it burst, from every side, and farther when it is closer', () => {
  const far = [0, 0]; for (const [j, d] of [1, 4].entries()) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, e = man({ x: Math.sin(a) * d, z: Math.cos(a) * d }), c = cause(e, W(), [{ x: 0, z: 0, r: 5, t: 10 }]), r = goes(1, 0, 0, c, false, seq(i + 1)); assert.ok(r.n === FLUNG || r.n === HURLED); assert.ok((r.dx * e.x + r.dz * e.z) / d > .99, 'away from it'); assert.ok(r.air > .2 && r.air < 1.2, 'in the air for ' + r.air); far[j] += r.far; const back = Math.sin(1) * r.dx + Math.cos(1) * r.dz < 0; assert.equal(r.n, back ? FLUNG : HURLED); }
  assert.ok(far[0] > far[1] * 1.3, far.join(' '));
});
test('an old burst, or one out of reach, throws nobody', () => { for (const b of [{ x: 9, z: 0, r: 5, t: 9.5 }, { x: 30, z: 0, r: 5, t: 10 }]) assert.equal(cause(man(), W(), [b]).boom, 0); assert.equal(cause(man({ lastHit: 8 }), W(), []), null); });
test('a man who is shot goes down the way the bullet was flying, a runner over his own feet', () => {
  const c = cause(man(), W(), []); assert.deepEqual([c.dx, c.dz], [1, 0]); const at = Math.PI / 2; let back = 0;
  for (let i = 1; i < 40; i++) { assert.equal(goes(at, 0, 0, c, false, seq(i)).n, FACE, 'shot from behind'); back += goes(-at, 0, 0, c, false, seq(i)).n === BACK; assert.equal(goes(0, 0, 0, c, false, seq(i)).n, SIDE); const r = goes(-at, -5, 0, c, false, seq(i)); assert.equal(r.n, TRIP); assert.ok(r.dx < -.99 && r.far > 1); }
  assert.ok(back > 18, back + ' of 39 on the back');
});
test('whoever lies or sits in a hole slumps where he is', () => { const r = goes(0, 5, 0, cause(man(), W(), []), true, seq()); assert.equal(r.far, 0); assert.equal(r.air, 0); });
test('every fall ends flat on the ground, without a jump on the way', () => {
  const o = new Float32Array(NK), was = new Float32Array(NK); for (let n = 0; n < 6; n++) for (const [name, from] of Object.entries({ aim: P.aim, kneel: P.kneel, stand: P.stand })) { const r = { n, air: n > 3 ? .7 : 0, high: 1 }; let y = 0; was.set(from); for (let i = 0; i <= 120; i++) { const t = i / 60; fall(o, from, n, t, r.air); const p = path(r, t); for (const k of [K.hy, K.hz, K.lx, K.rx]) assert.ok(Math.abs(o[k] - was[k]) < .22, `${name} ${n} jumps by ${o[k] - was[k]} at ${t}`); assert.ok(Math.abs(p[1] - y) < .12); y = p[1]; was.set(o); } assert.ok(o[K.hy] < .2, 'he lies'); assert.equal(y, 0); assert.ok(lands(r) < lies(r)); assert.deepEqual([...path(r, lies(r))], [1, 0, 1, 1]); }
});
test('in the picture: a body follows a slope, never lands in a wall, and raises its dust once', () => {
  const slope = .4, wall = (v) => v > 12; let dust = 0; const marks = [], me = Object.assign(Object.create(Entities.prototype), { st: new Map(), facOf: () => 0, color: () => 0, corpses: [], booms: [{ x: 10, z: 0, r: 6, t: 10 }], dig: { at: () => 0 }, thud: () => dust++, blood: { add: (...q) => marks.push(q) }, clear: (x) => !wall(x), w: { ...W(), h: (x) => x * slope } });
  for (const x of [8, 11.5]) { me.st.set(1, { M: new THREE.Matrix4().makeRotationY(1).scale(new THREE.Vector3(1.6, 1.6, 1.6)).setPosition(x, x * slope, 0), hd: 1 }); me.die({ id: 1, type: 'rifle', d: UNITS.rifle, kind: 'u', shown: true, x, px: x, z: 0, pz: 0, y: x * slope }); }
  assert.equal(me.corpses.length, 2); for (const r of me.corpses) { for (let t = 0; t < 2; t += 1 / 60) { r.t = t; me.laid(r); } const m = r.at.elements; assert.ok(!wall(m[12]), 'not in the wall: ' + m[12]); assert.ok(Math.abs(m[13] - m[12] * slope) < 1e-3, 'on the ground'); const u = Math.hypot(m[4], m[5], m[6]), lean = m[4] / u / (m[5] / u); assert.ok(Math.abs(lean + slope) < .08, 'flat on the slope: ' + lean); }
  assert.ok(me.corpses[0].at.elements[12] < 7, 'thrown'); assert.equal(dust, 2); assert.equal(marks.filter((q) => q[0] === POOL).length, 2, 'one pool under each'); for (const q of marks) assert.ok(q.every(Number.isFinite), q.join());
  const t0 = performance.now(); for (let k = 0; k < 900; k++) { me.corpses[0].t = .3; me.laid(me.corpses[0]); } assert.ok(performance.now() - t0 < 60, 'cheap');
});
test('about every second man who is shot lives for a while, nobody does beside whom a shell burst', () => {
  const r = seq(3); let n = 0; for (let i = 0; i < 400; i++) { const q = lingers({ boom: 0, k: .3 }, i % 3, r); n += q.hurt > 0; assert.ok(!q.hurt || q.hurt >= 6 && q.hurt <= 20); assert.ok(i % 3 === 1 || !q.drag, 'only who lies on his face crawls'); assert.ok(!q.drag || q.hurt && q.drag <= 3.2); assert.equal(lingers({ boom: 5, k: .8 }, 1, r).hurt, 0); }
  assert.ok(n > 160 && n < 240, n + ' of 400');
});
test('the wounded move without a jump, crawl only forwards, and lie in the end as the dead do', () => {
  const o = new Float32Array(NK), was = new Float32Array(NK), dead = new Float32Array(NK); for (let n = 0; n < 6; n++) for (const from of [P.aim, P.kneel, P.prone]) {
    const end = endOf(from, n), r = { n, air: n > 3 ? .7 : 0, high: 1, hurt: 8, drag: end === 1 ? 2 : 0 }, t0 = rests(r); let most = 0, d = 0; fall(was, from, n, t0, r.air);
    for (let i = 1; i <= 60 * 9; i++) { const t = i / 60, q = r.drag * dragged(r, t); assert.ok(q >= d - 1e-6, 'back by ' + (d - q)); d = q; agony(fall(o, from, n, t0 + t, r.air), end, t, r.hurt - t, d / 1.6 / .95 * 6.283); for (const k of [K.hy, K.hz, K.hp, K.lx, K.lz, K.rz, K.frz]) { const j = Math.abs(o[k] - was[k]); assert.ok(j < .07, `way ${n} jumps by ${j} at ${t}`); most = Math.max(most, j); } was.set(o); }
    assert.ok(most > .004, 'he does not move at all'); if (r.drag) assert.ok(Math.abs(d - r.drag) < .02, 'he gets ' + d + ' m far'); fall(dead, from, n, lies(r), r.air); assert.deepEqual([...o], [...dead]);
  }
});
test('blood is kept in a ring: the oldest mark makes room, and nothing is left of it when it is gone', () => {
  const b = new Blood(new THREE.Scene()), t = G.uTime.value; for (let i = 0; i < MARKS + 5; i++) b.add(POOL, i, 0, 0, 1, 1); assert.equal(b.g.instanceCount, MARKS); assert.equal(b.a.array[0], MARKS); assert.equal(b.a.array[5 * 4], 5); assert.equal(b.b.array[2], Math.fround(t)); b.clear(); assert.equal(b.g.instanceCount, 0); assert.match(b.mesh.material.vertexShader, new RegExp('age > ' + LIFE));
});
