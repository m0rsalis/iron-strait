// What the air shows of an aircraft: white threads off the wing tips, the hot stream behind the engines, cloud over the wings in a hard turn,
// and at night its lamps: red to port, green to starboard, a white flash at the tail, a red one under the belly.
// Threads and streams are ribbons through the places the wing tips and pipes have been, always turned towards the camera.
import * as THREE from 'three';
import { G, COMMON, CAM_RIGHT, CAM_UP, CAM_DIR } from './globals.js';
import { GRADE, GRADE_GL, OVER } from './post.js';
import { DEPTH, DGL } from './fx.js';
const MAXV = 9000, STEP = .9, v = new THREE.Vector3();
// the flash at the tail: two short ones, then a pause; the red lamp: once a second. id keeps two aircraft from flashing together
export const strobe = (t, id) => { const q = (t * .8 + id * .37) % 1; return q < .05 || q > .13 && q < .18 ? 1 : 0; }, beacon = (t, id) => Math.max(0, Math.sin(t * 5.6 + id * 2.1)) ** 4;
export class Trails {
  constructor(over) {
    const g = this.g = new THREE.BufferGeometry(); this.at = [['position', 3], ['aU', 3], ['aC', 4]].map(([n, k]) => { const a = new THREE.BufferAttribute(new Float32Array(MAXV * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); const ix = new Uint16Array(MAXV / 4 * 6); for (let i = 0; i < MAXV / 4; i++) ix.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, ...DEPTH, ...GRADE, ...OVER, uAir: this.air = { value: new THREE.Color(.5, .55, .6) } },
      // aU: across, along in metres, what it is: 0 thread, 1 stream, 2 lamp, 3 rope
      vertexShader: 'attribute vec3 aU; attribute vec4 aC; varying vec3 vU, vW; varying vec4 vC; void main(){ vU = aU; vC = aC; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: GRADE_GL + COMMON + DGL + /* glsl */`uniform vec3 uAir; varying vec3 vU, vW; varying vec4 vC;
        void main(){ float gap = room(); if (gap < -.05) discard; float see = uFowOn > .5 ? smoothstep(.1, .7, texture2D(uFow, mapUv(vW.xz)).r) : 1.;
          if (vU.z > 2.5) { gl_FragColor = vec4(srgb(grade(vC.rgb * (.5 + uAir))) * see, see); return; }
          if (vU.z > 1.5) { float r = length(vU.xy); if (r > 1.) discard; float a = exp(-r * r * 26.) * 2.4 + exp(-r * r * 6.) * .30 * (1. - r); gl_FragColor = vec4(vC.rgb * a * vC.a * see, 0.); return; }
          float x = abs(vU.x), n = texture2D(uNoise, vec2(vU.x * .10 + .3, vU.y * .021)).r * .6 + texture2D(uNoise, vec2(vU.x * .23, vU.y * .067)).g * .4, a = vU.z < .5 ? smoothstep(1., .15, x) : smoothstep(1., 0., x + (n - .5) * .8) * smoothstep(.22, .62, n + .12); a *= vC.a * see * smoothstep(0., .6, gap + .05); if (a < .004) discard; gl_FragColor = vec4(srgb(grade(vC.rgb * uAir)) * a, a); }` });
    const me = this.me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 8; over.add(me); this.lines = new Map(); this.dots = []; this.ropes = [];
  }
  clear() { this.lines.clear(); this.dots.length = this.ropes.length = 0; }
  // the line called key goes on to p. o: k kind, T seconds it lasts, w0 w1 width at its beginning and end, c colour, a how dense it is just now
  to(key, p, o) {
    let l = this.lines.get(key); if (!l) this.lines.set(key, l = { P: [], L: 0 }); l.o = o; l.seen = 1; const q = l.P[0]; if (q && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > 14) l.P.length = 0; /* it was out of sight in between */
    const e = l.P[1]; if (l.P.length > 1 && Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) < STEP) Object.assign(l.P[0], { x: p.x, y: p.y, z: p.z, t: 0, a: o.a }); else { const L = q ? Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) : 0; l.L += L; l.P.unshift({ x: p.x, y: p.y, z: p.z, t: 0, a: o.a, L: l.L }); }
  }
  // a rope from the door of a helicopter to the ground; it sways a little in the wind of the rotor
  rope(x, y, z, X, Y, Z, k) { this.ropes.push([x, y, z, X, Y, Z, k]); }
  dot(x, y, z, s, c, i) { if (i > .01) this.dots.push([x, y, z, s, c, i]); }
  update(dt, amb, sun) {
    this.air.value.setRGB(amb.r * .9 + sun.r * .22, amb.g * .9 + sun.g * .22, amb.b * .9 + sun.b * .22); const [P, U, C] = this.at.map((a) => a.array); let n = 0; const put = (x, y, z, u, w, k, c, a) => { const i = n * 3, j = n * 4; P[i] = x; P[i + 1] = y; P[i + 2] = z; U[i] = u; U[i + 1] = w; U[i + 2] = k; C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2]; C[j + 3] = a; n++; };
    for (const [key, l] of this.lines) {
      for (const p of l.P) p.t += dt; while (l.P.length && l.P[l.P.length - 1].t > l.o.T) l.P.pop(); if (!l.P.length) { this.lines.delete(key); continue; } const { k, T, w0, w1, c } = l.o, m = l.P.length; let X = null;
      for (let i = 0; i < m && m > 1; i++) { const p = l.P[i], a = l.P[Math.max(0, i - 1)], b = l.P[Math.min(m - 1, i + 1)], dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z; let sx = dy * CAM_DIR.z - dz * CAM_DIR.y, sy = dz * CAM_DIR.x - dx * CAM_DIR.z, sz = dx * CAM_DIR.y - dy * CAM_DIR.x; const L = Math.hypot(sx, sy, sz) || 1, q = p.t / T, w = (w0 + (w1 - w0) * q) / L; sx *= w; sy *= w; sz *= w; const o = p.a * (1 - q) * (1 - q) * Math.min(1, i * .6 + .25), Y = [p.x + sx, p.y + sy, p.z + sz, p.x - sx, p.y - sy, p.z - sz, p.L, o];
        if (X && n < MAXV - 8 && (o > .003 || X[7] > .003)) { put(X[0], X[1], X[2], 1, X[6], k, c, X[7]); put(X[3], X[4], X[5], -1, X[6], k, c, X[7]); put(Y[3], Y[4], Y[5], -1, Y[6], k, c, o); put(Y[0], Y[1], Y[2], 1, Y[6], k, c, o); } X = Y; }
    }
    for (const [x, y, z, X, Y, Z, t] of this.ropes) { let o = null; for (let i = 0; i <= 8 && n < MAXV - 4; i++) { const q = i / 8, w = Math.sin(t * 5 + i * .8) * .16 * q, a = [x + (X - x) * q + w, y + (Y - y) * q, z + (Z - z) * q - w]; if (o) for (const [e, b] of [[o, 1], [o, -1], [a, -1], [a, 1]]) put(e[0] + CAM_RIGHT.x * .055 * b, e[1], e[2] + CAM_RIGHT.z * .055 * b, b, 0, 3, [.09, .085, .07], 1); o = a; } } this.ropes.length = 0;
    for (const [x, y, z, s, c, i] of this.dots) if (n < MAXV - 4) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(x + (CAM_RIGHT.x * a + CAM_UP.x * b) * s + CAM_DIR.x * .35, y + (CAM_RIGHT.y * a + CAM_UP.y * b) * s + CAM_DIR.y * .35, z + (CAM_RIGHT.z * a + CAM_UP.z * b) * s + CAM_DIR.z * .35 /* towards the eye, so that it lies over its lamp and not half in the hull */, a, b, 2, c, i); this.dots.length = 0;
    this.g.setDrawRange(0, n / 4 * 6); this.me.visible = n > 0 || (this.first = (this.first || 0) + 1) < 4; if (n) for (const a of this.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}
// where the wings of a model end: [half the span, height, along the hull], from its own geometry. Once per model
const TIPS = new WeakMap();
export function tipOf(m) { let t = TIPS.get(m); if (!t) { const p = m.parts[0].geo.attributes.position; let i = 0, back = 0, low = 1e9, bz = 0; for (let k = 0; k < p.count; k++) { if (p.getX(k) > p.getX(i)) i = k; if (p.getZ(k) < bz) { bz = p.getZ(k); back = k; } if (Math.abs(p.getX(k)) < 1 && Math.abs(p.getZ(k)) < 2 && p.getY(k) < low) low = p.getY(k); } TIPS.set(m, t = { tip: [p.getX(i) - .1, p.getY(i) + .05, p.getZ(i)], tail: [0, p.getY(back) + .1, bz + .1], belly: [0, Math.max(.5, low), 0] }); } return t; }
// everything the air shows of one aircraft in this frame. night: 0 to 1
export function aircraft(tr, u, s, m, T, night, east, puff, now, land) {
  if (!s.M) return; const { tip, tail, belly } = tipOf(m), air = u.alt > 3, at = (q, e = 1) => v.set(q[0] * e, q[1], q[2]).applyMatrix4(s.M);
  if (u.d.role && u.ph === 'fly' || u.d.role && u.ph === 'land' && air) {
    const hard = Math.min(1, Math.max(0, (Math.abs(u.bank || 0) - .30) / .7)), fast = Math.min(1, Math.max(0, (u.spd - 14) / 20)); for (const e of [-1, 1]) tr.to(u.id * 8 + (e > 0), at(tip, e), { k: 0, T: .8 + hard * 1.2, w0: .10, w1: .20 + hard * .26, c: [2.9, 2.95, 3], a: fast * Math.min(1, .55 + hard * .5) });
    // the air over the wings turns white for a moment when the plane pulls hard
    if (hard > .45) for (const e of [-1, 1]) for (const k of [.3, .55, .8]) if (Math.random() < .5) { at([tip[0] * k, tip[1] + .25, tip[2] * k + .6], e); puff(v, .12 + Math.random() * .12, .5 + hard * .35, .34 * hard); }
  }
  if (m.jets && u.d.role && ['fly', 'land', 'roll'].includes(u.ph)) m.jets.forEach((j, i) => { if (u.type !== 'cas') { at([j[0], j[1], j[2] - .15]); tr.dot(v.x, v.y, v.z, u.ph === 'roll' || u.type === 'fighter' ? 1.0 : .7, [1, .42, .12], (u.ph === 'roll' ? 1.1 : .6) * (.85 + .15 * Math.sin(T * 61 + i))); } tr.to(u.id * 8 + 2 + i, at(j), { k: 1, T: u.ph === 'roll' ? .7 : 1.15, w0: .26, w1: 1.15, c: east ? [.42, .39, .36] : [1.15, 1.13, 1.10], a: (u.ph === 'roll' ? .55 : .42) * (east ? 1.25 : 1) }); });
  if (u.hovT > now && u.alt < 9) for (const e of [-1, 1]) { at([1.45, 1.5, .2], e); const x = v.x, y = v.y, z = v.z, X = u.x + Math.cos(u.hd) * 1.7 * e, Z = u.z - Math.sin(u.hd) * 1.7 * e; tr.rope(x, y, z, X, land(X, Z) + .05, Z, T + u.id + e); }
  if (night > .05 && u.ph !== 'dock') {
    const k = night, l = (q, e, size, c, i) => { at(q, e); tr.dot(v.x, v.y, v.z, size, c, i * k); }; l(tip, 1, .95, [1, .07, .035], .9); l(tip, -1, .95, [.05, 1, .28], .75); l(tail, 1, 1.5, [.95, .97, 1], strobe(T, u.id) * 1.5 + .12); l(belly, 1, 1.3, [1, .06, .03], beacon(T, u.id));
  }
}
// Where a vehicle has its headlamps: [aside, up, ahead] on the finished model, one for each of the three sides. Measured on the models (test/headlights.test.mjs holds them against the hull)
export const LAMPS = {
    tank: [[.86, 1.36, 3.42], [.76, 1.33, 2.68], [1.40, 1.24, 3.36]], heavy: [[.90, 1.39, 3.37], [.95, 1.22, 3.38], [0.84, 1.24, 3.44]], ifv: [[1.16, 1.48, 2.98], [1.06, 1.53, 2.85], [1.06, 1.88, 1.30]], apc: [[1.10, 1.70, 1.92], [1.19, 1.27, 3.34], [0.72, 1.10, 3.16]], td: [[1.10, 1.70, 1.92], [.86, 1.25, 2.93], [0.78, 1.10, 2.67]],
    spaa: [[.84, 1.48, 2.84], [1.25, 1.36, 2.56], [0.78, 1.10, 2.67]], arty: [[1.16, 1.27, 2.96], [1.02, 1.28, 3.56], [1.10, 1.50, 3.14]], mlrs: [[.84, 1.54, 3.12], [.76, 1.45, 3.69], [0.92, 1.08, 4.36]], scud: [[.98, 1.50, 3.33], [1.28, 1.48, 6.00], [0.92, 1.38, 3.48]], jeep: [[.76, 1.09, 2.72], [1.09, 1.70, 2.72], [0.68, 1.10, 2.13]],
    truck: [[.53, 1.47, 3.54], [.82, 1.18, 3.18], [0.92, 1.38, 3.48]], fixer: [[.53, 1.47, 3.51], [.82, 1.16, 3.25], [1.20, 1.60, 3.18]], ambu: [[.76, 1.09, 2.34], [.66, 1.05, 2.17], [0.72, 1.10, 3.16]], mlay: [[.93, 1.69, 2.88], [1.14, 1.40, 3.06], [0.92, 1.38, 4.88]], mcv: [[.53, 1.47, 3.96], [.76, 1.44, 4.02], [1.06, 1.88, 1.30]],
    arv: [[1.42, 1.44, 3.32]], tos: [0, [.76, 1.33, 2.68]], dana: [0, [.68, 1.20, 4.42]],
    ikv: [0, 0, [1.22, 1.30, 3.30]], sav57: [0, 0, [.72, 1.30, 2.84]], nm116: [0, 0, [.80, 1.26, 2.07]], leo1: [0, 0, [.86, 1.10, 3.10]],
};
const TAIL = [1, .06, .025], HEAD = [1, .84, .58];
// The lamps of a vehicle at night: white in front, as bright as they look into the eye, and two dull red ones at the back. Without them the beam on the ground came from nowhere
const REAR = { scud: [null, [1.22, 1.38, -5.47]], mlrs: [null, [1.00, .99, -3.36], [1.02, 1.24, -4.03]] }; // tail lamps that do not sit on the last thing at the back
const STERN = new WeakMap(), stern = (m) => { let t = STERN.get(m); if (!t) { const p = m.parts[0].geo.attributes.position; let z = 0, w = 0; for (let k = 0; k < p.count; k++) z = Math.min(z, p.getZ(k)); for (let k = 0; k < p.count; k++) if (p.getZ(k) < z + .3) w = Math.max(w, Math.abs(p.getX(k))); STERN.set(m, t = [Math.max(.5, w - .18), 1.0, z - .03]); } return t; };
export function headlamps(tr, u, s, side, night, m) {
  const q = LAMPS[u.type]?.[side]; if (!q || !s.M || night < .03) return; const a = s.hd ?? u.hd, at = (Math.sin(a) * CAM_DIR.x + Math.cos(a) * CAM_DIR.z) / Math.hypot(CAM_DIR.x, CAM_DIR.z);
  for (const e of [-1, 1]) { v.set(q[0] * e, q[1], q[2]).applyMatrix4(s.M); tr.dot(v.x, v.y, v.z, .62, HEAD, night * (.18 + .97 * Math.max(0, at * .5 + .5) ** 1.6)); }
  if (at < .35) for (const e of [-1, 1]) { const b = REAR[u.type]?.[side] || stern(m); v.set(b[0] * e, b[1], b[2]).applyMatrix4(s.M); tr.dot(v.x, v.y, v.z, .30, TAIL, night * .55); }
}
