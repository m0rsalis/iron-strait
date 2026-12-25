// Everything that lives without being part of the game: smoke from chimneys, steam in the city, birds that sit, scatter and
// circle, and small herds that graze and run. It only reads the world and has its own dice, so a match plays the same without it.
import * as THREE from 'three';
import { MOTION } from './post.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G, COMMON, patch, depthPatch, CAM_RIGHT, CAM_UP, CAM_DIR } from './globals.js';
import { DEPTH, DGL } from './fx.js';
import { model } from './models.js';
import { heightAt, mulberry, N, HN, HALF } from '../sim/map.js';
import { CELL } from '../sim/data.js';

// ---- chimneys ---- where they stand comes with the model (marks, written by tools/models/bld.mjs)
// what comes out: brightness, thickness, width at the end, climb in m/s
const SMOKE = { chim: [.66, .50, 2.7, 1.9], stack: [.40, .72, 5.2, 2.7], vent: [.88, .26, 1.6, 1.0], steam: [.80, .34, 4.6, 2.6] };
const LIT = { chim: .72, stack: 1, vent: .3, steam: 1 }; // share of them in use
const PUFFS = 9, MAXC = 150;
class Smoke {
  constructor(fx) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = ['aA', 'aB'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * PUFFS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); this.k = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * PUFFS * 2), 2); this.k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aK', this.k); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.g = g;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, ...DEPTH, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uAmb: { value: fx.amb } },
      vertexShader: /* glsl */`attribute vec4 aA, aB; attribute vec2 aK; uniform float uTime; uniform vec2 uWind; uniform vec3 uCR, uCU; uniform sampler2D uNoise; varying vec2 vU; varying vec4 vC; varying vec3 vW;
        void main(){ float life = 7.5, n = uTime / life + aK.x, t = fract(n), age = t * life, sd = fract(sin(floor(n) * 12.99 + aK.x * 78.2 + aK.y) * 4375.5); vU = position.xy; float gust = texture2D(uNoise, aA.xz * .012 - uWind * uTime * .06).g;
          // it leaves the chimney straight up, then the wind takes it; every puff drifts a little differently
          vec3 p = aA.xyz + vec3(0., aB.w * age * (1. - t * .35), 0.); p.xz += uWind * age * age * .105 * (.5 + gust) + vec2(sin(age * .9 + aK.y + sd * 2.), cos(age * .8 + aK.y * 1.7)) * age * .07; float s = mix(aA.w, aB.z, pow(t, .75)) * (.8 + sd * .45), a = sd * 6.28 + age * (sd - .5) * .5;
          vC = vec4(vec3(mix(aB.x, aB.x * .7 + .25, t)), aB.y * smoothstep(0., .20, t + .04) * pow(1. - t, .85)); vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy; vW = p + (uCR * q.x + uCU * q.y) * s; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); vSd = sd; }`.replace('varying vec3 vW;', 'varying vec3 vW; varying float vSd;'),
      fragmentShader: COMMON + DGL + /* glsl */`uniform vec3 uSunCol, uAmb; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vSd;
        void main(){ float gap = room(); if (gap < 0.) discard; float r = length(vU), n = texture2D(uNoise, vU * .16 + vSd * 9.).r * .62 + texture2D(uNoise, vU * .41 + vSd * 5.).g * .38; float a = smoothstep(1., .15, r + (n - .5) * 1.3) * vC.a * smoothstep(0., 1.2, gap); if (uFowOn > .5) a *= smoothstep(.1, .7, texture2D(uFow, mapUv(vW.xz)).r); if (a < .003) discard;
          vec3 lit = uSunCol * (.20 + .34 * smoothstep(.35, .7, n)) * cloudShadow(vW.xz) + uAmb * (.75 + .3 * vU.y); gl_FragColor = vec4(vC.rgb * lit * a, a); }` });
    this.me = new THREE.Mesh(g, m); this.me.frustumCulled = false; this.me.renderOrder = 9; fx.soft.add(this.me); this.n = 0;
  }
  begin() { this.n = 0; }
  add(x, y, z, w, [c, al, end, up], id) { if (this.n >= MAXC) return; for (let i = 0; i < PUFFS; i++) { const j = this.n * PUFFS + i; this.a[0].array.set([x, y, z, w], j * 4); this.a[1].array.set([c, al, end, up], j * 4); this.k.array.set([(i + (id * .37 % 1)) / PUFFS, id * 1.7 % 6.28], j * 2); } this.n++; }
  end() { this.g.instanceCount = this.n * PUFFS; this.me.visible = this.n > 0; for (const a of [...this.a, this.k]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * PUFFS * a.itemSize); a.needsUpdate = true; } }
}

