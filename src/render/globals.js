// Uniforms and shader snippets shared by every material: cloud shadows, fog of war, haze, weather.
import * as THREE from 'three';
import { HALF, N } from '../sim/map.js';
export const YAW = Math.PI / 4, PITCH = 42 * Math.PI / 180;
export const CAM_DIR = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH));
export const CAM_RIGHT = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW));
export const CAM_UP = new THREE.Vector3().crossVectors(CAM_DIR, CAM_RIGHT).normalize();

export const G = {
  uTime: { value: 0 }, uFow: { value: null }, uNoise: { value: null }, uFowOn: { value: 1 },
  uHaze: { value: new THREE.Color(0x9fb2c4) }, uHazeAmt: { value: 0.0016 }, uFocus: { value: new THREE.Vector3() },
  uCloud: { value: 0.55 }, uWet: { value: 0 }, uGlow: { value: 1 }, uMist: { value: 0 }, tRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uReflH: { value: 0 }, uSnow: { value: 0 }, uWind: { value: new THREE.Vector2(1, .35) },
  uHeight: { value: null }, uGround: { value: null }, uMask: { value: null }, uSunDir: { value: new THREE.Vector3(.5, .6, -.4).normalize() }, uSunCol: { value: new THREE.Color(1, 1, 1) },
};

export const COMMON = /* glsl */`
uniform float uTime, uGlow, uMist, uHazeAmt, uCloud, uWet, uSnow, uFowOn; uniform sampler2D uFow, uNoise; uniform vec3 uHaze, uFocus; uniform vec2 uWind;
vec2 mapUv(vec2 p){ return (p + ${HALF.toFixed(1)}) / ${(HALF * 2).toFixed(1)}; }
float cloudShadow(vec2 p){ vec2 q = p * .0021 + uWind * uTime * .0028; float n = texture2D(uNoise, q).r * .62 + texture2D(uNoise, q * 2.3 + .37).g * .38; return mix(1., smoothstep(.62, .42, n), uCloud); }
vec3 applyWorld(vec3 c, vec3 p){
  float d = distance(cameraPosition, p); float fh = exp(-max(p.y, 0.) * .05);
  c = mix(c, uHaze, clamp((1. - exp(-d * uHazeAmt)) * (.55 + .45 * fh), 0., .7));
  // ground mist drifting in slow banks, thicker in the hollows
  { float a = texture2D(uNoise, p.xz * .0045 + uWind * uTime * .0016).r, b = texture2D(uNoise, p.xz * .013 - uWind.yx * uTime * .0022).g; float m = smoothstep(.42, .72, a * .65 + b * .35) * exp(-max(p.y - 1., 0.) * .11); c = mix(c, uHaze * 1.05, m * uMist); }
  if (uFowOn > .5) { vec2 f = texture2D(uFow, mapUv(p.xz)).rg; float edge = smoothstep(0., .06, f.g);
    float mist = texture2D(uNoise, p.xz * .006 + uTime * .004).r; float l = dot(c, vec3(.3, .59, .11));
    c = mix(mix(vec3(l), c, .45) * .36, c, smoothstep(.05, .95, f.r)); c = mix(vec3(.010, .013, .018) * (.6 + mist), c, smoothstep(.08, .8, f.g + (mist - .5) * .25)); }
  return c; }
`;
const VPARS = 'varying vec3 vWPos;\n';
const VPOS = `\n{ vec4 wp_ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wp_ = instanceMatrix * wp_;\n#endif\n vWPos = (modelMatrix * wp_).xyz; }\n`;

// Cloud shadow is applied to the sun for every lit material.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef WORLD_FX\n directLight.color *= cloudSh;\n#endif\n');

