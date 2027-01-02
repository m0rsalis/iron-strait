// What presses on trees and grass besides the wind of the map: the front of a blast, and the air under a rotor.
//
// Both are kept in one small map of the land around the view, metres of push at every knot, x and z. The picture of the landscape
// (plate.js) and the few trees drawn live (terrain.js) look it up once, so ten shells cost no more than one.
//
// The map goes round in a circle: a spot of the world always falls on the same knot, and nothing has to be moved when the view
// moves. A view is never as wide as the map, so no spot is seen twice.
import * as THREE from 'three';
import { G } from './globals.js';

export const KNOTS = 128, STEP = 2.5, SPAN = KNOTS * STEP;
const FRONT = 62, // metres a second. A real one is five times as fast and nobody would see it pass
  MOST = 5.8, LIFE = 3.4;

export const PUSH_GLSL = /* glsl */`uniform sampler2D uPush; uniform float uPushOn; vec4 pushAt(vec2 p) { return textureLod(uPush, p / ${SPAN.toFixed(1)}, 0.); }\n`;

// How hard the front pushes at r metres from a blast of strength s, t seconds after it went off: away from it at once, then back
// and forth until it settles. w: a tree here swings a little faster or slower than one over there.
export function front(s, r, t, w = 0) {
  const a = t - r / FRONT; if (a <= 0 || a > LIFE) return 0; const reach = s * 6.4, q = r / reach; if (q > 1.6) return 0;
  return s * 2.5 * Math.exp(-q * q * 1.9) * (1 - Math.exp(-a * 8.5)) * Math.exp(-a * 1.55) * Math.cos(a * (4.7 + w));
}
// The same from two short tables, for the map: five thousand knots under every large shell asked for three exponentials each
const TE = new Float32Array(514), TA = new Float32Array(514); for (let i = 0; i < 514; i++) { const a = i / 512 * LIFE; TE[i] = Math.exp(-i / 512 * 2.56 * 1.9); TA[i] = (1 - Math.exp(-a * 8.5)) * Math.exp(-a * 1.55); }
const look = (T, v) => { const i = v | 0; return T[i] + (T[i + 1] - T[i]) * (v - i); };
export function quick(s, r, t, w = 0) { const a = t - r / FRONT; if (a <= 0 || a > LIFE) return 0; const q = r / (s * 6.4); return q > 1.6 ? 0 : s * 2.5 * look(TE, q * q * 200) * look(TA, a * (512 / LIFE)) * Math.cos(a * (4.7 + w)); }
// The air under a rotor: nothing right below the hub, most at the edge of the disc, gone at three times that. up: metres above the ground
export function wash(r, disc, up) { const q = r / disc; return q > 3 ? 0 : 4.2 * q * Math.exp(.5 - q * q * .5) * Math.max(0, Math.min(1, 1.55 - up / 16)); }

// Three loops over the whole map, each in a function of its own: inside update(), next to functions that share its variables, Safari never made fast code of them and they took ten times as long
const fade = (W, k) => { for (let i = 0; i < W.length; i++) W[i] *= k; };
const flutter = (W, A, t) => { for (let j = 0, i = 0; j < KNOTS; j++) for (let q = 0; q < KNOTS; q++, i++) { const x = W[i * 2], z = W[i * 2 + 1], m = Math.abs(x) + Math.abs(z); if (m < .004) continue; const f = .78 + .20 * Math.sin(t * 9.5 + q * .62 + j * .35) + .13 * Math.sin(t * 14.3 - q * .30 + j * .71); /* the blades beat it: it never presses evenly */ A[i * 4] = x * f; A[i * 4 + 1] = z * f; A[i * 4 + 2] = Math.min(1, m); } };
const limit = (A) => { for (let i = 0; i < A.length; i += 4) { const x = A[i], z = A[i + 1], q = x * x + z * z; if (q > MOST * MOST) { const m = MOST / Math.sqrt(q); A[i] = x * m; A[i + 1] = z * m; } } };

export class Push {
  constructor() {
    const n = KNOTS * KNOTS; this.a = new Float32Array(n * 4); this.w = new Float32Array(n * 2); this.hits = []; this.busy = 0; this.t = 0;
    const T = this.tex = new THREE.DataTexture(this.a, KNOTS, KNOTS, THREE.RGBAFormat, THREE.FloatType); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; G.uPush.value = T; G.uPushOn.value = 0;
  }
  // s: strength, about the size of the blast in metres; 4 is a howitzer shell
  hit(x, z, s) { if (this.hits.length > 23) this.hits.shift(); this.hits.push({ x, z, s: Math.min(s, 9), t: this.t }); }
  // view: { x, z, r }, the land on view. What lies outside is left out
  each(x, z, r, f, view) { let a = Math.floor((x - r) / STEP), b = Math.ceil((x + r) / STEP), c = Math.floor((z - r) / STEP), d = Math.ceil((z + r) / STEP); if (view) { const k = view.r + 12; a = Math.max(a, Math.floor((view.x - k) / STEP)); b = Math.min(b, Math.ceil((view.x + k) / STEP)); c = Math.max(c, Math.floor((view.z - k) / STEP)); d = Math.min(d, Math.ceil((view.z + k) / STEP)); } const m = KNOTS - 1; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const X = (i + .5) * STEP - x, Z = (j + .5) * STEP - z, l = Math.sqrt(X * X + Z * Z); if (l < r) f((j & m) * KNOTS + (i & m), l, X / (l || 1), Z / (l || 1), X + x, Z + z); } }
  // rotors: [x, z, disc, metres above the ground] of all that hover or fly low on view
  // view: the land on view, everything when it is not given. A blast nobody can see bends no grass, and a large battle has most of its shells somewhere else
  update(dt, rotors, view) {
    this.t += dt; const t = this.t, A = this.a, W = this.w; this.hits = this.hits.filter((h) => t - h.t < LIFE + h.s * 10.3 / FRONT); const hits = this.hits.filter((h) => !view || Math.abs(h.x - view.x) + Math.abs(h.z - view.z) < view.r + h.s * 10.3); if (rotors.length) this.busy = 2.5; else this.busy = Math.max(0, this.busy - dt);
    const on = hits.length || this.busy > 0; G.uPushOn.value = on ? 1 : 0; if (!on) { if (this.dirty) { W.fill(0); this.dirty = 0; } return; } this.dirty = 1;
    // what a rotor has bent down comes up again within a second after it has gone
    const k = Math.exp(-dt * 2.3), g = 1 - Math.exp(-dt * 11.3); A.fill(0); if (this.busy) fade(W, k);
    for (const [x, z, disc, up] of rotors) this.each(x, z, disc * 3, (i, l, X, Z) => { const p = wash(l, disc, up) * 1.2; W[i * 2] += (X * p - W[i * 2]) * g * Math.min(1, p * 3); W[i * 2 + 1] += (Z * p - W[i * 2 + 1]) * g * Math.min(1, p * 3); });
    if (this.busy) flutter(W, A, t);
    for (const h of hits) this.each(h.x, h.z, h.s * 10.3, (i, l, X, Z, wx, wz) => { const p = quick(h.s, l, t - h.t, .55 * Math.sin(wx * .21 + wz * .17)); A[i * 4] += X * p; A[i * 4 + 1] += Z * p; }, view);
    limit(A); this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); G.uPush.value = null; G.uPushOn.value = 0; }
}
