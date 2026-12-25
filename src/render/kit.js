// Small geometry kit. Every model is one mesh with per-vertex material data, shaded by one material.
import * as THREE from 'three';
import { G, patch, depthPatch } from './globals.js';

// flags: 0 plain, 1 camouflage paint, 2 team colour, 3 glass, 4 lamp, 5 track links, 6 cloth
export const mat = (l, c, r = .8, me = 0, f = 0) => ({ l, c: typeof c === 'number' ? new THREE.Color(c) : c, r, me, f });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.e = []; this.b = []; this.M = new THREE.Matrix4(); this.S = []; this.bone = 0; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { this.S.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s))); return this; }
  pop() { this.M = this.S.pop(); return this; }
  at(x, y, z, ry, f, rx = 0, rz = 0, s = 1) { this.push(x, y, z, ry, rx, rz, s); f(); return this.pop(); }
  tri(a, b, c, m, e = 0, na, nb, nc) {
    const A = a.clone().applyMatrix4(this.M), B = b.clone().applyMatrix4(this.M), C = c.clone().applyMatrix4(this.M); const N = V().crossVectors(B.clone().sub(A), C.clone().sub(A)); if (N.lengthSq() < 1e-12) return; N.normalize(); const nm = new THREE.Matrix3().getNormalMatrix(this.M);
    const E = Array.isArray(e) ? e : [e, e, e]; [A, B, C].forEach((q, i) => { this.p.push(q.x, q.y, q.z); const nn = [na, nb, nc][i]; const w = nn ? nn.clone().applyMatrix3(nm).normalize() : N; this.n.push(w.x, w.y, w.z); this.c.push(m.c.r, m.c.g, m.c.b); this.m.push(m.l, m.me, m.r, m.f); this.e.push(E[i]); this.b.push(this.bone); });
  }
  quad(a, b, c, d, m, e = 0) { this.tri(a, b, c, m, e); this.tri(a, c, d, m, e); }
  // chamfered box centred on x,z with its base at y. t = [x,z] scale of the top face, sh = z shift of the top
  box(w, h, d, x, y, z, m, o = {}) {
    const b = Math.min(o.b ?? .04, w * .3, h * .3, d * .3), W = w / 2, H = h / 2, D = d / 2, t = o.t || [1, 1], sh = o.sh || 0, sx0 = o.sx || 0; const f = (px, py, pz) => { const k = (py + H) / h; return V(x + px * (1 + (t[0] - 1) * k) + sx0 * k, y + H + py, z + pz * (1 + (t[1] - 1) * k) + sh * k); };
    const P = (sx, sy, sz, ax) => f(sx * (W - (ax ? b : 0)), sy * (H - (ax !== 1 ? b : 0)), sz * (D - (ax !== 2 ? b : 0)));
    const face = (pts, e) => { const c = V(x, y + H, z), n = V().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])), mid = pts.reduce((a, q) => a.add(q), V()).multiplyScalar(1 / pts.length); if (n.dot(mid.sub(c)) < 0) pts.reverse(); if (pts.length === 3) this.tri(...pts, m, e); else this.quad(...pts, m, e); };
    for (const s of [-1, 1]) { face([P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)], 0); face([P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)], 0); face([P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)], 0); }
    if (b > .001) { for (const i of [-1, 1]) for (const j of [-1, 1]) { face([P(i, j, -1, 0), P(i, j, 1, 0), P(i, j, 1, 1), P(i, j, -1, 1)], 1); face([P(i, -1, j, 0), P(i, 1, j, 0), P(i, 1, j, 2), P(i, -1, j, 2)], 1); face([P(-1, i, j, 1), P(1, i, j, 1), P(1, i, j, 2), P(-1, i, j, 2)], 1); for (const k of [-1, 1]) face([P(i, j, k, 0), P(i, j, k, 1), P(i, j, k, 2)], 1); } }
    return this;
  }
  // cylinder along axis 'x' | 'y' | 'z', centred
  cyl(r0, r1, h, x, y, z, ax, m, seg = 12, cap = 3) {
    this.push(x, y, z, 0, ax === 'z' ? Math.PI / 2 : 0, ax === 'x' ? -Math.PI / 2 : 0); const bv = Math.min(.05, h * .2, Math.max(r0, r1) * .25);
    const ring = (r, yy) => Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * 6.2832; return V(Math.cos(a) * r, yy, Math.sin(a) * r); }); const nr = Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * 6.2832; return V(Math.cos(a), (r0 - r1) / h, Math.sin(a)).normalize(); });
    const a = ring(r0, -h / 2), b = ring(r1, h / 2); for (let i = 0; i < seg; i++) { this.tri(a[i], b[i], b[i + 1], m, [cap & 1 ? .7 : 0, cap & 2 ? .7 : 0, cap & 2 ? .7 : 0].map((q) => q * (h < .5 ? .5 : .2)), nr[i], nr[i], nr[i + 1]); this.tri(a[i], b[i + 1], a[i + 1], m, 0, nr[i], nr[i + 1], nr[i + 1]); if (cap & 2 && r1 > 0) this.tri(V(0, h / 2, 0), b[i + 1], b[i], m); if (cap & 1 && r0 > 0) this.tri(V(0, -h / 2, 0), a[i], a[i + 1], m); }
    return this.pop();
  }
  // profile = [[z, y], ...] extruded along x with chamfered sides
  prism(pr, w, x, m, o = {}) {
    const b = o.b ?? .05, W = w / 2, y0 = o.y || 0, z0 = o.z || 0; const area = pr.reduce((s, p, i) => { const q = pr[(i + 1) % pr.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) pr = pr.slice().reverse();
    const n = pr.length, ins = pr.map((p, i) => { const a = pr[(i + n - 1) % n], c = pr[(i + 1) % n]; const l = (u, v) => { const dx = v[0] - u[0], dy = v[1] - u[1], k = Math.hypot(dx, dy) || 1; return [-dy / k, dx / k]; }; const n1 = l(a, p), n2 = l(p, c), kx = n1[0] + n2[0], ky = n1[1] + n2[1], k = Math.max(.5, (kx * kx + ky * ky) / 2); return [p[0] + kx / k * b, p[1] + ky / k * b]; });
    const at = (p, xx) => V(x + xx, y0 + p[1], z0 + p[0]); const tris = THREE.ShapeUtils.triangulateShape(ins.map((p) => new THREE.Vector2(p[0], p[1])), []);
    let per = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = pr[i], B = pr[j], IA = ins[i], IB = ins[j], L = Math.hypot(B[0] - A[0], B[1] - A[1]); const e = o.tread ? [per, per, per + L, per + L] : null; const q = [at(A, -W + b), at(A, W - b), at(B, W - b), at(B, -W + b)]; if (e) { this.tri(q[0], q[1], q[2], m, [e[0], e[1], e[2]]); this.tri(q[0], q[2], q[3], m, [e[0], e[2], e[3]]); } else this.quad(q[0], q[1], q[2], q[3], m, 0); per += L;
      this.quad(at(A, W - b), at(IA, W), at(IB, W), at(B, W - b), m, e ? per : 1); this.quad(at(A, -W + b), at(B, -W + b), at(IB, -W), at(IA, -W), m, e ? per : 1); }
    for (const t of tris) { const [a, c, d] = t.map((i) => ins[i]); this.tri(at(a, W), at(d, W), at(c, W), m); this.tri(at(a, W), at(c, W), at(d, W), { ...m, l: -99 }); this.tri(at(a, -W), at(c, -W), at(d, -W), m); }
    return this;
  }
  sphere(r, x, y, z, m, seg = 10, top = 0, sy = 1) { const R = Math.max(4, seg >> 1), P = (i, j) => { const a = i / seg * 6.2832, b = top ? j / R * Math.PI / 2 : j / R * Math.PI; return V(Math.sin(b) * Math.cos(a), Math.cos(b) * sy, Math.sin(b) * Math.sin(a)); }; for (let j = 0; j < R; j++) for (let i = 0; i < seg; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); const t = (q) => q.clone().multiplyScalar(r).add(V(x, y, z)); if (j) this.tri(t(a), t(b), t(c), m, 0, a, b, c); this.tri(t(a), t(c), t(d), m, 0, a, c, d); } return this; }
  // parabolic reflector opening towards +z, with a rim and a feed on three struts
  dish(r, dep, m, ms, seg = 28) { const P = (i, j) => { const a = i / seg * 6.28318, q = j / 6 * r; return V(Math.cos(a) * q, Math.sin(a) * q, dep * (q / r) ** 2); }, N = (i, j) => { const a = i / seg * 6.28318, k = 2 * dep * (j / 6) / r; return V(-Math.cos(a) * k, -Math.sin(a) * k, 1).normalize(); };
    for (let j = 0; j < 6; j++) for (let i = 0; i < seg; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), na = N(i, j), nb = N(i + 1, j), nc = N(i + 1, j + 1), nd = N(i, j + 1); this.tri(a, d, c, m, 0, na, nd, nc); if (j) this.tri(a, c, b, m, 0, na, nc, nb); }
    for (let i = 0; i < seg; i++) { const q = (n, k, z) => { const a = n / seg * 6.28318; return V(Math.cos(a) * r * k, Math.sin(a) * r * k, dep + z); }; this.quad(q(i, 1, 0), q(i, 1.05, 0), q(i + 1, 1.05, 0), q(i + 1, 1, 0), ms); this.quad(q(i, 1.05, 0), q(i, 1.05, -.09), q(i + 1, 1.05, -.09), q(i + 1, 1.05, 0), ms); } this.cyl(.09, .06, .3, 0, 0, dep * 2.4, 'z', ms, 8); for (let i = 0; i < 3; i++) this.at(0, 0, dep * .8, 0, () => this.at(r * .5 * Math.cos(i * 2.094), r * .5 * Math.sin(i * 2.094), dep * .7, 0, () => this.cyl(.018, .018, r * .55, 0, 0, 0, 'z', ms, 5))); return this; }
  geo() {
    const keep = []; for (let i = 0; i < this.m.length / 4; i += 3) if (this.m[i * 4] > -50) keep.push(i, i + 1, i + 2); const pk = (a, s) => { const o = new Float32Array(keep.length * s); keep.forEach((k, i) => { for (let j = 0; j < s; j++) o[i * s + j] = a[k * s + j]; }); return new THREE.BufferAttribute(o, s); };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', pk(this.p, 3)); g.setAttribute('normal', pk(this.n, 3)); g.setAttribute('aCol', pk(this.c, 3)); g.setAttribute('aMat', pk(this.m, 4)); g.setAttribute('aEdge', pk(this.e, 1)); { const u = new Float32Array(keep.length * 3); for (let i = 2; i < u.length; i += 3) u[i] = -1; g.setAttribute('aUv', new THREE.BufferAttribute(u, 3)); } if (this.b.some((x) => x)) g.setAttribute('aBone', pk(this.b, 1)); return g;
  }
}

