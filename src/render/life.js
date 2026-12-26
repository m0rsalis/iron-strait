// What moves without being part of the game: smoke from chimneys, steam in the city, fans, vents and flags. It only reads the world
// and has its own dice, so a match plays the same without it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G, COMMON, patch, depthPatch, CAM_RIGHT, CAM_UP } from './globals.js';
import { DEPTH, DGL } from './fx.js';
import { held, isHeld } from './fit.js';
import { model } from './models.js';
import { heightAt, mulberry, N, HALF } from '../sim/map.js';
import { CELL } from '../sim/data.js';

// ---- chimneys ---- where they stand comes with the model (marks, written by tools/models/bld.mjs)
// what comes out: brightness, thickness, width at the end, climb in m/s
const SMOKE = { chim: [.62, .38, 2.8, 2.0], stack: [.36, .56, 5.2, 2.9], vent: [.88, .26, 1.6, 1.0], steam: [.80, .20, 4.8, 2.4] };
const LIT = { chim: .72, stack: 1, vent: .3, steam: 1 }; // share of them in use
const PUFFS = 13, MAXC = 150;
class Smoke {
  constructor(fx) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = ['aA', 'aB'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * PUFFS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); this.k = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * PUFFS * 2), 2); this.k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aK', this.k); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.g = g;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor /* it has to cover what is behind it, see Late in engine.js */, uniforms: { ...G, ...DEPTH, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uAmb: { value: fx.amb } },
      vertexShader: /* glsl */`attribute vec4 aA, aB; attribute vec2 aK; uniform float uTime, uSnow; uniform vec2 uWind; uniform vec3 uCR, uCU, uSunDir; uniform sampler2D uNoise; varying vec2 vU; varying vec4 vC; varying vec3 vW;
        void main(){ float life = 9.5, n = uTime / life + aK.x, t = fract(n), age = t * life, sd = fract(sin(floor(n) * 12.99 + aK.x * 78.2 + aK.y) * 4375.5); vU = position.xy; float gust = texture2D(uNoise, aA.xz * .012 - uWind * uTime * .06).g;
          // it leaves the chimney straight up, then the wind takes it; every puff drifts a little differently
          vec3 p = aA.xyz + vec3(0., aB.w * age * (1. - t * .35), 0.); p.xz += uWind * age * age * .105 * (.5 + gust) + vec2(sin(age * .9 + aK.y + sd * 2.), cos(age * .8 + aK.y * 1.7)) * age * .07; float s = mix(aA.w, aB.z, pow(t, .75)) * (.85 + sd * .4), a = sd * 6.28 + age * (sd - .5) * .5;
          float soot = 1. - .62 * step(.5, uSnow); /* coal smoke: pale before dark woods, dark before snow */ vC = vec4(vec3(mix(aB.x, aB.x * .7 + .25, t)) * soot, aB.y * mix(.72, 1., smoothstep(0., .22, t)) * smoothstep(0., .02, t) * pow(1. - t, .5)); /* a thin thread at the mouth that opens into a plume; thick at the mouth it would look like a ball */ vec3 vel = vec3(uWind.x * age * .21, aB.w * (1. - t * .7), uWind.y * age * .21); vec2 dv = normalize(vec2(dot(vel, uCR), dot(vel, uCU)) + vec2(0., .001)); dv = normalize(dv + vec2(-dv.y, dv.x) * (sd - .5) * .2);
          // Long enough to reach the next puff, so that nothing hangs loose above the chimney. The pattern belongs to the smoke, not to the puff: it is
          // counted from the moment that smoke left the chimney, so puffs lying over one another show the same billows and make one plume.
          float sp = max(length(vel), .4), ln = max(1.35, sp * life / PUFFS * 1.15 / s); vec2 q = dv * position.y * ln + vec2(dv.y, -dv.x) * position.x * .85; vM = vec4((uTime - age - position.y * ln * s / sp) * .62 + aK.y * 3., position.x * .7 + aK.y, t, dot(normalize(vec2(dot(uSunDir, uCR), dot(uSunDir, uCU)) + 1e-4), vec2(dv.y, -dv.x) * position.x + dv * position.y * .3)); vW = p + (uCR * q.x + uCU * q.y) * s; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); vSd = sd; }`.replace('varying vec3 vW;', 'varying vec3 vW; varying float vSd; varying vec4 vM;').replace('PUFFS', PUFFS.toFixed(1)),
      fragmentShader: COMMON + DGL + /* glsl */`uniform vec3 uSunCol, uAmb; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vSd; varying vec4 vM;
        void main(){ float gap = room(); if (gap < 0.) discard; float r = length(vU), n0 = texture2D(uNoise, vM.xy * vec2(.16, .22) + vM.z * .05).r, n = n0 * .46 + texture2D(uNoise, vM.xy * vec2(.45, .6) + n0 * .25 + vM.z * .12).g * .32 + texture2D(uNoise, vM.xy * vec2(1.1, 1.4) + n0 * .3 + vSd * .15).b * .22; float w = abs(vU.x), a = smoothstep(.95, .1, w * w + abs(w) * .25 + (n - .5) * mix(1.6, 3.6, vM.z)) * smoothstep(1., .35, r) * vC.a * smoothstep(0., 1.2, gap); if (uFowOn > .5) a *= smoothstep(.1, .7, texture2D(uFow, mapUv(vW.xz)).r); if (a < .003) discard;
          vec3 lit = uSunCol * (.12 + .62 * smoothstep(-.9, 1., vM.w + (.5 - n) * 4.2)) * cloudShadow(vW.xz) + uAmb * (.75 + .3 * vU.y); gl_FragColor = vec4(vC.rgb * lit * a, a); }` });
    this.me = new THREE.Mesh(g, m); this.me.frustumCulled = false; this.me.renderOrder = 9; fx.soft.add(this.me); this.n = 0;
  }
  begin() { this.n = 0; }
  add(x, y, z, w, [c, al, end, up], id) { if (this.n >= MAXC) return; for (let i = 0; i < PUFFS; i++) { const j = this.n * PUFFS + i; this.a[0].array.set([x, y, z, w], j * 4); this.a[1].array.set([c, al, end, up], j * 4); this.k.array.set([(i + (id * .37 % 1)) / PUFFS, id * 1.7 % 6.28], j * 2); } this.n++; }
  end() { this.g.instanceCount = this.n * PUFFS; this.me.visible = this.n > 0; for (const a of [...this.a, this.k]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * PUFFS * a.itemSize); a.needsUpdate = true; } }
}

