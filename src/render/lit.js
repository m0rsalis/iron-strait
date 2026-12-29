// Smoke and dust in the light of lamps, fires and flashes. The lights of lights.js only fall on what stands in the depth picture, and smoke
// does not: at night it would hang as a black blot over ground that is brightly lit. So the lights on view are added up once a frame on a
// coarse grid laid over the ground, and every puff looks up how bright it is where it floats.
import * as THREE from 'three';
import { G } from './globals.js';
// A lamp lights its pool evenly. The flash of a gun or a shell is fierce at its source and dies away quickly: with the falloff of a lamp a burst of rifle
// fire lay on the night grass as a flat yellow disc. BURST: how much brighter at the source, how fast it falls
export const BURST = [1.5, 14];
export const NG = 48, TOP = 8; // cells along one side; the brightest value the grid can hold
// P, C, D: place and reach, colour, direction and cosine of the beam of n lights, four numbers each. out: bytes, square roots of the light.
export function gather(sum, P, C, D, n, x0, z0, cell) {
  sum.fill(0); for (let l = 0; l < n; l++) {
    const j = l * 4, x = P[j], y = 2.2, z = P[j + 2], R = P[j + 3], R2 = R * R, w = D[j + 3], beam = w > -.5, dl = beam ? Math.hypot(D[j], D[j + 1], D[j + 2]) || 1 : 1, a0 = Math.max(0, Math.ceil((x - R - x0) / cell - .5)), a1 = Math.min(NG - 1, Math.floor((x + R - x0) / cell - .5)), b0 = Math.max(0, Math.ceil((z - R - z0) / cell - .5)), b1 = Math.min(NG - 1, Math.floor((z + R - z0) / cell - .5));
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
      const dx = x0 + (a + .5) * cell - x, dz = z0 + (b + .5) * cell - z, d2 = dx * dx + dz * dz + y * y; let f = 1 - d2 / R2; if (f <= 0) continue; f *= f; if (w < -1.5) f *= BURST[0] / (1 + BURST[1] * d2 / R2);
      if (beam) { let k = D[j + 1] < -.9 * dl ? 1 : (dx * D[j] + dz * D[j + 2]) / (Math.sqrt(dx * dx + dz * dz) * Math.hypot(D[j], D[j + 2]) || 1); /* a lamp hanging down lights the air all round its foot */ k = Math.max(0, Math.min(1, (k - w) / (1 - w))); k = k * k * (3 - 2 * k); f *= Math.min(1, k * k * 1.5); }
      const i = (b * NG + a) * 3; sum[i] += C[j] * f; sum[i + 1] += C[j + 1] * f; sum[i + 2] += C[j + 2] * f;
    }
  } return sum;
}
// Square roots, so that weak light keeps its steps. What is too bright for the grid is dimmed as a whole: cut off channel by channel, fire would turn green.
export function pack(o, j, r, g, b) { const k = 1 / Math.max(TOP, r, g, b); o[j] = Math.sqrt(r * k) * 255; o[j + 1] = Math.sqrt(g * k) * 255; o[j + 2] = Math.sqrt(b * k) * 255; }
export class Lit {
  constructor() { this.sum = new Float32Array(NG * NG * 3); this.im = new Uint8Array(NG * NG * 4).fill(255); const t = this.t = new THREE.DataTexture(this.im, NG, NG); t.magFilter = t.minFilter = THREE.LinearFilter; G.uLit.value = t; }
  update(lamps, view) {
    const half = view.r, cell = half * 2 / NG, x0 = view.x - half, z0 = view.z - half, s = gather(this.sum, ...lamps.at.map((a) => a.array), lamps.n, x0, z0, cell), o = this.im;
    for (let i = 0, j = 0; i < s.length; i += 3, j += 4) pack(o, j, s[i], s[i + 1], s[i + 2]);
    for (let i = 0; i < NG; i++) for (const k of [i, (NG - 1) * NG + i, i * NG, i * NG + NG - 1]) o[k * 4] = o[k * 4 + 1] = o[k * 4 + 2] = 0; /* nothing beyond the rim */
    G.uLitB.value.set(x0, z0, 1 / (half * 2)); this.t.needsUpdate = true;
  }
  dispose() { this.t.dispose(); }
}
// how much more sky light smoke gets by night (night: 0..1, sky: its green part). The ground under the moon is lit far more than the bare sky colour says, and
// smoke has to keep up with it: the darker the sky, the more
// It sets in when it really gets dark: on a rainy day with a few lamps on (night .6) it made all dust bright yellow.
export const boost = (night, sky) => { const q = Math.max(0, Math.min(1, (night - .6) / .4)); return q * q * (3 - 2 * q) * Math.min(12, 1.1 / Math.max(.01, sky)); };
// GLSL: the light at a place on the ground
export const LIT = `uniform sampler2D uLit; uniform vec3 uLitB; vec3 litAt(vec2 p) { vec3 c = texture2D(uLit, (p - uLitB.xy) * uLitB.z).rgb; return c * c * ${TOP.toFixed(1)}; }\n// moonlight on smoke, nearly without its blue: next to ground in lamp light it would look like ink. n: uLitN\nvec3 moon(vec3 c, float n) { return mix(c, dot(c, vec3(.30, .55, .15)) * vec3(1.10, 1., .86), .85 * min(1., n * .3)); }\n`;