const INF_VERT = /* glsl */`
  { float ph = aAnim.x, mv = aAnim.y, aim = aAnim.z, dead = aAnim.w; float sw = sin(ph) * .62 * mv, sw2 = sin(ph + 3.14159) * .62 * mv; float B = aBone; vec3 pv; float an = 0.;
    #define ROT(P, A) { float cs = cos(A), sn = sin(A); vec3 r_ = transformed - P; transformed = P + vec3(r_.x, r_.y * cs - r_.z * sn, r_.y * sn + r_.z * cs); vNf = vec3(vNf.x, vNf.y * cs - vNf.z * sn, vNf.y * sn + vNf.z * cs); }
    #define ROZ(P, A) { float cs = cos(A), sn = sin(A); vec3 r_ = transformed - P; transformed = P + vec3(r_.x * cs - r_.y * sn, r_.x * sn + r_.y * cs, r_.z); vNf = vec3(vNf.x * cs - vNf.y * sn, vNf.x * sn + vNf.y * cs, vNf.z); }
    float kn = aim * (1. - mv) * .0;
    if (B > 1.5 && B < 3.5) { if (B > 2.5) ROT(vec3(0., .50, .02), max(0., -sin(ph - .9)) * 1.05 * mv + kn) ROT(vec3(0., .94, 0.), -sw) }
    if (B > 3.5 && B < 5.5) { if (B > 4.5) ROT(vec3(0., .50, .02), max(0., -sin(ph + 2.24)) * 1.05 * mv + kn) ROT(vec3(0., .94, 0.), -sw2) }
    if (B < 1.5 || B > 5.5) { transformed.y += abs(cos(ph)) * .05 * mv; if (B > 5.5 && B < 7.5) ROT(vec3(0., 1.42, .05), mix(.55, 0., max(aim, 0.)) + sin(ph * 2.) * .05 * mv) ROT(vec3(0., .95, 0.), .16 * mv + .06 * aim) }
    // the fallen: on the back or the face, one knee drawn up, legs apart; a shouldered launcher (8) drops beside the body
    if (dead > 0.) { 
      #ifdef USE_INSTANCING
        vec2 at_ = instanceMatrix[3].xz;
      #else
        vec2 at_ = vec2(0.); // icons are drawn one by one
      #endif
      vec2 hs = fract(sin(vec2(dot(at_, vec2(12.99, 78.23)), dot(at_, vec2(39.35, 11.14)))) * 437.58); float f = min(dead * 1.9, 1.); f *= f; float back = hs.x < .62 ? -1. : 1., lie = smoothstep(.55, 1., f);
      if (B > 7.5) { float a = (hs.y - .5) * 2.4 * f, cs = cos(a), sn = sin(a); vec3 q = transformed - vec3(.19, 1.5, 0.); q.y *= mix(1., .75, f); transformed = vec3(q.x * cs + q.z * sn, q.y, -q.x * sn + q.z * cs) + mix(vec3(.19, 1.5, 0.), vec3(hs.x < .31 ? .85 : -.85, .13, back * 1.1), f); vNf = vec3(vNf.x * cs + vNf.z * sn, vNf.y, -vNf.x * sn + vNf.z * cs); }
      else {
        if (B > 1.5 && B < 5.5) { float s = B < 3.5 ? -1. : 1., own = B < 3.5 ? hs.y : 1. - hs.y; if (B > 4.5 || (B > 2.5 && B < 3.5)) ROT(vec3(0., .50, .02), own * own * 1.5 * lie) ROT(vec3(0., .94, 0.), -back * own * own * -.35 * lie) ROZ(vec3(0., .94, 0.), s * (.10 + .34 * own) * lie) transformed.z += back * -.09 * lie; }
        else ROZ(vec3(0., .94, 0.), (hs.y - .5) * .5 * lie)
        ROT(vec3(0., .1, back * .1), back * f * 1.5) transformed.y += (back < 0. ? .10 : .17) * f; } } }
`;
// aSw: pitch, roll and heave of the hull. With w above 1.5 the part is a turret, z is how far the barrel has slid back and w where it ends.
const SWAY_PARS = `attribute vec4 aSw; float swK(float y) { return aSw.w > 1.5 ? 0. : smoothstep(.35, 1.15, y); }
  vec3 swR(vec3 p, float k) { float a = aSw.x * k, b = aSw.y * k, c = cos(a), s = sin(a); p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z); c = cos(b); s = sin(b); p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y); return p; }
  vec3 swN(vec3 n, float y) { return swR(n, swK(y)); } vec3 swP(vec3 p) { if (aSw.w > 1.5) { p.z -= aSw.z * smoothstep(.42, .62, p.z / aSw.w); return p; } float k = swK(p.y); p.y -= .7; p = swR(p, k); p.y += .7 + aSw.z * k; return p; }`;