// one mesh for many small things that share a shape
function many(g, max, vert, vpars, color, extra = {}) {
  const at = ['iA', 'iB', 'iC'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const vp = 'attribute vec4 iA, iB, iC;\n' + vpars, key = extra.key;
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }), { key, vpars: vp + 'varying vec3 vCl;\n', vnormal: extra.norm, vert: vert + color, fpars: 'varying vec3 vCl;\n' + (extra.fpars || ''), color: extra.color || 'diffuseColor.rgb = vCl;' });
  const me = new THREE.Mesh(g, mat); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; me.customDepthMaterial = depthPatch({ key, side: THREE.DoubleSide, vpars: vp, vert }); me.userData.at = at; return me;
}
// ---- turning things on roofs, flags ----
const SPIN = 'float sa = iB.x + uTime * iB.y * aS, sc = cos(sa), ss = sin(sa); transformed = iA.xyz + vec3(position.x * sc + position.z * ss, position.y, position.z * sc - position.x * ss) * iA.w;', SPINN = 'float sb = iB.x + uTime * iB.y * aS; objectNormal = vec3(normal.x * cos(sb) + normal.z * sin(sb), normal.y, normal.z * cos(sb) - normal.x * sin(sb));';
const FLAG = 'if (aS > .5) transformed = iA.xyz + vec3(position.x * iB.z, (position.y * 5.2 - 5.2) * iB.z + .1, position.z * iB.z); else { vec2 fd = normalize(uWind); float fx = position.x, fa = smoothstep(0., .6, fx), fs = sin(fx * 7. - uTime * 6.5 + iB.x) * .10 * fa + sin(fx * 3.1 - uTime * 4.1 + iB.x * 2. + position.y * 2.) * .09 * fa, fl = .86 + .14 * sin(uTime * .7 + iB.x); transformed = iA.xyz + (vec3(fd.x, 0., fd.y) * fx * fl + vec3(-fd.y, 0., fd.x) * fs + vec3(0., position.y - fx * (1. - fl) * .9 - fx * .03, 0.)) * iA.w; }';
// 0 plain, 1 white star, 2 yellow star, 3 stars and stripes
// the colours of an army fly beside a band in the player's colour: kind 4 and up is the side plus twice the army
const NATION = `{ float n = floor(vFl.z - 3.5); vec2 q = vec2((fu.x - .30) / .70, 1. - fu.y); vec3 W = vec3(.23, .225, .21), R = vec3(.17, .012, .015), B = vec3(.014, .028, .13), K = vec3(.009), Y = vec3(.26, .155, .012); if (q.x > 0.) {
  if (n < .5) { fc = fract(q.y * 3.5) < .5 ? R : W; if (q.x < .44 && q.y < .57) { vec2 g = fract(vec2(q.x / .44 * 4., q.y / .57 * 3.)) - .5; fc = length(g) < .27 ? W : B; } } else if (n < 1.5) { fc = R; vec2 g = (q - vec2(.24, .30)) * vec2(1.25, .95); float l = length(g); if (l < .15 && length(g - vec2(.05, -.03)) > .115 || abs(g.x + g.y) < .025 && l < .13) fc = Y; }
  else if (n < 2.5) { vec2 g = q - .5; float d = min(abs(g.x - g.y), abs(g.x + g.y)), c = min(abs(g.x) * 1.35, abs(g.y)); fc = c < .085 ? R : c < .15 ? W : d < .045 ? R : d < .12 ? W : B; } else if (n < 3.5) fc = q.x < .5 - abs(q.y - .5) ? B : q.y < .5 ? W : R; else if (n < 5.5) { fc = q.y < .333 ? K : q.y < .667 ? R : Y; if (n > 4.5) { float l = length((q - .5) * vec2(1.3, .95)); if (l < .20) fc = l > .15 ? Y : l > .07 ? R : Y; } }
  else if (n < 6.5) fc = q.x < .333 ? B : q.x < .667 ? W : R; else fc = q.y < .5 ? W : R; } }`;
