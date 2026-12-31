// A sandstorm: a wall of dust as high as a church, boiling over the land with the wind. It is a real body of dust in the space above the ground, looked through step by step from
// the camera down to whatever stands there. So it swallows houses from the foot up, towers stick out of it, and it throws light and shade on itself. When and where it comes is a
// A sandstorm: (sim/weather.js); here is only what it looks like. It is traced at a quarter of the size, fitted to the outlines of palms and houses at half size, and laid into the layer of the smoke, and only while some of it can be in the picture.
import * as THREE from 'three';
import { G, HALF_GLSL, CAM_DIR } from './globals.js'; import { tri, NEAR, FAR } from './plate.js'; import { GALE } from '../sim/weather.js';

export const HIGH = 38, LOW = 9, DRIFT = 7, RUSH = 17; // metres: the head of the storm, and what races over the ground behind it; the banks of a blizzard, and how many metres they come a second
// Heaps of round lumps, the way thick dust boils: 0 in the gaps, 1 in the middle of a lump. Three sizes of lump, and it repeats without a seam in all directions
export function lumps(n = 64) {
  const d = new Uint8Array(n * n * n), f = new Float32Array(n * n * n); let s = 7; const rnd = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };
  for (const [c, amp] of [[4, .58], [8, .28], [16, .14]]) {
    const P = Float32Array.from({ length: c * c * c * 3 }, rnd), w = n / c, m = c - 1;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / w, Y = y / w, Z = z / w, a = X | 0, b = Y | 0, e = Z | 0; let best = 9;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((e + k) & m) * c + ((b + j) & m)) * c + ((a + i) & m), dx = a + i + P[q * 3] - X, dy = b + j + P[q * 3 + 1] - Y, dz = e + k + P[q * 3 + 2] - Z, r = dx * dx + dy * dy + dz * dz; if (r < best) best = r; }
      f[(z * n + y) * n + x] += amp * Math.max(0, 1 - best * 1.05); }
  }
  let hi = 0; for (const v of f) hi = Math.max(hi, v); for (let i = 0; i < f.length; i++) d[i] = f[i] / hi * 255;
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

const HEAD = HALF_GLSL + /* glsl */`uniform sampler2D uNoise, uFow; uniform highp sampler2D tDepth; uniform mat4 uInv; uniform float uFowOn, uLead, uTail, uK, uLies; uniform vec2 uW; uniform vec3 uAmb, uSun, uCD; out vec4 o;
        vec3 at(ivec2 i) { ivec2 n = textureSize(tDepth, 0); i = min(i, n - 1); return (uInv * vec4((vec2(i) + .5) / vec2(n) * 2. - 1., texelFetch(tDepth, i, 0).r * 2. - 1., 1.)).xyz; }
        `;
// A blizzard has no wall. Gust after gust drives the snow over the ground in banks no higher than a house, and between two of them the land lies open. Tree tops and roofs stand clear of it.
const BLOWN = /* glsl */`const float HI = ${DRIFT.toFixed(1)}; float deep, ground, lump;
        float thick(vec3 q, bool fine) { float s = deep - q.y + ground; if (s < -7.) return 0.; vec3 p = q + vec3(0., -uTime * 1.1, 0.); float L = textureLod(tL3, p / vec3(120., 26., 34.), 0.).r;
          if (fine) { L *= .60; if (s + (L - .18) * 15. <= 0.) return 0.; L += .40 * textureLod(tL3, (p + vec3(-uTime * 5., -uTime * 1.8, 3.)) / vec3(46., 8., 9.), 0.).r; } lump = L; return smoothstep(0., 9., s + (L - .58) * 15.) * .42; }`;
const SAND = /* glsl */`const float RUN = 9.; /* m/s that the sand behind the head is faster than the storm itself */ const float HI = ${HIGH.toFixed(1)}, LO = ${LOW.toFixed(1)}; float ragged, over, end, ground, lump;
        // how thick the dust is at a place. q: metres along the wind, upwards, across it; q.x is counted from the front backwards, so that the lumps travel with the storm
        float thick(vec3 q, bool fine) { float a = q.x + ragged, head = 1. - smoothstep(34., 105., a), H = mix(LO, HI * over, head) * smoothstep(-3., 11., a) * end; float s = min(a * 1.1, H - q.y + ground); if (s < -9.) return 0.;
          // Two kinds of dust, each with a pace of its own, laid over each other where the head passes into what follows it. A pace that changed from place to place would tear the lumps apart, a little more with every second of play
          float d = 0.; lump = .5; if (head > .01) { vec3 p = q + vec3(uTime * 1.6, -uTime * 4.2, 0.); float L = textureLod(tL3, p / vec3(72., 60., 72.), 0.).r; if (fine) L = L * .62 + .38 * textureLod(tL3, (p + vec3(0., -uTime * 2.4, 3.)) / 19., 0.).r; lump = L; d = smoothstep(0., 2.2, s + (L - .60) * 30. - (1. - head) * 26.); }
          if (head < .99) { vec3 p = vec3(q.x + uTime * RUN + sin(q.z * .045) * 9., q.y * 1.4 - uTime * .7, q.z); float L = textureLod(tL3, p / vec3(210., 40., 38.), 0.).r; if (fine) L = L * .60 + .40 * textureLod(tL3, (p + vec3(uTime * 6., 0., 7.)) / vec3(74., 13., 11.), 0.).r; float e = (1. - head) * smoothstep(-4., 9., s + (L - .60) * 16.) * mix(.03, .30, smoothstep(.38, .72, L)); if (e > d) lump = mix(.62, L, .45); d = max(d, e); } return d; }`;