export function uberMaterial(assets, o = {}) {
  const inf = o.infantry; const U = { sA: { value: assets.surf.a }, sN: { value: assets.surf.n }, uGhost: { value: o.ghost ? 1 : 0 }, uPal: { value: o.pal || [0, 0, 0, 0].map(() => new THREE.Vector3()) }, uCab: { value: 0 }, kA: { value: assets.skins.a }, kN: { value: assets.skins.n } };
  const vp = `attribute vec3 aCol; attribute vec4 aMat; attribute float aEdge; attribute vec3 aUv; varying vec3 vKu; ${inf ? 'attribute float aBone; attribute vec4 aAnim;' : ''} attribute float aVel; varying float vVl; ${inf || o.building ? '' : SWAY_PARS} attribute vec4 aData; attribute vec3 aTeam; varying vec3 vC, vLP, vLN, vTeam; varying vec4 vMt, vDt; varying float vEd;\n`;
  const pre = `vec3 vNf = objectNormal; vC = aCol; vMt = aMat; vEd = aEdge; vLP = position; vLN = normal; vDt = aData; vTeam = aTeam; vKu = aUv; vVl = aVel;`;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: !!o.ghost, envMapIntensity: 1, side: inf ? THREE.FrontSide : THREE.DoubleSide });
  patch(m, { key: 'uber' + (inf ? 'i' : '') + (o.building ? 'b' : '') + (o.ghost ? 'g' : ''), uniforms: U, vpars: vp, vnormal: inf || o.building ? '' : 'objectNormal = swN(objectNormal, position.y);', project: null,
    vert: pre + (inf ? INF_VERT : o.building ? '' : 'transformed = swP(transformed);'), post: o.ghost ? '' : 'gl_FragColor.a = max(1., floor(vVl + .5));', fpars: /* glsl */`
    varying float vVl; precision highp sampler2DArray; uniform sampler2DArray sA, sN, kA, kN; varying vec3 vKu; vec2 uKn; uniform float uGhost; uniform vec3 uRim; uniform vec3 uPal[4]; varying vec3 vC, vLP, vLN, vTeam; varying vec4 vMt, vDt; varying float vEd; vec4 uN; float uR, uM; vec3 uE; vec2 uNn; int uAx;
    vec3 camoPal(vec3 p) { float a = texture2D(uNoise, vec2(p.x * .9 + p.y, p.z) * .062 + .13).r, b = texture2D(uNoise, vec2(p.x + p.y * .6, p.z * 1.1) * .074 + .57).g; vec3 k = uPal[0]; k = mix(k, uPal[1], smoothstep(.535, .55, a)); k = mix(k, uPal[2], smoothstep(.60, .615, b)); return mix(k, uPal[3], smoothstep(.655, .67, a * .5 + b * .5)); }
    // hard-edged woodland pattern for the baked models: broad patches of all four paints, brushed over with a slightly wandering edge
    vec3 camoHard(vec3 p) { vec2 q = vec2(p.x * .9 + p.y * .8, p.z + p.y * .35), w = (texture2D(uNoise, q * .9).rg - .5) * .16; q += w; float a = texture2D(uNoise, q * .085 + .13).r, b = texture2D(uNoise, q.yx * .10 + .57).g, d = texture2D(uNoise, q * .12 + .31).b; vec3 k = uPal[0]; k = mix(k, uPal[1], smoothstep(.497, .507, a)); k = mix(k, uPal[3], smoothstep(.575, .585, d)); return mix(k, uPal[2], smoothstep(.555, .565, b)); }
    float lscale(float l) { return l < .5 ? 1.6 : l < 1.5 ? .9 : l < 2.5 ? 5. : l < 4.5 ? 3. : l < 5.5 ? 2.2 : l < 6.5 ? 4. : l < 8.5 ? 3.2 : l < 9.5 ? 2.6 : l < 10.5 ? 2.4 : l < 11.5 ? 6. : 5.; }`,
    color: /* glsl */`{
      float L = floor(vMt.x + .5), F = floor(vMt.w + .5); vec3 an = abs(vLN); uAx = an.y > max(an.x, an.z) * 1.02 ? 1 : an.x > an.z ? 0 : 2; vec2 uv = uAx == 1 ? vLP.xz : uAx == 0 ? vec2(vLP.z, vLP.y) : vec2(vLP.x, vLP.y); if (uAx == 1 && (L == 7. || L == 8. || L == 3. || L == 4.)) uv = uv.yx; 
      ${'if ((L == 7. || L == 8.) && uAx != 1) uv.y *= 1.3;'}
      float sc = lscale(L); if (F == 5.) sc = 1.; vec3 tc = vec3(uv / sc, L); if (F > 9.5) tc.xy = vMt.yz; vec4 t = texture(sA, tc, uBias); uN = texture(sN, tc, uBias); vec4 n1 = texture2D(uNoise, uv * .13 + vLP.y * .07), n2 = texture2D(uNoise, uv * .53 + 3.7);
      vec3 c = vC * t.rgb * (L < .5 ? 1.9 : 1.); if (L < .5) c = vC * mix(vec3(1.), t.rgb * 1.95, .7); uR = clamp(uN.b * vMt.z * 1.25, .06, 1.); uM = vMt.y; uE = vec3(0.); uNn = uN.rg * 2. - 1.;
      if (F == 1.) c = camoPal(vLP) * mix(vec3(1.), t.rgb * 1.95, .55);
      vec4 k1 = texture(kA, vec3(vKu.xy, max(vKu.z, 0.)), uBias), k2 = texture(kN, vec3(vKu.xy, max(vKu.z, 0.)), uBias); uKn = vec2(0.);
      if (F > 6.5 && F < 8.5) { float av = F < 7.5 ? vC.g : vKu.y, cs = F < 7.5 ? vC.r : vKu.x; vec3 b = F < 7.5 ? k1.rgb * vC.b : vC; float lu = dot(b, vec3(.3, .59, .11)); b *= mix(1., .62, smoothstep(.22, .75, lu)); float q = lu / max(av, .02); vec3 rc = camoPal(vLP * ${inf ? '5.' : '1.'}) * clamp(pow(q, .8), .10, 1.4); c = mix(b, rc, cs); c *= mix(vec3(1.), t.rgb * 1.95, ${inf ? '.15' : '.38'}); uNn *= .6; if (F < 7.5) { uR = clamp(k2.b * mix(1., uN.b * 1.6, .4), .08, 1.); uKn = k2.rg * 2. - 1.; uKn *= ${o.building ? '.62 * min(1., .5 / max(length(uKn), .001))' : 'min(1., .8 / max(length(uKn), .001))'}; } uN.a = 1.; }
      // baked models: clean paint in the map's camouflage, steel tracks, rubber, shade in every gap, chips on every edge, dirt only where it collects
      float hAo = 1.; if (F == 9.) { float kd = floor(vEd + .5), ed = max(0., k2.a * 2. - 1.), cv = max(0., 1. - k2.a * 2.); hAo = k1.a; vec3 b = k1.rgb * vC.b; float lu = dot(b, vec3(.3, .59, .11)), q = clamp(pow(lu / max(vC.g, .02), .75), .42, 1.7); vec4 n3 = texture2D(uNoise, uv * 1.9 + vLP.y * .31); float hp = n2.r * .5 + n3.g * .5;
        uKn = k2.rg * 2. - 1.; uKn *= min(1., .9 / max(length(uKn), .001)); uNn *= .22; uR = clamp(k2.b, .3, .95); uM = .0; vec3 bare = vec3(.20, .19, .175);
        if (kd < .5) { c = mix(b, camoHard(vLP) * q, vC.r); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.12) * .66;
          float run = texture2D(uNoise, uAx == 1 ? uv * .31 : vec2(uv.x * 1.7, uv.y * .12)).g, sc = texture2D(uNoise, uv * vec2(3.1, .7) + n1.xy).r, sp = texture2D(uNoise, uv * 5.3 + .4).g; c *= mix(1.12, .62, smoothstep(.40, .68, run)); c *= mix(1., .55, smoothstep(.60, .68, sp) * .7); c = mix(c, c * 2.1 + .02, smoothstep(.635, .68, sc) * smoothstep(.45, .6, n2.g) * .55);
          c = mix(c, c * 1.7 + .022, smoothstep(.10, .5, ed) * .8); float chip = smoothstep(.50, .62, ed * .55 + hp * .42 + .04); c = mix(c, mix(vec3(.050, .036, .027), bare, step(.55, n3.r)), chip * .85); uM = chip * .5; uR = mix(uR, .42, chip); }
        else if (kd < 1.5) { c = mix(vec3(.050, .044, .038), vec3(.030, .028, .026), n2.r) * (.7 + .5 * q); float sh = smoothstep(.10, .5, ed); c = mix(c, vec3(.34, .32, .295), sh * .8); uM = .25 + .6 * sh; uR = mix(.72, .34, sh); }
        else if (kd < 2.5) { c = vec3(.026, .025, .024) * (.8 + .5 * n2.g); uR = .86; }
        else if (kd < 3.5) { c = vec3(.012, .016, .018); uR = .07; uNn *= .2; }
        else if (kd < 4.5) { c = mix(b, bare, .4); uM = .7; uR = .45; }
        else if (kd < 5.5) { c = b * ${inf ? '1.15' : '1.'}; uR = .93; } else { c = b * mix(.9, .6, n2.r); uR = mix(.9, .5, smoothstep(.1, .5, ed)); c = mix(c, c * 2. + .03, smoothstep(.12, .5, ed) * .6); }
        float low = smoothstep(${inf ? '.7, .05' : '1.35, .25'}, vLP.y + (n2.g - .5) * .9), dry = smoothstep(.30, .75, n3.b * .55 + n2.a * .45); vec3 mud = mix(vec3(.070, .049, .030), vec3(.150, .116, .078), dry);
        float dirt = max(smoothstep(.12, .75, cv) * (.35 + .5 * low), low * smoothstep(.50, .62, hp * .62 + n1.g * .2 + low * .22) * .85); dirt *= 1. - ed * .6; if (kd > 2.5 && kd < 3.5) dirt *= .3; dirt *= 1. - vDt.z; c = mix(c, mud, dirt); uR = mix(uR, mix(.92, .5, uWet * (1. - dry)), dirt); uM *= 1. - dirt; c = mix(c, vec3(.17, .145, .105), smoothstep(.75, .98, vLN.y) * smoothstep(.38, .7, n1.b * .6 + n2.b * .4) * .16);
        c *= mix(.42, 1., smoothstep(.05, .85, hAo)) * mix(1., .55, smoothstep(.15, .9, cv)); uN.a = hAo * mix(1., .5, cv); }
      ${o.building ? /* glsl */`// buildings made of scanned surfaces: rain streaks and faded patches hide the repeats, soot sits in the corners, plaster and paint wear off at the edges
      if (F > 9.5) { float kd = floor(vEd), mp = step(-.5, vKu.x), two = step(.1, fract(vKu.z)), dq = mix(.5, mix(k2.a, k2.r, two), mp), ed = max(0., dq * 2. - 1.), cv = max(0., 1. - dq * 2.); hAo = mix(1., mix(k1.a, k2.g, two), mp) * min(1., fract(vEd) * 1.02); float hp = n2.r * .6 + n1.b * .4; uKn = uNn; uNn = vec2(0.); uR = clamp(uN.b, .3, 1.); uM = 0.; bool wall = uAx != 1;
        if (kd < 1.5) { if (kd > .5) { c = vC * mix(vec3(1.), t.rgb * 1.95, .5); uR = .62; uKn *= .3; } float run = texture2D(uNoise, wall ? vec2(uv.x * .9 + vLP.y * .02, uv.y * .07) : uv * .23).g, fine = texture2D(uNoise, wall ? vec2(uv.x * 3.1, uv.y * .22 + .3) : uv * 1.3).r;
          c *= mix(1.16, .74, smoothstep(.36, .66, n1.r * .65 + n2.a * .35)); c *= mix(1.06, .68, smoothstep(.46, .70, run * .7 + fine * .3) * (wall ? .85 : .6)); c = mix(c, c * 1.4 + .012, smoothstep(.12, .6, ed) * smoothstep(.34, .58, hp) * .7);
          float top = smoothstep(.45, .8, vLN.y); c = mix(c, vec3(.060, .062, .034) * (.6 + n2.b), top * smoothstep(.54, .74, n1.a * .5 + n2.r * .35 + cv * .4) * .5);
          float low = smoothstep(1.25, .1, vLP.y + (n2.g - .5) * .9 + (n1.g - .5) * .6), dirt = max(low * .62, smoothstep(.1, .7, cv) * (.30 + .4 * low)); c = mix(c, mix(vec3(.066, .048, .031), vec3(.13, .102, .070), n2.b), dirt); uR = mix(uR, .92, dirt); }
        else if (kd < 3.5) { float id = fract(sin(dot(floor(vLP * 1.7 + .01), vec3(12.99, 78.23, 37.7))) * 4375.5); c = vec3(.010, .013, .014) + vec3(.030, .027, .022) * smoothstep(.45, .8, n2.r + (1. - hAo) * .3); uR = .05 + .22 * smoothstep(.5, .8, n2.g); uKn = (vec2(id, fract(id * 7.3)) - .5) * .05; }
        else { c = vC * .4; uE = vC * uGlow * (1.1 + 1.3 * smoothstep(.3, .7, n2.g)); uR = .2; uKn = vec2(0.); }
        c *= mix(.34, 1., smoothstep(.04, .92, hAo)) * mix(1., .55, smoothstep(.1, .85, cv)); uN.a = hAo; }` : ''}
      if (F == 2.) c = mix(vTeam, vec3(dot(vTeam, vec3(.33))), .22) * (.34 + .5 * t.r) * (.7 + .45 * n2.r); 
      if (F == 3.) { uR = .06; uNn *= .1; c = vC; uM = .0; }
      if (F == 4.) { uE = vC * 6. * uGlow * (.85 + .15 * sin(uTime * 3. + vLP.x)); c = vC; }
      if (F == 5.) { float s = fract((vEd + vDt.y) * 5.2); float gr = smoothstep(.0, .12, s) * smoothstep(.62, .5, s); c = mix(vec3(.012), vec3(.075, .068, .06), gr); c = mix(c, vec3(.13, .10, .07), smoothstep(.45, .7, n2.g) * .6); uM = .55 * gr; uR = mix(.95, .5, gr); uNn = vec2(0., (s < .3 ? 1. : s > .5 ? -1. : 0.) * .5); }
      if (F != 5. && F != 3. && F != 4. && F < 8.5) {
        float isV = step(L, 1.5); // weathering: edge wear, streaks, mud creeping up from the ground
        float wear = clamp(vEd, 0., 1.) * smoothstep(.45, .7, n2.r + n1.b * .25); c = mix(c, mix(c * 1.6 + .03, vec3(.30, .29, .27), uM * .5 + .2), wear * .55 * isV); c = mix(c, c * 1.22, clamp(vEd, 0., 1.) * .5 * (1. - isV));
        float grime = smoothstep(.36, .72, n1.r) * (uAx == 1 ? .55 : .7); c *= 1. - grime * .6; float lum = dot(c, vec3(.33)); c = mix(c, vec3(lum), .06);
        // rust: blooms on flat metal, vertical runs on walls, heavier on corrugated sheet
        float rs = texture2D(uNoise, uAx == 1 ? uv * .19 + 1.3 : vec2(uv.x * .55 + vLP.z * .11, uv.y * .035 + .4)).b; float rb = texture2D(uNoise, uv * .9 + .77).r; float sheet = (L == 3. || L == 4.) ? 1. : 0.; float ru = smoothstep(${o.building ? '.60, .76' : '.66, .80'}, rs * .72 + rb * .34 + sheet * .10 + clamp(vEd, 0., 1.) * .10) * ${o.building ? '(isV * .55 + sheet * .9 + .12)' : inf ? '0.' : '.55'}; ru = min(ru, 1.) * (F > 6.5 ? .62 * smoothstep(.25, .7, n2.g * .6 + n1.a * .4 + ru * .2) : 1.); c = mix(c, mix(vec3(.085, .036, .018), vec3(.165, .078, .036), n2.a) * (.55 + t.r * .9), ru * .9); uR = mix(uR, .92, ru); uM *= 1. - ru; float mudH = smoothstep(${inf ? '.9' : o.building ? '1.5' : '2.05'}, ${inf ? '.1' : '.35'}, vLP.y + (n2.g - .5) * ${inf ? '.5' : '1.5'} + (n1.g - .5) * .9) * ${o.building ? '.55' : '.95'};
        ${o.building || inf ? '' : 'mudH = max(mudH, smoothstep(.60, .74, n2.r * .6 + n1.a * .4 - vLP.y * .06) * .45);'} mudH *= 1. - ${o.building || inf ? '0.' : 'vDt.z'}; float wetMud = uWet * step(.5, n2.a); c = mix(c, vec3(.088, .060, .034) * (.5 + n2.b * .9), mudH * (1. - .45 * uSnow)); uR = mix(uR, mix(.95, .5, wetMud), mudH); uM *= 1. - mudH;
        if (uAx == 1 && ${o.building ? '1' : '0'} == 1) c *= .8 + .35 * n1.a; }
      vec3 wN = normalize((vec4(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), 0.) * viewMatrix).xyz); ${o.building ? `if (F > 6.5 && F < 9.5) { c.b = min(c.b, max(c.r, c.g) * .97); float top = smoothstep(.8, .97, wN.y); float gr = smoothstep(.30, .66, n1.g * .5 + n2.a * .5); c *= mix(vec3(1.), mix(vec3(.66, .62, .55), vec3(.30, .275, .24), gr), top); }` : ''} float snow = uSnow * ${o.building ? 'smoothstep(.45, .72, wN.y) * (1. - smoothstep(.12, .4, fwidth(wN.y)))' : 'smoothstep(.55, .9, wN.y)'} * smoothstep(.35, .55, n1.g * .6 + n2.a * .4 + ${o.building ? '.12' : '-.1'}) * (F == 2. ? .25 : F < 2.5 ? 1. : F == 6. ? .8 : F > 6.5 ? ${o.building ? '1.' : '.34'} : 0.) ${inf ? '* .3' : ''}; c = mix(c, vec3(${o.building ? '.44, .475, .52' : '.52, .56, .61'}), snow); uR = mix(uR, .8, snow); uM *= 1. - snow; uNn *= 1. - snow * .7; uKn *= 1. - snow * .7; float flt = smoothstep(.93, .985, wN.y); // water only stands on flat tops, it runs off a pitched roof
      ${o.building ? `if (F > 6.5 && F < 9.5) { float pit = smoothstep(.35, .55, wN.y) * (1. - flt) * (1. - snow); c = mix(c, vec3(min(vC.g * vC.b, .2)) * vec3(1., .95, .88), pit * (F < 7.5 ? .34 : 0.)) * (1. - pit * .42); float lm = dot(c, vec3(.3, .59, .11)), pale = pit * smoothstep(.10, .20, lm); c *= mix(1., min(1., (.105 + .30 * max(0., lm - .105)) / max(lm, .001)), pit); vec4 st = texture2D(uNoise, vec2(wN.x * wN.x > wN.z * wN.z ? vLP.z : vLP.x, vLP.y * .16) * .31 + .21); c = mix(c, mix(vec3(.10, .043, .020), vec3(.17, .085, .042), n2.a) * (.7 + .6 * n2.r), pale * smoothstep(.50, .74, st.r * .62 + n2.g * .30 + n1.r * .14) * .8); uNn *= 1. - pit * .6; uKn *= 1. - pit * .62; uR = max(uR, pit * .6); }
      if (F < 2.5 && flt > .1 && vLP.y > 2.2) { float flt0 = flt; flt *= 1. - snow; // roofing felt: overlapping strips, tarred joints, patched and stained
        float rw = vLP.x / 1.15, rl = abs(fract(rw) - .5), rid = fract(sin(floor(rw) * 91.7) * 4375.5); float seam = smoothstep(.455, .485, rl + (n2.g - .5) * .02); float cr = smoothstep(.47, .495, abs(fract(vLP.z / 5.5 + rid) - .5)); float pt = step(.80, fract(sin(dot(floor(vLP.xz / vec2(2.3, 1.7) + rid), vec2(12.98, 78.2))) * 43758.5));
        c *= mix(1., (.80 + rid * .34) * (1. - .55 * max(seam, cr)) * (1. - pt * .28), flt); c = mix(c, vec3(.075, .078, .045), flt * smoothstep(.52, .82, n1.a * .5 + n2.r * .3 + n2.g * .2 + seam * .05) * .55); uR = mix(uR, .55, seam * flt); flt = flt0; }` : ''}
      c *= mix(1., .68, uWet * step(F, 4.5)); uR = mix(uR, uR * .36, uWet * (F == 6. ? .12 : uAx == 1 ? 1. : .7)); if (uAx == 1) uR = mix(uR, .12, uWet * flt * smoothstep(.56, .66, n1.b * .6 + n2.g * .4) * .8); uR = max(uR, F > 9.5 ? (vEd > 2.5 && vEd < 4. ? .05 : mix(uAx == 1 ? .56 : .42, .14, flt * uWet)) : F == 9. ? (vEd > 2.5 && vEd < 3.5 ? .06 : .3) : F > 6.5 ? ${o.building ? 'mix(mix(.44, .86, smoothstep(.35, .55, wN.y)), .22, flt)' : inf ? '.46' : '.58'} : ${o.building ? '.12' : '.26'});
      ${o.building || inf ? '' : 'if (F > 6.5 && F < 8.5) { float lm = dot(c, vec3(.3, .59, .11)); c *= min(1., (.185 + .30 * max(0., lm - .185)) / max(lm, .001)); c = max(mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.22), 0.); }'}
      float dm = vDt.x; ${o.building ? `if (F > 9.5 && dm > .12) { // shelled building: soot spreads from the hits, and the worst hits go right through roof and wall
        vec2 hq = vLP.xz * .085 + vLP.y * vec2(.041, .057); float h = texture2D(uNoise, hq + .37).r * .72 + texture2D(uNoise, hq * 3.7).g * .28, lim = mix(.72, .575, smoothstep(.12, .62, dm)) + smoothstep(2.4, .9, vLP.y) * .3; if (h > lim) discard;
        float ch = smoothstep(lim - .13, lim - .015, h + (n2.g - .5) * .05); c = mix(c, vec3(.016, .014, .013) + c * .07, ch * .95); uR = mix(uR, .95, ch); uE *= 1. - ch; dm = min(.95, dm * 1.35); }` : ''} if (dm > .01) { float s = smoothstep(1. - dm * 1.05, 1.12 - dm * .8, n1.r * .55 + n2.r * .45); c = mix(c, vec3(.014, .012, .011) + c * .10, s * .94); uR = mix(uR, .95, s); uM *= 1. - s * .8; uE *= 1. - step(.5, dm);
        ${o.building || inf ? '' : `// a burnt-out hull: soot in the lee, paint gone to scale and orange rust, pale ash on top, seams that glow until it cools
        float bu = smoothstep(.55, .95, dm); if (bu > 0.) { vec4 n3 = texture2D(uNoise, uv * 1.31 + vLP.y * .23 + 1.9); float pt = n1.r * .30 + n2.g * .42 + n3.r * .28, fn = t.g * 1.2; vec3 sc = mix(vec3(.013, .012, .0115), vec3(.044, .025, .016), smoothstep(.40, .72, pt)); sc = mix(sc, vec3(.080, .040, .021), smoothstep(.50, .80, pt + (fn - .5) * .40) * .75);
          sc = mix(sc, vec3(.074, .071, .068), smoothstep(.42, .80, n2.r * .4 + n3.g * .6 + (fn - .5) * .25) * smoothstep(.35, .9, vLN.y) * .65); sc *= .55 + .75 * fn; sc *= mix(.45, 1., smoothstep(0., 1.3, vLP.y)); c = mix(c, sc, bu); uR = mix(uR, .92, bu); uM *= 1. - bu * .9;
          float em = smoothstep(.030, .0, abs(n2.r - .5)) * smoothstep(.54, .68, n1.b * .6 + n3.b * .4); uE += vec3(1., .20, .03) * em * vDt.z * bu * (1.1 + .5 * sin(uTime * 3.1 + vLP.x * 4. + vLP.z * 2.3)) * .55; }`} }
      ${o.building ? 'if (vDt.y < .999) { float top = vDt.y * vDt.z; if (vLP.y > top + (n2.r - .5) * .5) discard; uE += vec3(1., .55, .2) * smoothstep(.35, .0, top - vLP.y) * 1.2 * n2.g; }' : ''}
      c += vec3(1., .85, .7) * vDt.w * .25; diffuseColor.rgb = c; ${o.ghost ? 'diffuseColor.rgb = mix(vec3(.25, 1., .35), vec3(1., .16, .1), vDt.w); diffuseColor.a = .5; uE = diffuseColor.rgb * .35;' : ''} }`,
    rough: 'roughnessFactor = uR;', metal: 'metalnessFactor = uM;', emissive: `totalEmissiveRadiance += uE;
      { // the open sky catches every edge that turns away from the viewer: this lifts a hull or a roof line off the ground behind it
        vec3 Vn = normalize(vViewPosition), wr = inverseTransformDirection(normal, viewMatrix); float fr = pow(1. - clamp(dot(normal, Vn), 0., 1.), 3.); totalEmissiveRadiance += uRim * fr * smoothstep(-.3, .6, wr.y) * (.05 + diffuseColor.rgb) * (1. - .6 * uR); }`, ao: 'reflectedLight.indirectDiffuse *= mix(1., uN.a, .7) * mix(.62, 1., smoothstep(0., .9, vLP.y));',
    normal: /* glsl */`{ vec3 ln = normalize(vLN), T = uAx == 0 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), Bt = uAx == 1 ? vec3(0., 0., 1.) : vec3(0., 1., 0.); T = normalize(T - ln * dot(T, ln)); Bt = normalize(Bt - ln * dot(Bt, ln)); vec3 dT = dFdx(vLP), dB = dFdy(vLP);
      // tangent frame in view space reconstructed from derivatives of the local position
      vec3 vx = dFdx(-vViewPosition), vy = dFdy(-vViewPosition); float a = dot(dT, T), b = dot(dT, Bt), c2 = dot(dB, T), d = dot(dB, Bt), det = a * d - b * c2; if (abs(det) > 1e-12) { vec3 vT = (vx * d - vy * b) / det, vB = (vy * a - vx * c2) / det; normal = normalize(normal + (normalize(vT) * uNn.x + normalize(vB) * uNn.y) * ${o.building ? '.85' : '.5'}); }
      if (vKu.z > -.5) { vec2 ku = vMt.w > 9.5 ? vMt.yz : vKu.xy, ux = dFdx(ku), uy = dFdy(ku); float dt = ux.x * uy.y - uy.x * ux.y; if (abs(dt) > 1e-14) { vec3 vT = normalize((vx * uy.y - vy * ux.y) / dt), vB = normalize((vy * ux.x - vx * uy.x) / dt); normal = normalize(normal + (vT * uKn.x + vB * uKn.y) * 1.1); } } }`,
    hook: (s) => { s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', inf ? '' : '#include <defaultnormal_vertex>').replace('#include <normal_vertex>', inf ? '' : '#include <normal_vertex>'); if (inf) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'objectNormal = vNf;\n#include <defaultnormal_vertex>\n#include <normal_vertex>\n#include <project_vertex>'); } });
  // when infantry normals move after begin_vertex the project hook has already been expanded, so patch it here
  if (inf) { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old(s, r); if (!s.vertexShader.includes('objectNormal = vNf;')) s.vertexShader = s.vertexShader.replace(pre + INF_VERT, pre + INF_VERT + '\nobjectNormal = vNf;\n#include <defaultnormal_vertex>\n#include <normal_vertex>\n'); }; }
  m.userData.u = U;
  const dp = depthPatch({ key: 'uber' + (inf ? 'i' : '') + (o.building ? 'b' : ''), vpars: inf ? 'attribute float aBone; attribute vec4 aAnim;\n' : o.building ? 'attribute vec4 aData; varying vec3 vH;\n' : SWAY_PARS + '\n', vert: inf ? 'vec3 vNf = vec3(0., 1., 0.);' + INF_VERT : o.building ? 'vH = vec3(position.y, aData.y, aData.z);' : 'transformed = swP(transformed);', fpars: o.building ? 'varying vec3 vH;\n' : '', frag: o.building ? 'if (vH.y < .999 && vH.x > vH.y * vH.z) discard;' : '' });
  m.userData.depth = dp; return m;
}
