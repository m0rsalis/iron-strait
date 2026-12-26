// Less to carry from the corners of a triangle to its pixels. An army is a million corners a frame, and every number handed over is written to
// memory and read back: with 37 of them that took longer than drawing the triangles. Where a pixel lies in the world follows from where it is
// on the screen and how deep, so that need not be carried. What is the same all over a part (paint, finish) or a vehicle (team, damage) goes in pairs.
// For vehicles and soldiers: see kit.js.
import * as THREE from 'three'; import { G } from './globals.js';
G.uFW = { value: new THREE.Matrix4() }; // from a pixel and its depth to the world
const V = new THREE.Vector4(), A = new THREE.Matrix4();
// Belongs to every scene that vehicles are drawn in, as its onBeforeRender
export function lens(r, scene, cam) { r.getCurrentViewport(V); const x = 2 / V.z, y = 2 / V.w; A.set(x, 0, 0, -V.x * x - 1, 0, y, 0, -V.y * y - 1, 0, 0, 2, -1, 0, 0, 0, 1); G.uFW.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse).multiply(A); }
const open = (s) => { const t = s.replace(/^[ \t]*#include +<([\w./]+)>/gm, (m, k) => THREE.ShaderChunk[k] ?? m); return t === s ? s : open(t); };
const SH = 'vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];', OUT = [['varying vec3 vViewPosition;', 'vec3 vViewPosition;'], ['varying vec3 vWPos;', 'vec3 vWPos;'], ['varying vec3 vC, vLP, vLN, vTeam; varying vec4 vMt, vDt;', 'varying vec3 vC, vLP, vLN, vP0, vP1; vec3 vTeam; vec4 vMt, vDt;'], ['varying vec3 vKu;', 'varying vec2 vKq; vec3 vKu;']];
export function slim(s) {
  let v = open(s.vertexShader), f = open(s.fragmentShader), ok = true; const rep = (t, a, b) => { if (!t.includes(a)) { ok = false; console.warn('slim: not found:', a); } return t.replace(a, () => b); };
  for (const [a, b] of OUT) { v = rep(v, a, b); f = rep(f, a, b); } v = rep(v, 'varying vec4 ' + SH, 'vec4 ' + SH); f = rep(f, 'varying vec4 ' + SH, 'uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ]; vec4 ' + SH);
  const end = v.lastIndexOf('}'); v = v.slice(0, end) + /* glsl */`{ vec4 d_ = floor(clamp(vec4(vDt.x, fract(vDt.y * 5.2), vDt.zw), 0., 1.) * 255. + .5), m_ = floor(clamp(vec4(vMt.x / 255., vMt.y, vMt.z * .5, vMt.w / 255.), 0., 1.) * 255. + .5); vec3 t_ = floor(clamp(vTeam, 0., 1.) * 255. + .5); vKq = vKu.xy;
    vP0 = vec3(t_.r, t_.b, d_.y) * 256. + vec3(t_.g, d_.x, d_.z); vP1 = vec3(d_.w, m_.x, m_.z) * 256. + vec3(m_.w, m_.y, floor(vKu.z + 1.5)); }\n}`;
  f = rep(f, 'varying vec2 vKq;', 'uniform mat4 uFW; varying vec2 vKq;'); const m = /void main\(\)\s*\{/; if (!m.test(f)) ok = false; f = f.replace(m, () => /* glsl */`void main() { { vec4 w_ = uFW * vec4(gl_FragCoord.xyz, 1.); vWPos = w_.xyz / w_.w; vViewPosition = -(viewMatrix * vec4(vWPos, 1.)).xyz; vec3 a_ = floor(vP0 + .5), b_ = floor(vP1 + .5), A_ = floor(a_ / 256.), B_ = floor(b_ / 256.); a_ -= A_ * 256.; b_ -= B_ * 256.;
    vTeam = vec3(A_.x, a_.x, A_.y) / 255.; vDt = vec4(a_.y / 255., A_.z / 1326., a_.z / 255., B_.x / 255.); vMt = vec4(B_.y, b_.y / 255., B_.z / 127.5, b_.x); vKu = vec3(vKq, b_.z - 1.); }
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ] * vec4(vWPos + inverseTransformDirection(normalize(vNormal), viewMatrix) * directionalLightShadows[ 0 ].shadowNormalBias, 1.);
  #endif
`); if (ok) { s.vertexShader = v; s.fragmentShader = f; } return ok;
}