// ---- birds ----
// kind: wingspan, back colour, wing tip colour, cruising speed, height, beats per second, how much of the time it glides
const BIRDS = { gull: [2.1, [.27, .28, .29], [.10, .10, .11], 9, 17, 2.6, .62], crow: [1.85, [.030, .031, .038], [.018, .018, .022], 9.5, 15, 3.4, .18], pigeon: [1.45, [.062, .07, .09], [.03, .032, .04], 11, 15, 5.2, .10] };
const BVERT = /* glsl */`
  float side = aW.x, sp = aW.y, fold = iB.z; vec3 q = position; float fl = sin(iB.x - sp * 1.1) * .85 * iB.y + .12 * (1. - iB.y) - .06;
  if (side != 0.) { float o = abs(q.x) - .05; vec3 open = vec3(side * (.05 + o * cos(fl)), q.y + o * sin(fl), q.z), shut = vec3(side * (.055 + o * .05), .045 + q.z * .1, q.z * .9 - o * .62 + .05); q = mix(open, shut, fold); }
  q.y = q.y * (1. + fold * .9) + fold * (.07 + q.z * .38); /* a standing bird is rounder and holds its head up */
  q *= iB.w; float bk = iC.w, cb = cos(bk), sb = sin(bk); q.xy = vec2(q.x * cb - q.y * sb, q.x * sb + q.y * cb); float cy = cos(iA.w), sy = sin(iA.w); transformed = iA.xyz + vec3(q.x * cy + q.z * sy, q.y, q.z * cy - q.x * sy);`;
function birdGeo() {
  const P = [], W = [], I = []; const v = (x, y, z, s = 0, p = 0) => { P.push(x, y, z); W.push(s, p); return P.length / 3 - 1; };
  { const n = v(0, .02, .30), a = v(-.065, .02, .08), b = v(.065, .02, .08), t = v(0, .075, .08), u = v(0, -.05, .06), e = v(0, .02, -.18); I.push(n, b, t, n, t, a, n, u, b, n, a, u, e, t, b, e, a, t, e, b, u, e, u, a); const l = v(-.075, .02, -.33), r = v(.075, .02, -.33); I.push(e, r, l); }
  for (const s of [-1, 1]) { const a = v(s * .05, .03, .12, s, 0), b = v(s * .05, .03, -.10, s, 0), c = v(s * .27, .03, .15, s, .5), d = v(s * .27, .03, -.07, s, .5), e = v(s * .5, .03, .02, s, 1), f = v(s * .46, .03, -.07, s, .92); I.push(a, b, c, b, d, c, c, d, e, d, f, e); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I); return g;
}
// ---- four legs ----
// kind: scale, walk and flight speed, how far a vehicle may come near
const HERDS = { deer: [1.45, 1.1, 11.5, 30], sheep: [1.35, .7, 5.2, 17] };
const HVERT = /* glsl */`
  vec3 q = position; float ph = iB.x, gt = iB.y; if (aL.x > 0.) { float a = sin(ph + aL.y) * gt * .75, y = q.y - aL.x, z = q.z - aL.z; q.y = aL.x + y * cos(a) - z * sin(a); q.z = aL.z + y * sin(a) + z * cos(a); } else if (aL.x < 0.) { float a = iB.z * 1.35 + sin(ph) * gt * .08, y = q.y + aL.x, z = q.z - aL.z; q.y = -aL.x + y * cos(a) - z * sin(a); q.z = aL.z + y * sin(a) + z * cos(a); }
  q.y += abs(sin(ph)) * gt * .10; q *= iB.w; float cy = cos(iA.w), sy = sin(iA.w); transformed = iA.xyz + vec3(q.x * cy + q.z * sy, q.y, q.z * cy - q.x * sy);`;