let uid = 0;
export function patch(mat, o = {}) {
  mat.defines = { ...(mat.defines || {}), WORLD_FX: '' }; const key = 'w' + (o.key || uid++);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, o.uniforms || {});
    s.vertexShader = VPARS + (o.vpars || '') + s.vertexShader;
    if (o.vnormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vnormal);
    if (o.vert) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vert);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', (o.project || '#include <project_vertex>') + (o.noWPos ? '' : VPOS));
    let f = s.fragmentShader; f = f.replace('#include <common>', '#include <common>\n' + VPARS + COMMON + (o.fpars || ''));
    f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float cloudSh = cloudShadow(vWPos.xz);\n');
    if (o.color) f = f.replace('#include <map_fragment>', o.color);
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
    if (o.metal) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.metal);
    if (o.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
    // specular antialiasing: where the final normal turns faster than the pixels can follow, widen the highlight instead of letting it sparkle
    f = f.replace('#include <lights_physical_fragment>', '{ vec3 nX = dFdx(normal), nY = dFdy(normal); float kv = min(.5 * (dot(nX, nX) + dot(nY, nY)), .32); float r2 = roughnessFactor * roughnessFactor; roughnessFactor = sqrt(sqrt(clamp(r2 * r2 + kv, 0., 1.))); }\n#include <lights_physical_fragment>');
    if (o.emissive) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emissive);
    if (o.ao) f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + o.ao);
    f = f.replace('#include <opaque_fragment>', (o.preout || '') + '\n#include <opaque_fragment>\n gl_FragColor.rgb = applyWorld(gl_FragColor.rgb, vWPos);\n' + (o.post || ''));
    s.fragmentShader = f; if (o.hook) o.hook(s);
  };
  mat.customProgramCacheKey = () => key; return mat;
}
// Depth material sharing the same vertex animation as its colour material.
export function depthPatch(o = {}) {
  const m = new THREE.MeshDepthMaterial({ side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, G, o.uniforms || {}); s.vertexShader = (o.vpars || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || '')); if (o.project) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', o.project); if (o.frag) s.fragmentShader = (o.fpars || '') + s.fragmentShader.replace('#include <map_fragment>', o.frag); };
  m.customProgramCacheKey = () => 'd' + o.key; return m;
}

export function makeNoiseTexture(size = 256) {
  // tileable multi-octave value noise in RGBA with different seeds
  const d = new Uint8Array(size * size * 4); const oct = (seed) => { const out = new Float32Array(size * size); let amp = 1, tot = 0; for (let p = 4; p <= 128; p *= 2) { const g = new Float32Array(p * p); let s = seed * 131 + p * 17 | 1; for (let i = 0; i < p * p; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; g[i] = ((s ^ s >>> 13) >>> 0) / 4294967296; } for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const fx = x / size * p, fy = y / size * p, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[j * p + i], b = g[j * p + (i + 1) % p], c = g[(j + 1) % p * p + i], e = g[(j + 1) % p * p + (i + 1) % p]; out[y * size + x] += amp * ((a + (b - a) * u) * (1 - v) + (c + (e - c) * u) * v); } tot += amp; amp *= .55; } return out.map((q) => q / tot); };
  for (let k = 0; k < 4; k++) { const o = oct(k + 3); let lo = 1, hi = 0; for (const q of o) { lo = Math.min(lo, q); hi = Math.max(hi, q); } for (let i = 0; i < o.length; i++) d[i * 4 + k] = (o[i] - lo) / (hi - lo) * 255; }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Fog-of-war texture, eased over time so edges glide instead of popping.
export class Fow {
  constructor() { this.cur = new Float32Array(N * N * 2); this.data = new Uint8Array(N * N * 2); this.tgt = new Float32Array(N * N * 2); this.tex = new THREE.DataTexture(this.data, N, N, THREE.RGFormat); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; G.uFow.value = this.tex; }
  target(vis, seen) { const t = this.tgt; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { let a = 0, b = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = Math.min(N - 1, Math.max(0, z + j)) * N + Math.min(N - 1, Math.max(0, x + i)), w = i && j ? 1 : i || j ? 2 : 4; a += vis[k] * w; b += seen[k] * w; } const k = (z * N + x) * 2; t[k] = a / 16; t[k + 1] = b / 16; } }
  update(dt, snap) { const f = snap ? 1 : 1 - Math.exp(-dt * 5), c = this.cur, t = this.tgt, d = this.data; for (let i = 0; i < c.length; i++) { c[i] += (t[i] - c[i]) * f; d[i] = c[i] * 255; } this.tex.needsUpdate = true; }
}