export class Gale {
  constructor(snow = false) { this.snow = snow;
    this.q = tri(); this.sc = new THREE.Scene(); this.sc.add(this.q); this.oc = new THREE.Camera(); this.tex = lumps();
    const m = this.m = this.q.material = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, glslVersion: THREE.GLSL3, uniforms: { uHalf: G.uHalf, tDepth: { value: null }, tL3: { value: this.tex }, uInv: { value: new THREE.Matrix4() }, uTime: G.uTime, uNoise: G.uNoise, uHeight: G.uHeight, uFow: G.uFow, uFowOn: G.uFowOn, uSunDir: G.uSunDir, uW: { value: new THREE.Vector2(...GALE.wind).normalize() }, uLead: { value: 0 }, uTail: { value: -1e4 }, uK: { value: 1 }, uLies: { value: 1 }, uAmb: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uCD: { value: CAM_DIR } },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: HEAD + /* glsl */`uniform highp sampler3D tL3; uniform sampler2D uHeight; uniform float uTime; uniform vec3 uSunDir;
        ${snow ? BLOWN : SAND}
        void main(){ vec3 w = at(ivec2(gl_FragCoord.xy) * 4 + 2);
          float back = uLead - dot(w.xz, uW), run = dot(uCD.xz, uW), y = dot(w.xz, vec2(-uW.y, uW.x)), top = (HI + 40.) / uCD.y; o = vec4(0.); ${snow ? '' : `if (top <= 0. || back + 40. < 0. && back - run * top + 40. < 0.) return; float gone = uTail - dot(w.xz, uW); end = 1. - smoothstep(-50., 30., gone); if (end < .01) return;`}
          ${snow ? '' : `float wide = textureLod(uNoise, vec2(y * .0021, .37 + uTime * .0011), 0.).r; ragged = (wide - .5) * 62.;`} float bed = textureLod(uHeight, (mapUv(w.xz) * uHalf + .5) / (uHalf + 1.), 0.).r; ground = max(bed, 0.); ${snow ? `vec2 g2 = vec2(back * .0042, y * .0088); float gust = textureLod(uNoise, g2, 0.).g * .62 + textureLod(uNoise, g2 * vec2(1.6, 4.6) + .4, 0.).r * .38; deep = mix(-9., HI, smoothstep(.66 - .30 * uK, .84 - .26 * uK, gust)) - 6. * (1. - smoothstep(-1.2, .4, bed)) /* what blows out over open water is soon gone */;` : 'over = .62 + .62 * textureLod(uNoise, vec2(y * .0043 + .2, .71 + uTime * .003), 0.).g;'}
          ${snow ? 'if (deep < -6.) return; float s1 = (deep + 5. + ground - w.y) / uCD.y, ds = s1 / 10.; if (s1 <= 0.) return;' : 'float near = min(back, back - run * top), ceil_ = near > 150. ? LO + 9. : HI + 8.; float s1 = max((ceil_ + ground - w.y) / uCD.y, 0.); float ds = s1 / (near > 150. ? 11. : 26.);'}
          float T = 1.; vec3 C = vec3(0.); vec3 S = vec3(-dot(uSunDir.xz, uW), uSunDir.y, dot(uSunDir.xz, vec2(-uW.y, uW.x))), Q = vec3(uLead - dot(w.xz, uW), w.y, y), R = vec3(-run, uCD.y, dot(uCD.xz, vec2(-uW.y, uW.x)));
          // long steps through clear air. Where one ends in dust, its surface is looked for between that step and the last, and from there on the steps are short. Equal steps would cut the lumps into slices, and
          // steps that begin a little apart from pixel to pixel leave a grid over the whole storm
          float s = s1, st = ds, sh = 0.; bool within = false;
          for (int k = 0; k < 40; k++) { s = max(s - st, 0.); vec3 q = Q + R * s; float d = thick(q, true); if (d < .01) { if (s <= 0.) break; within = false; st = ds; continue; }
            if (!within) { within = true; float a = s + st, b = s; for (int e = 0; e < 4; e++) { float m = (a + b) * .5; if (thick(Q + R * m, true) < .01) a = m; else b = m; } s = b; st = ds * .42; q = Q + R * s; d = max(thick(q, true), .12); } float l = lump;
            if (T > .25) sh = ${snow ? 'thick(q + S * 3., false) * 2.4' : 'thick(q + S * 4.5, false) + thick(q + S * 11., false) * .8'}; /* deeper in, little of it can be seen */ float h = clamp((q.y - ground) / HI, 0., 1.); float light = exp(-1.5 * sh), a = 1. - exp(-d * st * .75), crease = smoothstep(.34, .80, l); /* light finds its way onto the round of a lump, not into the folds between them */ vec3 c = uAmb * mix(.40, 1.15, h) * mix(.42, 1.30, crease) + uSun * light * mix(.50, 1.12, crease); C += T * a * c; T *= 1. - a; if (T < .03 || s <= 0.) break; }
          o = vec4(C, 1. - T); }` });
    // from quarter to half size: of the four nearest points those count that lie as deep in the picture, so the dust ends exactly at the outline of a palm or a tank
    this.f = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, glslVersion: THREE.GLSL3, uniforms: { ...m.uniforms, tG: { value: null } }, vertexShader: m.vertexShader, fragmentShader: HEAD + /* glsl */`uniform sampler2D tG;
        void main(){ ivec2 u = ivec2(gl_FragCoord.xy), i = min(u * 2 + 1, textureSize(tDepth, 0) - 1), m = textureSize(tG, 0) - 1; vec3 w = at(i); float back = uLead - dot(w.xz, uW), run = dot(uCD.xz, uW), near = min(back, back - run * ${((HIGH + 40) / CAM_DIR.y).toFixed(1)}), end = 1. - smoothstep(-50., 30., uTail - dot(w.xz, uW)); if (${snow ? 'false' : 'end < .01 || back < -60. && near < -60.'}) { o = vec4(0.); return; }
          vec2 p = gl_FragCoord.xy * .5 - .5, b = floor(p), f = p - b; float z = texelFetch(tDepth, i, 0).r, W = 0.; o = vec4(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { ivec2 q = clamp(ivec2(b) + ivec2(x, y), ivec2(0), m); vec2 k = mix(1. - f, f, vec2(x, y)); float c = k.x * k.y / (.6 + abs(texelFetch(tDepth, min(q * 4 + 2, textureSize(tDepth, 0) - 1), 0).r - z) * ${(FAR - NEAR).toFixed(1)}) + 1e-5; o += texelFetch(tG, q, 0) * c; W += c; } o /= W;
          float behind = smoothstep(55., 150., near), cap = ${snow ? '.80 * uLies' : 'mix(mix(.97, .78, behind), .60, smoothstep(140., 270., near))'} /* the wall hides the land, what follows lets people go on playing: houses show again after some fifteen seconds */ * uK; if (uFowOn > .5) cap *= smoothstep(.1, .8, textureLod(uFow, mapUv(w.xz), 0.).g); o *= cap;
          ${snow ? '' : `float air = .17 * smoothstep(0., 40., back - 10. + (textureLod(uNoise, vec2(dot(w.xz, vec2(-uW.y, uW.x)) * .0021, .37), 0.).r - .5) * 62.) * end * min(cap * 4., 1.); /* and all of the air is brown in there */ o += (1. - o.a) * air * vec4(uAmb + uSun * .35, 1.);`} }` });
  }
  // lead, tail: how far along the wind the front and the end of the storm have come, in metres from the middle of the map
  // lies: how much snow there is on the ground to be blown about, 0 to 1
  draw(r, live, inv, lead, tail, k, n, lies = 1) { const U = this.m.uniforms; U.tDepth.value = live.depthTexture; U.uInv.value.copy(inv); U.uLead.value = lead; U.uTail.value = tail; U.uK.value = k; U.uLies.value = lies; const D = this.snow ? [.775, .775, .795] : [.60, .40, .235]; U.uAmb.value.set(...n.amb.map((v, i) => v * D[i] * .95)); U.uSun.value.set(...n.sunC.map((v, i) => v * D[i] * .50)); const b = r.getRenderTarget(), W = Math.max(2, b.width >> 1), H = Math.max(2, b.height >> 1); this.t ||= new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); this.t.setSize(W, H); this.q.material = this.m; r.setRenderTarget(this.t); r.render(this.sc, this.oc); this.q.material = this.f; this.f.uniforms.tG.value = this.t.texture; r.setRenderTarget(b); r.render(this.sc, this.oc); }
  dispose() { this.tex.dispose(); this.t?.dispose(); this.m.dispose(); this.f.dispose(); this.q.geometry.dispose(); }
}
