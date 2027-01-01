// What rides on a vehicle and moves must not go through what stands on it: the missile of the Lance once lay through its own cab, and the crane of the wrecker through the men's seats.
import { allModels } from './models.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { model } from '../src/render/models.js'; import { Entities } from '../src/render/entities.js'; import * as THREE from 'three';
const P = new URL('../public/models/', import.meta.url), json = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), bin = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
allModels();
const DEEP = .06 /* metres an edge has to reach out on both sides of a wall: a foot that only stands on the deck does not count */, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (f, ...p) => [0, 1, 2].map((i) => f(...p.map((q) => q[i])));
const faces = (g) => { const [i0, n] = g.userData.draw?.[0] || [0, g.index.count], I = g.index.array, p = g.attributes.position.array, o = []; for (let i = i0; i < i0 + n; i += 3) o.push([0, 1, 2].map((e) => [...p.slice(I[i + e] * 3, I[i + e] * 3 + 3)])); return o; };
const walls = (g) => faces(g).map(([a, b, c]) => { const u = sub(b, a), w = sub(c, a), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return { a, u, w, n: n.map((v) => v / l), lo: mix(Math.min, a, b, c), hi: mix(Math.max, a, b, c) }; });
// how many edges of a piece, moved by put(), go right through a wall of the hull
function through(hull, geo, put) {
  const seen = new Set(); let n = 0; for (const t of faces(geo)) for (let e = 0; e < 3; e++) { const p = t[e], q = t[(e + 1) % 3], k = [p, q].map((v) => v.map((c) => c.toFixed(3)).join()).sort().join('|'); if (seen.has(k)) continue; seen.add(k); const a = put(p), b = put(q), lo = mix(Math.min, a, b), hi = mix(Math.max, a, b);
    if (hull.some((h) => { if (lo.some((v, i) => v > h.hi[i]) || hi.some((v, i) => v < h.lo[i])) return false; const s = dot(sub(a, h.a), h.n), z = dot(sub(b, h.a), h.n); if (s * z >= 0 || Math.min(Math.abs(s), Math.abs(z)) < DEEP) return false; const d = sub(mix((u, v) => u + (v - u) * s / (s - z), a, b), h.a), uu = dot(h.u, h.u), uw = dot(h.u, h.w), ww = dot(h.w, h.w), du = dot(d, h.u), dw = dot(d, h.w), m = uu * ww - uw * uw, x = (ww * du - uw * dw) / m, y = (uu * dw - uw * du) / m; return x >= 0 && y >= 0 && x + y <= 1; })) n++; } return n;
}
const hullOf = (m) => walls(m.parts.find((p) => !p.spin && !p.load).geo), at = (p, shift = [0, 0, 0]) => (v) => v.map((c, i) => c + p.pivot[i] + shift[i]);
// The ramp and the doors of the carriers once hung half their height too high and stood above the roof like a board, because a box of the kit stands on its y and is not centred on it.
test('a closed ramp or door at the back of a carrier ends at the roof', () => {
  for (const [t, f] of [['apc', 0], ['apc', 1], ['ifv', 0], ['ifv', 1]]) {
    const m = model(t, f), area = new Map(); for (const { u, w, n, hi } of hullOf(m)) if (Math.abs(n[1]) > .98) { const k = Math.round(hi[1] * 20) / 20, c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (k > 1.2) area.set(k, (area.get(k) || 0) + Math.hypot(...c) / 2); }
    const roof = Math.max(...[...area].filter(([, a]) => a > 1).map(([y]) => y)) /* the highest level with more than a square metre */, gates = m.parts.filter((p) => p.spin === 'gate'); assert.ok(gates.length, t + f);
    for (const p of gates) { const y = p.geo.attributes.position; let top = -9, low = 9; for (let i = 0; i < y.count; i++) { top = Math.max(top, y.getY(i) + p.pivot[1]); low = Math.min(low, y.getY(i) + p.pivot[1]); } assert.ok(top < roof + .10 && top > roof - .55 && low < p.pivot[1] + .03, `${t}${f}: from ${low.toFixed(2)} to ${top.toFixed(2)}, the roof is at ${roof}`); }
  }
});
test('a missile lies beside the cab of its launcher, not through it', () => {
  for (const f of [0, 1]) { const m = model('scud', f), hull = hullOf(m), lifts = m.parts.filter((p) => p.spin === 'lift'); assert.ok(lifts.length > 1); for (const p of lifts) { const n = through(hull, p.geo, at(p)); assert.ok(n <= (p.round ? 0 : 20) /* the feet of the cradle of the Scud */, `scud${f}: ${n} edges go through the hull`); }
    if (!f) { const [cab] = lifts.map((p) => through(hull, p.geo, at(p, [.7, 0, 0]))).sort((a, b) => b - a), other = Math.max(...lifts.map((p) => through(hull, p.geo, at(p, [-.7, 0, 0])))); assert.ok(Math.max(cab, other) > 20, 'moved into the cab, the missile must be found there'); } }
});
test('the crane of the wrecker swings clear of its own truck', () => {
  const m = model('fixer', 0), hull = hullOf(m), p = m.parts.find((q) => q.job === 'crane'), turn = (a) => ([x, y, z]) => at(p)([x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)]);
  for (let k = -1; k <= 1; k += .125) assert.equal(through(hull, p.geo, turn(k * p.turn)), 0, `turned by ${(k * p.turn).toFixed(2)}`); assert.ok(through(hull, p.geo, turn(Math.PI)) > 20, 'turned to the front it would go through the cab: that must be seen');
});
test('the raised Scud stands on its table, pushed up by its ram, with both jacks on the ground', () => {
  const m = model('scud', 1), put = (p, up) => { const M = Entities.prototype.partM.call(null, { M: new THREE.Matrix4() }, p, up, new THREE.Matrix4()), b = new THREE.Box3(), v = new THREE.Vector3(), a = p.geo.attributes.position; for (let i = 0; i < a.count; i++) b.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(M)); return b; };
  const foot = (up) => put(m.parts.find((p) => p.round), up).min.y, jack = (up) => put(m.parts.find((p) => p.spin === 'foot'), up).min.y, tubes = m.parts.filter((p) => p.spin === 'ram');
  assert.ok(foot(1) > 1 && foot(1) < 1.5, `the missile ends ${foot(1).toFixed(2)} m above the ground; photographs show 1.2 to 1.4`); assert.ok(Math.abs(jack(1)) < .05 && jack(0) > .4, 'the jacks come down with the missile up, and are drawn in on the road');
  for (const up of [0, .25, .5, .75, 1]) { const b = tubes.map((p) => put(p, up)); for (let i = 1; i < b.length; i++) assert.ok(b[i].intersectsBox(b[i - 1]), `the tubes of the ram come apart at ${up}`); }
  assert.ok(put(tubes.at(-1), 1).max.y > 3.5, 'the ram does not reach the cradle');
});
