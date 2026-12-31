// Lamps, fires and explosions mirrored in the water. No mirror picture is needed for that: a point of light shows on a ripple wherever the
// ripple leans just so that it throws the light at the eye. That gives the long broken paths of light under a lamp by itself, narrow on
// a calm pond and torn into sparks on a rough sea. Drawn at full sharpness on top of the finished picture, only where there is water.
import * as THREE from 'three';
import { G, COMMON, CAM_DIR, CAM_RIGHT, CAM_UP } from './globals.js';
import { GRADE, GRADE_GL, OVER } from './post.js';
import { DEPTH } from './fx.js'; import { ripples, RIP, SWELL_GLSL } from './swell.js'; import { heightAt, N } from '../sim/map.js'; import { cellOf } from '../sim/world.js';
const MAX = 72, SEA = .32, Hx = CAM_DIR.x / CAM_DIR.y, Hz = CAM_DIR.z / CAM_DIR.y;
// where on flat water the eye sees a light that hangs h metres above it
export const spot = (x, y, z) => { const h = Math.max(.6, y - SEA); return [x + Hx * h, z + Hz * h, h]; };
// A dim lamp shows nothing on the water by day, but its patch of sea would cost as much as a bright one: below FAINT it is left out, and it comes in softly above.
export const FAINT = .10, shine = (c) => { const t = Math.min(1, Math.max(0, (c - FAINT) / .14)); return t * t * (3 - 2 * t); };
export class Glints {
  constructor(over, world, inv) {
    this.H = world.map.H; this.w = world; this.n = 0; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.at = ['gP', 'gC'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor /* two bright things never add up to more than white */, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, ...DEPTH, ...GRADE, ...OVER, uInv: inv, uRip: { value: ripples() }, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP } },
      // gP: the light; gC: its colour, and how far its path reaches
      vertexShader: `attribute vec4 gP, gC; uniform vec3 uCR, uCU; varying vec3 vP; varying vec4 vC; varying vec2 vU; void main(){ float h = max(.6, gP.y - ${SEA.toFixed(2)}); vec3 c = vec3(gP.x + ${Hx.toFixed(4)} * h, ${SEA.toFixed(2)}, gP.z + ${Hz.toFixed(4)} * h); vP = gP.xyz; vC = gC; vU = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(c + uCR * position.x * gC.w * .5 + uCU * position.y * gC.w, 1.); }`,
      fragmentShader: GRADE_GL + COMMON + SWELL_GLSL + /* glsl */`uniform sampler2D tDepth, uRip; uniform vec2 uRes; uniform mat4 uInv; varying vec3 vP; varying vec4 vC; varying vec2 vU;
        vec2 rip(vec2 p, vec2 d, float size, float v) { vec2 q = vec2(dot(p, d) - v * uTime, dot(p, vec2(-d.y, d.x))) / size; vec2 s = (texture2D(uRip, q).rg - .5) * 2. * ${RIP.toFixed(2)}; return d * s.x + vec2(-d.y, d.x) * s.y; } /* the same ripples as in makeWater */
        void main(){ float e = 1. - dot(vU, vU); if (e <= 0.) discard; vec4 q = uInv * vec4(vec3(gl_FragCoord.xy / uRes, texture2D(tDepth, gl_FragCoord.xy / uRes).r) * 2. - 1., 1.); vec3 p = q.xyz / q.w;
          float sea = smoothstep(.42, .20, abs(p.y - ${SEA.toFixed(2)} - swell(p.xz, uWind, uTime).x)) /* measured from the wave that is there now: a low deck is not water */ * smoothstep(.22, .02, texture2D(uHeight, mapUv(p.xz)).r); if (sea < .01) discard; /* a ship or the shore stands in front */
          vec3 l = vP - p; float d = length(l); l /= d; vec3 v = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), h = l + v; vec2 w = normalize(uWind), wx = vec2(-w.y, w.x), P = p.xz, need = h.xz / h.y;
          float wP = texture2D(uHeight, mapUv(P)).g, n0 = texture2D(uNoise, P * .043).r, calm = (1. - .55 * wP) * .55; vec2 n = -(rip(P, normalize(w + wx * .16), 34., 2.3) * .62 + rip(P + 9.3, normalize(w - wx * .55), 15.5, 1.5) * .52 + rip(P + n0 * .6, normalize(w + wx * .9), 6.1, .85) * .40) * calm, o = n - need; float k = dot(o, o);
          float s = exp(-k * 14.) * .006 + exp(-k * 80.) * .034 + exp(-k * 480.) * .52; /* mostly sparks: the wide soft part of six lamps on a bridge added up to a sheet of gold */ float fr = .04 + .96 * pow(1. - max(dot(normalize(h), v), 0.), 5.); s *= (fr * 12.) * smoothstep(0., .45, e) / (1. + d * d * .0022);
          if (uFowOn > .5) s *= smoothstep(.1, .7, texture2D(uFow, mapUv(P)).r); if (s < .002) discard; gl_FragColor = vec4(srgb(grade(vC.rgb * s * sea)), 1.); }`.replace('uniform vec2 uRes;', 'uniform vec2 uRes; uniform sampler2D uHeight;') });
    const me = this.me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 1; me.visible = false; over.add(me);
  }
  wet(x, z) { return heightAt(this.H, x, z) < .25; }
  // how much of a light gets through to the water: a wood on the way hides most of it
  free(x, z, a, b) { let k = 1; for (const t of [.25, .5, .75, 1]) { const i = cellOf(x + (a - x) * t), j = cellOf(z + (b - z) * t); if (this.w.block[j * N + i] === 2) k *= .45; } return k; }
  // takes the lights of this moment from lights.js. Beams are left out: they shine away from the water's surface, not into the eye.
  update(lamps, seen) {
    const [P, C] = this.at.map((a) => a.array), [p, c, d] = lamps.at.map((a) => a.array); let n = 0;
    for (let i = 0; i < lamps.n && n < MAX; i++) { const j = i * 4; if (d[j + 3] > .5) continue; const vis = shine(Math.max(c[j], c[j + 1], c[j + 2])) * (c[j + 1] < c[j] * .2 ? .16 : 1) /* a small red warning lamp must not paint the harbour red */; if (vis < .01) continue; const [x, z, h] = spot(p[j], p[j + 1], p[j + 2]), r = 4 + h * 2.3; if (!this.wet(x, z) && !this.wet(x + Hx * r * .35, z + Hz * r * .35) && !this.wet(x + Hx * r * .8, z + Hz * r * .8)) continue; if (seen && !seen(x, z, r)) continue; const q = n++ * 4, k = this.free(p[j], p[j + 2], x + Hx * r * .35, z + Hz * r * .35) * vis; for (let a = 0; a < 3; a++) { P[q + a] = p[j + a]; C[q + a] = c[j + a] * k; } C[q + 3] = r; }
    this.n = n; this.g.instanceCount = n; this.me.visible = n > 0 || (this.first = (this.first || 0) + 1) < 4; if (n) for (const a of this.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