const FLAGC = `vec2 fu = vFl.xy; vec3 fc = mix(vec3(dot(vCl, vec3(.33))), vCl, .78) * .21; if (vFl.w > .5) fc = vec3(.10); else if (vFl.z > 3.5) ${NATION} else if (vFl.z > 2.5) { fc = fract(fu.y * 6.5) > .5 ? vec3(.22, .215, .20) : vec3(.15, .014, .017); if (fu.x < .42 && fu.y > .46) { vec2 g = fract(vec2(fu.x / .42 * 6., (fu.y - .46) / .54 * 5.)) - .5; fc = length(g) < .24 ? vec3(.22) : vec3(.016, .024, .085); } } else if (vFl.z > .5) { vec2 g = (fu - vec2(.5, .5)) * vec2(1.5, .95) / .30; float an = atan(g.x, g.y), se = 6.2832 / 5., aa = abs(mod(an + se * .5, se) - se * .5), rr = length(g) * (cos(aa) + sin(aa) * 1.9); if (rr < 1.) fc = vFl.z > 1.5 ? vec3(.22, .155, .025) : vec3(.19); } diffuseColor.rgb = fc;`;
const tint = (g, c, s) => { const n = g.attributes.position.count; g.setAttribute('aCol', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c).flat(), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(n).fill(s), 1)); return g.index ? g.toNonIndexed() : g; };
const inst = (l) => { const m = mergeGeometries(l), g = new THREE.InstancedBufferGeometry(); for (const k in m.attributes) g.setAttribute(k, m.attributes[k]); return g; };
const fanGeo = () => inst([tint(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2).translate(0, .02, 0), [.012, .012, .013], 0), tint(new THREE.CylinderGeometry(.24, .24, .2, 8).translate(0, .12, 0), [.10, .10, .10], 1), ...[0, 1, 2, 3].map((i) => tint(new THREE.BoxGeometry(.72, .03, .34).rotateX(.5).translate(.56, .16, 0).rotateY(i * Math.PI / 2), [.085, .085, .085], 1))]);
const capGeo = () => { const l = [], n = 14; for (let i = 0; i < n; i++) l.push(tint(new THREE.SphereGeometry(.62, 2, 7, i / n * Math.PI * 2, Math.PI * 2 / n, .25, 2.2).scale(1, .86, 1).translate(0, .46, 0), i % 2 ? [.21, .21, .205] : [.045, .045, .045], 1)); l.push(tint(new THREE.CylinderGeometry(.22, .22, .06, 10).translate(0, 1.0, 0), [.20, .20, .20], 1)); return inst(l); };
const flagGeo = () => { const p = new THREE.PlaneGeometry(1.5, .95, 12, 4).translate(.75, -.475, 0), q = new THREE.CylinderGeometry(.045, .06, 1, 6).translate(0, .5, 0); return inst([tint(p, [1, 1, 1], 0), tint(q, [1, 1, 1], 1)]); };
export class Life {
  constructor(world, ents, fx, scene) {
    this.w = world; this.en = ents; this.fx = fx; this.r = mulberry(world.map.def.seed * 31 + 7); this.list = 0; const m = world.map, city = !!m.city; this.smoke = new Smoke(fx);
    this.steam = city ? this.spots(26, (i, x, z) => m.road?.[i] > 0 || m.roadCell?.[i] > 0 ? 1 : 0, 18) : [];
    scene.add(this.fans = many(fanGeo(), 420, SPIN, 'attribute float aS; attribute vec3 aCol; uniform float uTime;\n', 'vCl = aCol;', { key: 'fan', norm: SPINN }), this.caps = many(capGeo(), 260, SPIN, 'attribute float aS; attribute vec3 aCol; uniform float uTime;\n', 'vCl = aCol;', { key: 'fan', norm: SPINN }), this.flags = many(flagGeo(), 90, FLAG, 'attribute float aS; uniform float uTime; uniform vec2 uWind; varying vec4 vFl;\n', 'vCl = iC.rgb; vFl = vec4(uv, iB.y, aS);', { key: 'flag', fpars: 'varying vec4 vFl;\n', color: FLAGC, norm: 'float fk = sin(position.x * 7. - uTime * 6.5 + iB.x) * .55 * smoothstep(0., .5, position.x); vec2 fw = normalize(uWind); objectNormal = aS > .5 ? vec3(0., 1., 0.) : normalize(vec3(-fw.y, .25, fw.x) + vec3(fw.x, 0., fw.y) * fk);' }));
  }
  cell(x, z) { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? 0 : j * N + i; }
  spots(n, ok, gap) { const out = []; for (let t = 0; t < 4000 && out.length < n; t++) { const i = (3 + this.r() * (N - 6) | 0) * N + (3 + this.r() * (N - 6) | 0), x = (i % N + .5) * CELL - HALF, z = ((i / N | 0) + .5) * CELL - HALF; if (ok(i, x, z) && !out.some((s) => Math.hypot(s.x - x, s.z - z) < gap)) out.push({ x, z }); } return out; }
  // everything on buildings: smoke from what is lit, fans and turning vents where there is power, flags
  chimneys() {
    const S = this.smoke, w = this.w, en = this.en, F = this.fans, C = this.caps, L = this.flags; S.begin(); let nf = 0, nc = 0, nl = 0; const put = (me, n, a, b, c) => { const [A, B, D] = me.userData.at; if (n >= A.count) return; A.array.set(a, n * 4); B.array.set(b, n * 4); D.array.set(c, n * 4); };
    for (const b of w.blds) {
      if (b.dead || b.build < 1 || !b.shown || !en.inView(b.x, b.z, 18 + (b.d.tall || 0))) continue; const lk = en.st.get(b.id)?.lk; if (!lk || b.d.neutral && lk.sw?.[1] > .3) continue; const m = model(b.type, b.d.neutral ? lk.f : en.facOf(b)), c = Math.cos(lk.r * Math.PI / 2), q = Math.sin(lk.r * Math.PI / 2), up = lk.up || 1, on = b.p < 0 || w.powered(w.players[b.p]), well = b.hp > b.mhp * .5; let top = null;
      for (let i = 0; i < (m.marks?.length || 0); i++) { const [t, x, y, z, s] = m.marks[i], X = b.x + x * c + z * q, Y = b.y + y * up, Z = b.z + z * c - x * q, id = b.id * 7 + i * 3; if (!top || y > top[1]) top = [X, y, Z, Y];
        if (t === 'fan') { if (on) put(F, nf++, [X, Y, Z, s * 1.12], [id % 6.28, 5 + id % 3, 0, 0], [1, 1, 1, 0]); } else if (t === 'turbine') { if (on || b.d.neutral) put(C, nc++, [X, Y, Z, s * 1.22], [id % 6.28, 2.2 + id % 3 * .7, 0, 0], [1, 1, 1, 0]); }
        if (SMOKE[t] && well && (on || b.type === 'power' /* overloaded, not out */) && (id * .618 % 1) < LIT[t]) S.add(X, Y, Z, Math.min(.8, .22 + s * .5), SMOKE[t], id); }
      const col = en.color(b), kind = b.p < 0 ? 0 : 4 + en.facOf(b); for (const [x, y, z] of isHeld(b) && held(b.type, lk.f)?.flags || m.flags || []) put(L, nl++, [b.x + x * c + z * q, b.y + y * up, b.z + z * c - x * q, 1.75], [b.id % 7 + x, kind, 0, 0], b.p < 0 ? [.40, .40, .37, 0] : [col.r, col.g, col.b, 0]);
      if (top && w.map.city && (b.type === 'high' || b.type === 'office') && b.id % 2) put(L, nl++, [top[0] + 1.2, top[3] + 4.6, top[2] + 1.2, 2.1], [b.id % 7, 3, 1, 0], [1, 1, 1, 0]);
    }
    this.steam.forEach((s, i) => { if (en.inView(s.x, s.z, 14)) S.add(s.x, heightAt(w.map.H, s.x, s.z) + .1, s.z, .45, [.78, .24, 3.6, 1.7], i + 5); }); S.end(); this.show(F, Math.min(nf, F.userData.at[0].count)); this.show(C, Math.min(nc, C.userData.at[0].count)); this.show(L, Math.min(nl, L.userData.at[0].count));
  }
  update(dt) { if ((this.list -= dt) <= 0) { this.list = .3; this.chimneys(); } }
  show(me, n) { me.geometry.instanceCount = n; me.visible = n > 0; if (n) for (const a of me.userData.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
}