const HNORM = 'float cyn = cos(iA.w), syn = sin(iA.w); objectNormal = vec3(objectNormal.x * cyn + objectNormal.z * syn, objectNormal.y, objectNormal.z * cyn - objectNormal.x * syn);';
function beast(kind) {
  const L = [], add = (g, x, y, z, rx, c, l = [0, 0, 0], sc) => { g = g.index ? g.toNonIndexed() : g; if (sc) g.scale(...sc); if (rx) g.rotateX(rx); g.translate(x, y, z); const n = g.attributes.position.count; g.setAttribute('aCol', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c).flat(), 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => l).flat(), 3)); g.deleteAttribute('uv'); L.push(g); };
  const S = (r) => new THREE.SphereGeometry(r, 9, 7), C = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 6);
  if (kind === 'sheep') { const w = [.235, .215, .175], f = [.045, .038, .034]; add(S(.34), 0, .60, 0, 0, w, undefined, [.92, .88, 1.45]); add(S(.17), 0, .74, .46, 0, w, [-.72, 0, .38]); add(S(.115), 0, .74, .62, .5, f, [-.72, 0, .38], [.85, .95, 1.5]); for (const [x, z, p] of [[-.15, .30, 0], [.15, .30, 3.14], [-.15, -.30, 3.14], [.15, -.30, 0]]) add(C(.045, .035, .42), x, .21, z, 0, f, [.42, p, z]); }
  else { const b = [.155, .088, .045], d = [.10, .058, .032], u = [.40, .35, .28]; add(S(.25), 0, .92, .02, 0, b, undefined, [.80, .92, 2.15]); add(S(.13), 0, .98, -.52, 0, u, undefined, [.8, .9, .5]); add(C(.085, .13, .55), 0, 1.22, .56, .62, b, [-1.05, 0, .45]); add(S(.105), 0, 1.46, .80, .35, d, [-1.05, 0, .45], [.82, .85, 1.75]); for (const s of [-1, 1]) add(S(.06), s * .11, 1.56, .68, -.4, b, [-1.05, 0, .45], [.6, 1.5, .4]);
    for (const [x, z, p] of [[-.12, .40, 0], [.12, .40, 2.6], [-.12, -.42, 3.5], [.12, -.42, .9]]) { add(C(.062, .032, .78), x, .40, z, 0, d, [.80, p, z]); } }
  const m = mergeGeometries(L), g = new THREE.InstancedBufferGeometry(); for (const k in m.attributes) g.setAttribute(k, m.attributes[k]); return g;
}
function herdMesh(g, max, vert, vpars, color, extra = {}) {
  const at = ['iA', 'iB', 'iC', 'iV'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const vp = 'attribute vec4 iA, iB, iC, iV;\n' + vpars, key = extra.key;
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }), { key, vpars: vp + 'varying vec3 vCl; varying float vVl;\n', vnormal: extra.norm, vert: vert + color + ' vVl = iV.x;', fpars: 'varying vec3 vCl; varying float vVl;\n' + (extra.fpars || ''), color: extra.color || 'diffuseColor.rgb = vCl;', post: 'gl_FragColor.a = floor(vVl + .5);' });
  const me = new THREE.Mesh(g, mat); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; me.customDepthMaterial = depthPatch({ key, side: THREE.DoubleSide, vpars: vp, vert }); me.userData.at = at; return me;
}
// ---- turning things on roofs, flags ----
const SPIN = 'float sa = iB.x + uTime * iB.y * aS, sc = cos(sa), ss = sin(sa); transformed = iA.xyz + vec3(position.x * sc + position.z * ss, position.y, position.z * sc - position.x * ss) * iA.w;', SPINN = 'float sb = iB.x + uTime * iB.y * aS; objectNormal = vec3(normal.x * cos(sb) + normal.z * sin(sb), normal.y, normal.z * cos(sb) - normal.x * sin(sb));';
const FLAG = 'if (aS > .5) transformed = iA.xyz + vec3(position.x * iB.z, (position.y * 5.2 - 5.2) * iB.z + .1, position.z * iB.z); else { vec2 fd = normalize(uWind); float fx = position.x, fa = smoothstep(0., .6, fx), fs = sin(fx * 7. - uTime * 6.5 + iB.x) * .10 * fa + sin(fx * 3.1 - uTime * 4.1 + iB.x * 2. + position.y * 2.) * .09 * fa, fl = .86 + .14 * sin(uTime * .7 + iB.x); transformed = iA.xyz + (vec3(fd.x, 0., fd.y) * fx * fl + vec3(-fd.y, 0., fd.x) * fs + vec3(0., position.y - fx * (1. - fl) * .9 - fx * .03, 0.)) * iA.w; }';
// 0 plain, 1 white star, 2 yellow star, 3 stars and stripes
const FLAGC = `vec2 fu = vFl.xy; vec3 fc = mix(vec3(dot(vCl, vec3(.33))), vCl, .78) * .21; if (vFl.w > .5) fc = vec3(.10); else if (vFl.z > 2.5) { fc = fract(fu.y * 6.5) > .5 ? vec3(.22, .215, .20) : vec3(.15, .014, .017); if (fu.x < .42 && fu.y > .46) { vec2 g = fract(vec2(fu.x / .42 * 6., (fu.y - .46) / .54 * 5.)) - .5; fc = length(g) < .24 ? vec3(.22) : vec3(.016, .024, .085); } } else if (vFl.z > .5) { vec2 g = (fu - vec2(.5, .5)) * vec2(1.5, .95) / .30; float an = atan(g.x, g.y), se = 6.2832 / 5., aa = abs(mod(an + se * .5, se) - se * .5), rr = length(g) * (cos(aa) + sin(aa) * 1.9); if (rr < 1.) fc = vFl.z > 1.5 ? vec3(.22, .155, .025) : vec3(.19); } diffuseColor.rgb = fc;`;
const tint = (g, c, s) => { const n = g.attributes.position.count; g.setAttribute('aCol', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c).flat(), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(n).fill(s), 1)); return g.index ? g.toNonIndexed() : g; };
const inst = (l) => { const m = mergeGeometries(l), g = new THREE.InstancedBufferGeometry(); for (const k in m.attributes) g.setAttribute(k, m.attributes[k]); return g; };
const fanGeo = () => inst([tint(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2).translate(0, .02, 0), [.012, .012, .013], 0), tint(new THREE.CylinderGeometry(.24, .24, .2, 8).translate(0, .12, 0), [.10, .10, .10], 1), ...[0, 1, 2, 3].map((i) => tint(new THREE.BoxGeometry(.72, .03, .34).rotateX(.5).translate(.56, .16, 0).rotateY(i * Math.PI / 2), [.085, .085, .085], 1))]);
const capGeo = () => { const l = [], n = 14; for (let i = 0; i < n; i++) l.push(tint(new THREE.SphereGeometry(.62, 2, 7, i / n * Math.PI * 2, Math.PI * 2 / n, .25, 2.2).scale(1, .86, 1).translate(0, .46, 0), i % 2 ? [.21, .21, .205] : [.045, .045, .045], 1)); l.push(tint(new THREE.CylinderGeometry(.22, .22, .06, 10).translate(0, 1.0, 0), [.20, .20, .20], 1)); return inst(l); };
const flagGeo = () => { const p = new THREE.PlaneGeometry(1.5, .95, 12, 4).translate(.75, -.475, 0), q = new THREE.CylinderGeometry(.045, .06, 1, 6).translate(0, .5, 0); return inst([tint(p, [1, 1, 1], 0), tint(q, [1, 1, 1], 1)]); };
const m4 = new THREE.Matrix4(), track = (b, x, y, z, yaw) => { m4.makeRotationY(yaw).setPosition(x, y, z); const o = b.was, n = o ? MOTION.add(o, m4) : 1; (b.was ||= new THREE.Matrix4()).copy(m4); return n; };
const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU);
export class Life {
  constructor(world, ents, fx, scene, theme) {
    this.w = world; this.en = ents; this.fx = fx; this.r = mulberry(world.map.def.seed * 31 + 7); this.t = 0; this.scan = 0; this.list = 0; this.loud = []; const m = world.map, city = !!m.city, win = theme === 'winter', R = this.r; this.smoke = new Smoke(fx);
    this.steam = city ? this.spots(26, (i, x, z) => m.road?.[i] > 0 || m.roadCell?.[i] > 0 ? 1 : 0, 18) : [];
    // who lives here
    this.flocks = []; this.herds = []; const flock = (kind, n, s) => { const b = BIRDS[kind]; this.flocks.push({ kind, b, x: s.x, z: s.z, hx: s.x, hz: s.z, st: kind === 'gull' ? 'fly' : 'sit', until: 1e9, dir: R() * TAU, birds: Array.from({ length: n }, () => ({ x: s.x + (R() - .5) * 14, z: s.z + (R() - .5) * 14, y: kind === 'gull' ? b[4] : 0, vx: 0, vz: 0, yaw: R() * TAU, bank: 0, ph: R() * TAU, a: R() * TAU, rad: 6 + R() * 15, h: (R() - .5) * 7, sp: .8 + R() * .4, sit: kind === 'gull' ? 0 : 1, sz: .88 + R() * .24, gl: R() * 9, ox: (R() - .5) * 9, oz: (R() - .5) * 9 })) }); };
    const open = (i, x, z) => this.free(x, z) ? 1 : 0, shore = (i, x, z) => { const h = heightAt(m.H, x, z); return h > -2.5 && h < .8 ? 1 : 0; };
    for (const s of this.spots(city ? 2 : 5, shore, 70)) flock('gull', 5 + (R() * 5 | 0), s); for (const s of this.spots(city ? 11 : 0, open, 45)) flock('pigeon', 8 + (R() * 9 | 0), s); for (const s of this.spots(city ? 2 : 8, open, 60)) flock('crow', 5 + (R() * 7 | 0), s);
    const seen = (x, z) => { for (let k = 1; k < 9; k++) if (world.block[this.cell(x + CAM_DIR.x * k * 3.4, z + CAM_DIR.z * k * 3.4)] === 2) return false; return true; }, nearWood = (i, x, z) => { if (!this.free(x, z) || !seen(x, z) || m.starts.some((s) => Math.hypot(s.x - x, s.z - z) < 62)) return 0; for (let a = 0; a < 8; a++) if (world.block[this.cell(x + Math.cos(a * .785) * 11, z + Math.sin(a * .785) * 11)] === 2) return 1; return 0; }, byHamlet = (i, x, z) => { if (!this.free(x, z)) return 0; const d = Math.min(...(m.hamlets || []).concat(m.village || []).map((h) => Math.hypot(h.x - x, h.z - z))); return d > 24 && d < 62 ? 1 : 0; };
    const near = (s) => { for (let k = 0; k < 20; k++) { const x = s.x + (R() - .5) * 11, z = s.z + (R() - .5) * 11; if (this.free(x, z)) return { x, z }; } return { x: s.x, z: s.z }; }, herd = (kind, n, s) => this.herds.push({ kind, b: HERDS[kind], x: s.x, z: s.z, flee: 0, l: Array.from({ length: n }, () => ({ ...near(s), yaw: R() * TAU, v: 0, ph: R() * 6, head: 1, tx: null, tz: 0, wait: R() * 9, sz: .86 + R() * .24, c: .85 + R() * .3 })) });
    if (!city) { for (const s of this.spots(5, nearWood, 70)) herd('deer', 3 + (R() * 3 | 0), s); if (!win) for (const s of this.spots(4, byHamlet, 40)) herd('sheep', 6 + (R() * 5 | 0), s); }
    const nb = this.flocks.reduce((n, f) => n + f.birds.length, 0); if (nb) scene.add(this.birds = herdMesh(birdGeo(), nb, BVERT, 'attribute vec2 aW;\n', 'vCl = mix(iC.rgb, vec3(dot(iC.rgb, vec3(.33)) * .16), smoothstep(.72, 1., aW.y));', { key: 'bird' }));
    scene.add(this.fans = herdMesh(fanGeo(), 420, SPIN, 'attribute float aS; attribute vec3 aCol; uniform float uTime;\n', 'vCl = aCol;', { key: 'fan', norm: SPINN }), this.caps = herdMesh(capGeo(), 260, SPIN, 'attribute float aS; attribute vec3 aCol; uniform float uTime;\n', 'vCl = aCol;', { key: 'fan', norm: SPINN }), this.flags = herdMesh(flagGeo(), 90, FLAG, 'attribute float aS; uniform float uTime; uniform vec2 uWind; varying vec4 vFl;\n', 'vCl = iC.rgb; vFl = vec4(uv, iB.y, aS);', { key: 'flag', fpars: 'varying vec4 vFl;\n', color: FLAGC, norm: 'float fk = sin(position.x * 7. - uTime * 6.5 + iB.x) * .55 * smoothstep(0., .5, position.x); vec2 fw = normalize(uWind); objectNormal = aS > .5 ? vec3(0., 1., 0.) : normalize(vec3(-fw.y, .25, fw.x) + vec3(fw.x, 0., fw.y) * fk);' }));
    this.beasts = {}; for (const k in HERDS) { const n = this.herds.filter((h) => h.kind === k).reduce((a, h) => a + h.l.length, 0); if (n) scene.add(this.beasts[k] = herdMesh(beast(k), n, HVERT, 'attribute vec3 aCol, aL;\n', 'vCl = aCol * iC.x;', { key: 'beast', norm: HNORM })); }
  }
  cell(x, z) { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? 0 : j * N + i; }
  free(x, z) { const i = this.cell(x, z); if (!i || this.w.block[i] || this.w.owner[i]) return false; const h = heightAt(this.w.map.H, x, z); return h > .7 && Math.abs(heightAt(this.w.map.H, x + 3, z) - h) + Math.abs(heightAt(this.w.map.H, x, z + 3) - h) < 1.6; }
  spots(n, ok, gap) { const out = []; for (let t = 0; t < 4000 && out.length < n; t++) { const i = (3 + this.r() * (N - 6) | 0) * N + (3 + this.r() * (N - 6) | 0), x = (i % N + .5) * CELL - HALF, z = ((i / N | 0) + .5) * CELL - HALF; if (ok(i, x, z) && !out.some((s) => Math.hypot(s.x - x, s.z - z) < gap)) out.push({ x, z }); } return out; }
  scare(x, z, r) { if (this.loud.length < 24) this.loud.push([x, z, r]); }
  // the nearest reason to run: something loud, a vehicle on the move, a soldier close by
  threat(x, z, veh) { for (const [a, b, r] of this.loud) if (Math.hypot(a - x, b - z) < r) return [a, b]; for (const u of this.w.units) { if (u.dead || u.inside) continue; const r = u.d.cls === 'inf' ? veh * .5 : u.d.alt ? veh * 1.2 : veh; if (Math.abs(u.x - x) < r && Math.abs(u.z - z) < r && Math.hypot(u.x - x, u.z - z) < r && (u.moving || u.d.cls !== 'inf' && u.spd > .4)) return [u.x, u.z]; } return null; }
  // everything on buildings: smoke from what is lit, fans and turning vents where there is power, flags
  chimneys() {
    const S = this.smoke, w = this.w, en = this.en, F = this.fans, C = this.caps, L = this.flags; S.begin(); let nf = 0, nc = 0, nl = 0; const put = (me, n, a, b, c) => { const [A, B, D, V] = me.userData.at; if (n >= A.count) return; A.array.set(a, n * 4); B.array.set(b, n * 4); D.array.set(c, n * 4); V.array[n * 4] = 1; };
    for (const b of w.blds) {
      if (b.dead || b.build < 1 || !b.shown || !en.inView(b.x, b.z, 18 + (b.d.tall || 0))) continue; const lk = en.st.get(b.id)?.lk; if (!lk || b.d.neutral && lk.sw?.[1] > .3) continue; const m = model(b.type, b.d.neutral ? lk.f : en.facOf(b)), c = Math.cos(lk.r * Math.PI / 2), q = Math.sin(lk.r * Math.PI / 2), up = lk.up || 1, on = b.p < 0 || w.powered(w.players[b.p]), well = b.hp > b.mhp * .5; let top = null;
      for (let i = 0; i < (m.marks?.length || 0); i++) { const [t, x, y, z, s] = m.marks[i], X = b.x + x * c + z * q, Y = b.y + y * up, Z = b.z + z * c - x * q, id = b.id * 7 + i * 3; if (!top || y > top[1]) top = [X, y, Z, Y];
        if (t === 'fan') { if (on) put(F, nf++, [X, Y, Z, s * 1.12], [id % 6.28, 5 + id % 3, 0, 0], [1, 1, 1, 0]); } else if (t === 'turbine') { if (on || b.d.neutral) put(C, nc++, [X, Y, Z, s * 1.22], [id % 6.28, 2.2 + id % 3 * .7, 0, 0], [1, 1, 1, 0]); }
        if (SMOKE[t] && well && on && (id * .618 % 1) < LIT[t]) S.add(X, Y, Z, Math.min(.8, .22 + s * .5), SMOKE[t], id); }
      const col = en.color(b), kind = b.p < 0 ? 0 : 1 + (w.players[b.p].faction & 1); for (const [x, y, z] of m.flags || []) put(L, nl++, [b.x + x * c + z * q, b.y + y * up, b.z + z * c - x * q, 1.35], [b.id % 7 + x, kind, 0, 0], b.p < 0 ? [.40, .40, .37, 0] : [col.r, col.g, col.b, 0]);
      if (top && w.map.city && (b.type === 'high' || b.type === 'office') && b.id % 2) put(L, nl++, [top[0] + 1.2, top[3] + 4.6, top[2] + 1.2, 2.1], [b.id % 7, 3, 1, 0], [1, 1, 1, 0]);
    }
    this.steam.forEach((s, i) => { if (en.inView(s.x, s.z, 14)) S.add(s.x, heightAt(w.map.H, s.x, s.z) + .1, s.z, .8, [.78, .27, 4.4, 2.3], i + 5); }); S.end(); this.show(F, Math.min(nf, F.userData.at[0].count)); this.show(C, Math.min(nc, C.userData.at[0].count)); this.show(L, Math.min(nl, L.userData.at[0].count));
  }
  update(dt) {
    this.t += dt; const T = this.t; if ((this.list -= dt) <= 0) { this.list = .3; this.chimneys(); } const look = (this.scan -= dt) <= 0; if (look) this.scan = .25; dt = Math.min(dt, .1); this.fly(dt, T, look); this.graze(dt, look); if (look) this.loud.length = 0;
  }
  fly(dt, T, look) {
    if (!this.birds) return; const at = this.birds.userData.at, [A, B, C, V] = at.map((a) => a.array), H = this.w.map.H, R = this.r; let n = 0;
    for (const f of this.flocks) {
      const [span, col, , cruise, high, beat, glide] = f.b;
      if (look && f.st === 'sit') { const th = this.threat(f.x, f.z, 21); if (th) { f.st = 'fly'; f.until = T + 14 + R() * 16; f.dir = Math.atan2(f.x - th[0], f.z - th[1]); for (const b of f.birds) b.sit = -R() * .7; } }
      if (f.st === 'fly') {
        // the flock wanders as one; the birds circle inside it
        f.dir += (R() - .5) * dt * 1.6; const hx = f.hx - f.x, hz = f.hz - f.z, d = Math.hypot(hx, hz); if (d > 55) f.dir += wrap(Math.atan2(hx, hz) - f.dir) * dt * .8; f.x += Math.sin(f.dir) * 2.6 * dt; f.z += Math.cos(f.dir) * 2.6 * dt;
        if (T > f.until) { for (let k = 0; k < 12; k++) { const a = R() * TAU, r = 8 + R() * 45, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r; if (this.free(x, z) && !this.threat(x, z, 30)) { f.st = 'land'; f.x = x; f.z = z; break; } } if (f.st === 'fly') f.until = T + 5; }
      } else if (f.st === 'land' && look) { if (this.threat(f.x, f.z, 24)) { f.st = 'fly'; f.until = T + 12; for (const b of f.birds) b.sit = Math.min(b.sit, 0); } else if (f.birds.every((b) => b.sit === 1)) f.st = 'sit'; }
      const view = this.en.inView(f.x, f.z, 45);
      for (const b of f.birds) {
        let amp = 0, fold = 0;
        if (b.sit === 1 && f.st !== 'fly') { // on the ground: a hop now and then, pecking in between
          fold = 1; if (view && R() < dt * .35) { b.yaw += (R() - .5) * 2.4; b.hop = .3; } if (b.hop > 0) { b.hop -= dt; b.x += Math.sin(b.yaw) * dt * 1.5; b.z += Math.cos(b.yaw) * dt * 1.5; } b.y = heightAt(H, b.x, b.z) + .10 * span + (b.hop > 0 ? Math.sin(b.hop / .3 * Math.PI) * .16 : 0); b.bank *= .8;
        } else {
          if (b.sit === 1) b.sit = 0; if (b.sit < 0) { b.sit = Math.min(0, b.sit + dt); fold = 1; } else {
            let tx, tz, ty, sp = cruise * b.sp; if (f.st === 'fly') { b.a += dt * cruise * .8 / b.rad * (b.h > 0 ? 1 : -1); tx = f.x + Math.sin(b.a) * b.rad; tz = f.z + Math.cos(b.a) * b.rad; ty = Math.max(.3, heightAt(H, b.x, b.z)) + high + b.h + (this.w.map.city ? 4 : 0); } else { tx = f.x + b.ox; tz = f.z + b.oz; const d = Math.hypot(tx - b.x, tz - b.z); ty = heightAt(H, tx, tz) + .1 * span + Math.min(high, d * .55); sp = Math.min(sp, 1.6 + d * .9); if (d < .7 && b.y - ty < .5) { b.sit = 1; b.vx = b.vz = 0; } }
            const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz) || 1, k = 1 - Math.exp(-dt * 1.9); b.vx += (dx / d * sp - b.vx) * k; b.vz += (dz / d * sp - b.vz) * k; b.x += b.vx * dt; b.z += b.vz * dt; const up = Math.max(-5, Math.min(6.5, (ty - b.y) * 1.1)); b.y += up * dt; const y0 = b.yaw; b.yaw = Math.atan2(b.vx, b.vz); b.bank += (Math.max(-.9, Math.min(.9, -wrap(b.yaw - y0) / Math.max(dt, .004) * .5)) - b.bank) * (1 - Math.exp(-dt * 5)); amp = up > 1.2 || f.st === 'land' ? 1 : (Math.sin(T * .55 + b.gl) * .5 + .5 < glide ? .12 : .8); b.am = (b.am ?? 1) + (amp - (b.am ?? 1)) * Math.min(1, dt * 5); amp = b.am; b.ph += dt * beat * TAU * (.75 + amp * .4);
          }
        }
        if (!view) continue; const j = n++ * 4; A[j] = b.x; A[j + 1] = b.y; A[j + 2] = b.z; A[j + 3] = b.yaw; B[j] = b.ph; B[j + 1] = amp; B[j + 2] = fold; B[j + 3] = span * b.sz; C[j] = col[0]; C[j + 1] = col[1]; C[j + 2] = col[2]; C[j + 3] = b.bank; V[j] = fold ? 1 : track(b, b.x, b.y, b.z, b.yaw);
      }
    }
    this.show(this.birds, n);
  }
  graze(dt, look) {
    const R = this.r, H = this.w.map.H, cnt = {}; for (const k in this.beasts) cnt[k] = 0;
    for (const h of this.herds) {
      const [size, walk, run, near] = h.b; let cx = 0, cz = 0; for (const a of h.l) { cx += a.x / h.l.length; cz += a.z / h.l.length; } h.x = cx; h.z = cz; if (look) { const th = this.threat(cx, cz, near); if (th) { h.flee = 2.6 + R() * 1.6; h.from = th; } } h.flee -= dt; const view = this.en.inView(cx, cz, 30), me = this.beasts[h.kind], [A, B, C, V] = me.userData.at.map((a) => a.array);
      if (!view && h.flee < 0) continue;
      for (const a of h.l) {
        let want = 0, dir = a.yaw; if (h.flee > 0) { want = run * (.85 + a.sz * .15); dir = Math.atan2(cx - h.from[0], cz - h.from[1]) + (a.c - 1) * 1.6; a.tx = null; a.wait = 1 + R() * 4; }
        else if (a.tx !== null) { const dx = a.tx - a.x, dz = a.tz - a.z; if (Math.hypot(dx, dz) < .5) { a.tx = null; a.wait = 4 + R() * 12; } else { want = walk; dir = Math.atan2(dx, dz); } } else if ((a.wait -= dt) < 0) { const x = cx + (R() - .5) * 15, z = cz + (R() - .5) * 15; if (this.free(x, z)) { a.tx = x; a.tz = z; } else a.wait = 2; }
        a.v += (want - a.v) * (1 - Math.exp(-dt * 4)); if (want) { // steer round water, woods, walls
          for (const o of [0, .6, -.6, 1.2, -1.2, 2, -2]) if (this.free(a.x + Math.sin(dir + o) * 3.2, a.z + Math.cos(dir + o) * 3.2)) { dir += o; break; } a.yaw += wrap(dir - a.yaw) * (1 - Math.exp(-dt * (h.flee > 0 ? 7 : 3))); }
        const nx = a.x + Math.sin(a.yaw) * a.v * dt, nz = a.z + Math.cos(a.yaw) * a.v * dt; if (this.free(nx, nz)) { a.x = nx; a.z = nz; } else { a.v = 0; a.tx = null; } a.ph += a.v * dt * (h.flee > 0 ? 1.5 : 3.2) / size * 1.6; a.head += ((h.flee > 0 || want ? .1 : (a.wait * .37 + a.c * 7) % 3 < .7 ? 0 : 1) - a.head) * (1 - Math.exp(-dt * 2.5));
        const j = cnt[h.kind]++ * 4; A[j] = a.x; A[j + 1] = heightAt(H, a.x, a.z); A[j + 2] = a.z; A[j + 3] = a.yaw; B[j] = a.ph; B[j + 1] = Math.min(1, a.v / (walk * 2.2)); B[j + 2] = a.head; B[j + 3] = size * a.sz; C[j] = a.c; V[j] = a.v > .05 ? track(a, a.x, A[j + 1], a.z, a.yaw) : 1;
      }
    }
    for (const k in this.beasts) this.show(this.beasts[k], cnt[k]);
  }
  show(me, n) { me.geometry.instanceCount = n; me.visible = n > 0; if (n) for (const a of me.userData.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
}
