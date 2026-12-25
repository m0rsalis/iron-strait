// Many cheap local lights. Each one is a camera-facing disc drawn after the scene: the surface behind every pixel is
// rebuilt from the depth buffer and brightened in proportion to its own colour, so lamps, headlights, fires and muzzle
// flashes fall on ground, walls and vehicles alike.
import * as THREE from 'three';
import { G, COMMON, CAM_RIGHT, CAM_UP, CAM_DIR } from './globals.js';
import { DEPTH } from './fx.js';
const MAX = 220;
// yard lamps by building: x, z, height, heading of the arm
const LAMPS = { hq: [[7.3, -3.4, 5.2, -1.6]], power: [[-5.5, 3.5, 4.6, .8]], depot: [[7.3, -5.3, 5, -.8]], factory: [[-9.4, 6.2, 6, .8]], airfield: [[9.2, .4, 6, -1.6], [1.2, 7, 6, 0]], repair: [[-5.5, 5.4, 5, 2.4]], tech: [[-5.6, 5.3, 5, .8]], hospital: [[-5.5, 3.5, 4.6, .8]], fuel: [[-5.5, 2.6, 5, .8]], tower: [[1.0, 1.4, 7.6, .7]], silo: [[5, -5, 4.7, -.8], [-5, 5, 4.7, 2.4]] };
export const shareLight = (n) => 1 / (1 + Math.max(0, n - 3) * .34);
export class Lights {
  constructor(group, world, ents, night) {
    this.w = world; this.en = ents; this.night = night; this.n = 0; this.flashes = [];
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = ['lP', 'lC', 'lD'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.g = g;
    this.inv = { value: new THREE.Matrix4() };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor /* light adds up in a picture of its own, the last pass multiplies the surfaces with it */,
      uniforms: { ...G, ...DEPTH, uInv: this.inv, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uCD: { value: CAM_DIR } },
      vertexShader: `attribute vec4 lP, lC, lD; uniform vec3 uCR, uCU; varying vec4 vP, vC, vD; void main(){ vP = lP; vC = lC; vD = lD; gl_Position = projectionMatrix * viewMatrix * vec4(lP.xyz + (uCR * position.x + uCU * position.y) * lP.w * 1.06, 1.); }`,
      fragmentShader: COMMON + /* glsl */`uniform sampler2D tDepth; uniform vec2 uRes; uniform mat4 uInv; varying vec4 vP, vC, vD;
        vec3 at(vec2 u) { vec4 p = uInv * vec4(vec3(u, texture2D(tDepth, u).r) * 2. - 1., 1.); return p.xyz / p.w; }
        void main(){ vec2 u = gl_FragCoord.xy / uRes, e = 1. / uRes; vec3 p = at(u); vec3 L = vP.xyz - p; float d2 = dot(L, L), R2 = vP.w * vP.w; if (d2 > R2) discard;
          // one-sided differences on the nearer neighbour keep normals clean along silhouettes
          vec3 a = at(u + vec2(e.x, 0.)) - p, b = p - at(u - vec2(e.x, 0.)), c = at(u + vec2(0., e.y)) - p, d = p - at(u - vec2(0., e.y)); vec3 dx = dot(a, a) < dot(b, b) ? a : b, dy = dot(c, c) < dot(d, d) ? c : d; vec3 N = normalize(cross(dx, dy));
          float f = 1. - d2 / R2; f *= f; f *= mix(.32, 1., smoothstep(1., 26., d2)); /* a hull right beside its own fire must not bleach */ vec3 l = normalize(L); float nl = max(dot(N, l), 0.) * .68 + .32; float sp = 1.; if (vD.w > -.5) { float k = dot(-l, normalize(vD.xyz)); sp = smoothstep(vD.w, 1., k); sp *= sp * 1.5; }
          float fog = uFowOn > .5 ? smoothstep(.1, .7, texture2D(uFow, mapUv(p.xz)).r) : 1.; vec3 v = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float gl = pow(max(dot(N, normalize(l + v)), 0.), 40.) * uWet * .7;
          gl_FragColor = vec4(vC.rgb * f * (nl + gl) * sp * fog, 1.); }` });
    this.me = new THREE.Mesh(g, m); this.me.frustumCulled = false; this.me.renderOrder = 1; group.add(this.me);
  }
  // position, radius, colour, strength, and for beams a direction with the cosine of the half angle
  add(x, y, z, r, c, i, dx = 0, dy = -1, dz = 0, cs = -1) { if (this.n >= MAX || i <= .01) return; const j = this.n++ * 4, [P, C, D] = this.at.map((a) => a.array); P[j] = x; P[j + 1] = y; P[j + 2] = z; P[j + 3] = r; C[j] = c[0] * i; C[j + 1] = c[1] * i; C[j + 2] = c[2] * i; D[j] = dx; D[j + 1] = dy; D[j + 2] = dz; D[j + 3] = cs; }
  // flashes piling up on one spot share a budget, and darker themes (longer exposure) get proportionally less, so nothing whites out
  flash(x, y, z, r, c, i, t) { let n = 0; for (const f of this.flashes) { const d = Math.hypot(f.x - x, f.z - z); if (d < 16) n += f.i / 7 * f.t / f.T * (1 - d / 16); } i *= Math.min(1, 1.9 / (this.exp || 1.9)) / (1 + n * 1.6); if (this.flashes.length < 90) this.flashes.push({ x, y, z, r, c, i, t, T: t }); }
  update(dt, cam, fires) {
    this.n = 0; const w = this.w, en = this.en, T = G.uTime.value, k = this.night; this.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    for (let i = this.flashes.length - 1; i >= 0; i--) { const f = this.flashes[i]; if (en.inView(f.x, f.z, f.r)) this.add(f.x, f.y, f.z, f.r, f.c, f.i * f.t / f.T); f.t -= dt; if (f.t <= 0) this.flashes.splice(i, 1); }
    // fires close together share their light: three burn at full strength, a whole field alight is hardly brighter than that
    const lit = fires.filter((f) => en.inView(f.x, f.z, 20)); for (const f of lit) { let n = 0; for (const o of lit) n += Math.max(0, 1 - Math.hypot(o.x - f.x, o.z - f.z) / 14) * Math.min(1, o.t / 8); const q = shareLight(n) * Math.min(1, f.t / 8) * (.8 + .25 * Math.sin(T * 13 + f.x) + .2 * Math.sin(T * 23.7 + f.z)); this.add(f.x, f.y + 1.7, f.z, 11 + f.s * 6, [1, .38, .11], 2.3 * (f.g ?? 1) * q * (.6 + .5 * Math.min(1, k))); }
    if (k > 0) {
      for (const b of w.blds) { if (b.build < 1 || !b.shown || !en.inView(b.x, b.z, 20)) continue; const l = LAMPS[b.type]; if (!l) continue; const out = b.p >= 0 && !w.powered(w.players[b.p]); if (out && Math.sin(T * 9 + b.id) < .6) continue; for (const [x, z, h, r] of l) this.add(b.x + x + Math.sin(r) * .8, b.y + h - .3, b.z + z + Math.cos(r) * .8, 15, [1, .70, .38], 2.7 * k, 0, -1, 0, .12); }
      // street lamps, and light spilling out of shop windows onto the pavement
      if (this.street) for (const q of this.street) if (!q.gone && en.inView(q.x, q.z, 12)) this.add(q.x + Math.sin(q.ry) * 1.9, q.y + 7.1, q.z + Math.cos(q.ry) * 1.9, 15, [1, .72, .40], 2.1 * k, 0, -1, 0, .22);
      if (this.fronts) for (const q of this.fronts) if (q.b.hp > 0 && en.inView(q.x, q.z, 10)) this.add(q.x, q.b.y + 2.3, q.z, 9, q.c, 1.5 * k);
      for (const u of w.units) { if (u.d.cls !== 'veh' || u.inside || !u.shown || !en.inView(u.x, u.z, 14)) continue; const s = en.state(u); if (s.off) continue; const a = u.hd, X = Math.sin(a), Z = Math.cos(a); this.add(s.x + X * 2.6, u.y + 1.5, s.z + Z * 2.6, 19, [1, .80, .52], 1.35 * k, X, -.16, Z, .74); }
    }
    for (const a of this.at) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, this.n) * 4); a.needsUpdate = true; } this.g.instanceCount = this.n; this.me.visible = this.n > 0;
  }
}
