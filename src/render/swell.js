// The swell of the sea: four long waves that really lift the water. The same sum is worked out twice, in the shader that bends the
// water and here for the ships that ride on it, so a hull always sits on the wave that is drawn under it.
import * as THREE from 'three';
import { G, HALF_GLSL } from './globals.js';
import { HALF, HN, N } from '../sim/map.js';
// length in metres, height of the crest, angle to the wind, phase. Speed follows from the length, as in deep water
const WAVES = [[36, .74, .0, 0], [22, .46, .42, 1.7], [13.5, .22, -.55, 4.0], [8.2, .09, .95, 2.2]]; let R = N; // one value per map cell for how much of the swell gets here
const F = WAVES.map(([l, a, , ph]) => { const k = 6.28318 / l; return { k, a, w: Math.sqrt(9.8 * k) * .82, ph }; });
export const TOP = WAVES.reduce((s, w) => s + w[1], 0);
const n = (v) => v.toFixed(5);
export const SWELL_GLSL = HALF_GLSL + /* glsl */`uniform sampler2D uSwell; uniform float uSwK;
float swAmp(vec2 p) { return texture2D(uSwell, p / (uHalf * 2.) + .5).r * uSwK; }
// height and slope. A little of the double frequency makes crests narrow and troughs wide
vec3 swell(vec2 p, vec2 wd, float t) { float A = swAmp(p); vec3 r = vec3(0.); if (A < .002) return r; wd = normalize(wd); float f, c, s; vec2 d;
${WAVES.map(([, , an], i) => `  d = vec2(wd.x * ${n(Math.cos(an))} - wd.y * ${n(Math.sin(an))}, wd.x * ${n(Math.sin(an))} + wd.y * ${n(Math.cos(an))}); f = dot(p, d) * ${n(F[i].k)} - t * ${n(F[i].w)} + ${n(F[i].ph)}; c = cos(f); s = sin(f); r.x += ${n(F[i].a)} * (c + .22 * (2. * c * c - 1.)); r.yz -= d * ${n(F[i].a * F[i].k)} * s * (1. + .88 * c);`).join('\n')}
  return r * A; }
`;
// A square of sea that repeats without a seam: a few hundred small waves of a wind sea added up. Red and green: slope, blue: height, alpha: where water piles up and breaks
const RN = 512; export const RIP = 1.1; let ripT = null;
export function ripples() {
  if (ripT) return ripT; let sd = 9; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, M = RN * RN, h = new Float32Array(M), sx = new Float32Array(M), sy = new Float32Array(M), jx = new Float32Array(M), cx = new Float32Array(RN), dx = new Float32Array(RN), T = 6.283185307179586;
  for (let i = 0; i < 150; i++) { // the wind blows along x here; waves run up to 70 degrees off it, short ones more freely
    const q = Math.pow(rnd(), 1.5), len = 2 + q * 44, an = (rnd() + rnd() - 1) * (.75 + q * .6), kx = Math.round(Math.cos(an) * len), ky = Math.round(Math.sin(an) * len), k = Math.hypot(kx, ky); if (!k) continue; const a = Math.pow(k, -1.62) * (.6 + rnd() * .8), ph = rnd() * T; for (let x = 0; x < RN; x++) { const f = kx * x / RN * T + ph; cx[x] = Math.cos(f); dx[x] = Math.sin(f); }
    for (let y = 0; y < RN; y++) { const g = ky * y / RN * T, c = Math.cos(g), s = Math.sin(g), o = y * RN; for (let x = 0; x < RN; x++) { const C = cx[x] * c - dx[x] * s, S = dx[x] * c + cx[x] * s; h[o + x] += a * C; sx[o + x] -= a * kx * S; sy[o + x] -= a * ky * S; jx[o + x] += a * k * C; } }
  }
  const rms = (v) => Math.sqrt(v.reduce((s, q) => s + q * q, 0) / M), H = rms(h), G_ = Math.sqrt(rms(sx) ** 2 + rms(sy) ** 2), J = rms(jx), d = new Uint8Array(M * 4), b = (v) => Math.max(0, Math.min(255, Math.round(v * 255))); for (let i = 0; i < M; i++) { const up = 1 + .30 * h[i] / H; d[i * 4] = b(sx[i] / G_ * .30 * up / RIP + .5); d[i * 4 + 1] = b(sy[i] / G_ * .30 * up / RIP + .5); d[i * 4 + 2] = b(h[i] / H * .17 + .5); d[i * 4 + 3] = b(jx[i] / J * .17 + .5); }
  ripT = new THREE.DataTexture(d, RN, RN, THREE.RGBAFormat); ripT.wrapS = ripT.wrapT = THREE.RepeatWrapping; ripT.magFilter = THREE.LinearFilter; ripT.minFilter = THREE.LinearMipmapLinearFilter; ripT.anisotropy = 4; ripT.generateMipmaps = true; ripT.needsUpdate = true; return ripT;
}
export const calm = (hl) => Math.min(1, Math.pow(8.2 / hl, 2));
export class Swell {
  constructor(H, k = 1) { R = N; // how far every cell is from the nearest beach decides how high the sea runs there
    const D = new Float32Array(R * R).fill(1e6), at = (x, z) => H[Math.min(HN - 1, z * 2 + 1) * HN + Math.min(HN - 1, x * 2 + 1)]; for (let z = 0; z < R; z++) for (let x = 0; x < R; x++) if (at(x, z) > -1.1) D[z * R + x] = 0;
    const go = (i, x, z, a, b, c) => { const q = x + a, r = z + b; if (q >= 0 && r >= 0 && q < R && r < R) { const v = D[r * R + q] + c; if (v < D[i]) D[i] = v; } }; for (let z = 0; z < R; z++) for (let x = 0; x < R; x++) { const i = z * R + x; go(i, x, z, -1, 0, 1); go(i, x, z, 0, -1, 1); go(i, x, z, -1, -1, 1.41); go(i, x, z, 1, -1, 1.41); } for (let z = R - 1; z >= 0; z--) for (let x = R - 1; x >= 0; x--) { const i = z * R + x; go(i, x, z, 1, 0, 1); go(i, x, z, 0, 1, 1); go(i, x, z, 1, 1, 1.41); go(i, x, z, -1, 1, 1.41); }
    this.a = new Uint8Array(R * R); for (let i = 0; i < R * R; i++) { const v = Math.min(1, Math.max(0, (D[i] - 1.5) / 7)); this.a[i] = Math.round(v * v * (3 - 2 * v) * 255); } const t = this.tex = new THREE.DataTexture(this.a, R, R, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    this.k = k; G.uSwell.value = t; G.uSwK.value = k; const w = G.uWind.value, l = Math.hypot(w.x, w.y) || 1, wx = w.x / l, wz = w.y / l; this.w = WAVES.map(([, , an], i) => ({ ...F[i], x: wx * Math.cos(an) - wz * Math.sin(an), z: wx * Math.sin(an) + wz * Math.cos(an) }));
  }
  amp(x, z) { const u = Math.min(R - 1.001, Math.max(0, (x / (HALF * 2) + .5) * R - .5)), v = Math.min(R - 1.001, Math.max(0, (z / (HALF * 2) + .5) * R - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, A = this.a, o = j * R + i; return ((A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + R] * (1 - a) + A[o + R + 1] * a) * b) / 255 * this.k; }
  // how far the water stands above its level at this place now
  h(x, z) { const A = this.amp(x, z); if (A < .002) return 0; const t = G.uTime.value; let r = 0; for (const w of this.w) { const c = Math.cos((x * w.x + z * w.z) * w.k - t * w.w + w.ph); r += w.a * (c + .22 * (2 * c * c - 1)); } return r * A; }
  // A hull floats: the water under its length and width pushes it up and turns it, and its own weight keeps it going. s keeps the state.
  // The waves are 8 to 36 m long. A boat goes up and down with each of them, a battleship lies across several at once and has forty times the weight: the longer the hull, the less of it all arrives (calm)
  ride(s, x, z, hd, hl, hw, dt) {
    const fx = Math.sin(hd), fz = Math.cos(hd), P = (l, w) => this.h(x + fx * hl * l + fz * hw * w, z + fz * hl * l - fx * hw * w); const b2 = P(.85, 0), b1 = P(.45, 0), m = P(0, 0), a1 = P(-.45, 0), a2 = P(-.85, 0), side = Math.max(hw, 2.2), l = this.h(x + fz * side, z - fx * side), r = this.h(x - fz * side, z + fx * side);
    const up = (b2 + a2) * .16 + (b1 + a1) * .22 + m * .24, pi = Math.atan(((b2 - a2) * .85 + (b1 - a1) * .45) / (2 * hl * (.85 * .85 + .45 * .45))), ro = Math.atan((l - r) / (2 * side)); if (!s.rd) s.rd = [up, 0, pi, 0, ro, 0]; const q = s.rd, k = Math.sqrt(8.6 / hl), c = calm(hl), W = [3.6 * k, 3.1 * k, 2.6 * k * Math.sqrt(c)], Z = [.30, .30, .16], T = [up * Math.sqrt(c), pi * c, ro * c];
    let left = Math.min(dt, .2); while (left > 1e-5) { const h = Math.min(left, 1 / 60); left -= h; for (let i = 0; i < 3; i++) { q[i * 2 + 1] += ((T[i] - q[i * 2]) * W[i] * W[i] - 2 * Z[i] * W[i] * q[i * 2 + 1]) * h; q[i * 2] += q[i * 2 + 1] * h; } }
    s.dip = b2 - (q[0] + Math.tan(q[2]) * hl * .85); /* water at the bow above where the bow floats: it digs in */ return q;
  }
  dispose() { this.tex.dispose(); G.uSwell.value = null; }
}
