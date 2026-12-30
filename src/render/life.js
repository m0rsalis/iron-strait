// What moves without being part of the game: smoke from chimneys, steam in the city, fans, vents and flags. It only reads the world
// and has its own dice, so a match plays the same without it.
import { sizeOf } from './size.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G, COMMON, patch, depthPatch, CAM_RIGHT, CAM_UP } from './globals.js';
import { DEPTH, DGL } from './fx.js';
import { held, isHeld } from './fit.js';
import { model } from './models.js';
import { heightAt, mulberry, N, HALF } from '../sim/map.js';
import { CELL, COLORS } from '../sim/data.js';

// ---- chimneys ---- where they stand comes with the model (marks, written by tools/models/bld.mjs)
// what comes out: brightness, thickness, width at the end, climb in m/s
const SMOKE = { chim: [.30, .50, 2.3, 2.5], stack: [.18, .72, 5.0, 3.6], vent: [.62, .20, 1.7, 1.0], steam: [.66, .19, 4.8, 2.4], tower: [.74, .40, 4.8, 2.6] }; // tower: a cooling tower breathes white steam across its whole mouth
const LIT = { chim: .72, stack: 1, vent: .3, steam: 1 }; // share of them in use
const PUFFS = 13, MAXC = 150;
class Smoke {
  constructor(fx) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = ['aA', 'aB'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * PUFFS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); this.k = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * PUFFS * 2), 2); this.k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aK', this.k); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.g = g;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor /* it has to cover what is behind it, see Late in engine.js */, uniforms: { ...G, ...DEPTH, uCR: { value: CAM_RIGHT }, uCU: { value: CAM_UP }, uAmb: { value: fx.amb }, uNight: this.night = { value: 0 } },
      vertexShader: /* glsl */`attribute vec4 aA, aB; attribute vec2 aK; uniform float uTime, uSnow, uNight, uStorm; uniform vec2 uWind; uniform vec3 uCR, uCU, uSunDir; uniform sampler2D uNoise; varying vec2 vU; varying vec4 vC; varying vec3 vW;
        void main(){ float life = 9.5, n = uTime / life + aK.x, t = fract(n), age = t * life, sd = fract(sin(floor(n) * 12.99 + aK.x * 78.2 + aK.y) * 4375.5); vU = position.xy; float gust = texture2D(uNoise, aA.xz * .012 - uWind * uTime * .06).g;
          // it leaves the chimney straight up, then the wind takes it; every puff drifts a little differently
          vec3 p = aA.xyz + vec3(0., aB.w * age * (1. - t * .35) * mix(1., .30, uStorm), 0.); p.xz += normalize(uWind) * uStorm * (age * 1.9 + age * age * .10) /* a storm tears it off the roof and lays it flat */ + uWind * age * age * .085 * (.55 + gust) + vec2(sin(age * .9 + aK.y + sd * 2.), cos(age * .8 + aK.y * 1.7)) * age * .07; float s = mix(aA.w, aB.z, t) * (.85 + sd * .4), a = sd * 6.28 + age * (sd - .5) * .5;
          float soot = 1. - mix(.62, .12, step(.7, aB.x)) * step(.5, uSnow); /* coal smoke: pale before dark woods, dark before snow */ float br = mix(mix(aB.x, aB.x * .8 + .10, t) * soot, mix(.62, .34, step(.5, uSnow)), uNight); /* by night there is next to no light on it: soot would be a black hole over the roof, so it is a thin grey veil instead */ vC = vec4(vec3(br), mix(1., mix(.62, .80, step(.5, uSnow)), uNight) * aB.y * mix(.72, 1., smoothstep(0., .22, t)) * smoothstep(0., .02, t) * pow(1. - t, 1.05)); /* it thins out along its whole way: cut off at the end it would hang there like a ball of wool. A thin thread at the mouth that opens into a plume; thick at the mouth it would look like a ball */ vec2 away = uWind * age * .17 + normalize(uWind) * uStorm * (1.9 + age * .20); vec3 vel = vec3(away.x, aB.w * (1. - t * .7) * mix(1., .30, uStorm), away.y); vec2 dv = normalize(vec2(dot(vel, uCR), dot(vel, uCU)) + vec2(0., .001)); dv = normalize(dv + vec2(-dv.y, dv.x) * (sd - .5) * .2);
          // Long enough to reach the next puff, so that nothing hangs loose above the chimney. The pattern belongs to the smoke, not to the puff: it is
          // counted from the moment that smoke left the chimney, so puffs lying over one another show the same billows and make one plume.
          float sp = max(length(vel), .4), ln = max(1.35, sp * life / PUFFS * 1.15 / s); vec2 q = dv * position.y * ln + vec2(dv.y, -dv.x) * position.x * .85; vM = vec4((uTime - age - position.y * ln * s / sp) * .62 + aK.y * 3., position.x * .7 + aK.y, t, dot(normalize(vec2(dot(uSunDir, uCR), dot(uSunDir, uCU)) + 1e-4), vec2(dv.y, -dv.x) * position.x + dv * position.y * .3)); vW = p + (uCR * q.x + uCU * q.y) * s; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); vSd = sd; }`.replace('varying vec3 vW;', 'varying vec3 vW; varying float vSd; varying vec4 vM;').replace('PUFFS', PUFFS.toFixed(1)),
      fragmentShader: COMMON + DGL + /* glsl */`uniform vec3 uSunCol, uAmb; uniform float uNight; varying vec2 vU; varying vec4 vC; varying vec3 vW; varying float vSd; varying vec4 vM;
        void main(){ float gap = room(); if (gap < 0.) discard; float r = length(vU), n0 = texture2D(uNoise, vM.xy * vec2(.16, .22) + vM.z * .05).r, n = n0 * .46 + texture2D(uNoise, vM.xy * vec2(.45, .6) + n0 * .25 + vM.z * .12).g * .32 + texture2D(uNoise, vM.xy * vec2(1.1, 1.4) + n0 * .3 + vSd * .15).b * .22; float w = abs(vU.x), a = smoothstep(.95, .1, w * w + abs(w) * .25 + (n - .5) * mix(1.6, 3.6, vM.z)) * smoothstep(1., .35, r) * vC.a * smoothstep(0., 1.2, gap); if (uFowOn > .5) a *= smoothstep(.1, .7, texture2D(uFow, mapUv(vW.xz)).r); if (a < .003) discard;
          vec3 lit = uSunCol * (.12 + .62 * smoothstep(-.9, 1., vM.w + (.5 - n) * 4.2)) * cloudShadow(vW.xz) + uAmb * (.75 + .3 * vU.y); vec3 warm = vec3(1., .66, .36) * uNight * .085 * pow(1. - vM.z, 5.) * (.5 + n); /* lamps and windows of the yard below */ lit = mix(lit, vec3(dot(lit, vec3(.3, .59, .11))), .45); /* smoke is grey, however golden the light */ gl_FragColor = vec4((vC.rgb * lit + warm) * a, a); }` });
    this.me = new THREE.Mesh(g, m); this.me.frustumCulled = false; this.me.renderOrder = 9; fx.soft.add(this.me); this.n = 0;
  }
  begin(night = 0) { this.n = 0; this.night.value = Math.min(1, Math.max(0, (night - .2) / .7)); } // lamps count .05 to .3 by day, 1 and more by night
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
// A flag is heavy cloth: it hangs from its rope, sags towards its free end when the wind drops, and folds run through it that grow on their way out. fp: a point of the cloth, q = (along, down) in metres
export const FL_L = 1.9, FL_H = 1.16, FLAGF = `vec3 fp(vec2 q, float ph, vec2 fd) { // gt: the wind g added up over time. Time times g would make the folds run faster the longer the match lasts
  float u = q.x / ${FL_L}, g = .5 + .30 * sin(uTime * .43 + ph) + .20 * sin(uTime * 1.07 + ph * 2.3), dr = (.78 - .66 * g) * (.35 + .65 * u), a = u * (.35 + .65 * u), gt = .5 * uTime - .698 * cos(uTime * .43 + ph) - .187 * cos(uTime * 1.07 + ph * 2.3);
  float w1 = q.x * 4.6 - (uTime * 1.9 + 1.3 * gt) + ph + q.y * 1.5, w2 = q.x * 8.3 - (uTime * 3.2 + 1.7 * gt) + ph * 1.7 - q.y * 2.1, s = (sin(w1) * .20 + sin(w2) * .065) * a + sin(q.y * 5. + ph + uTime * .8) * .05 * (1. - g) * u;
  float x = q.x * cos(dr) * (.97 - .05 * a) + q.y * sin(dr) * .30 * u, y = -q.y - q.x * sin(dr) * .80 - .05 * u * sin(3.1416 * q.y / ${FL_H}); return vec3(fd.x * x - fd.y * s, y, fd.y * x + fd.x * s); }
`;
const FLAG = `if (aS > .5) transformed = iA.xyz + vec3(position.x * iB.z, (position.y * 5.2 - 5.2) * iB.z + .1, position.z * iB.z); else transformed = iA.xyz + fp(vec2(position.x, -position.y), iB.x, normalize(uWind)) * iA.w;`;
// the cloth is linen that has hung outside for a season: the colours are dull, the weave shows, the hem is double
// kind 0: a plain cloth in the colour of whoever holds the place; 4 and up: the flag of an army (the side plus twice the army)
const NATION = `{ float n = floor(vFl.z - 3.5); vec2 q = vec2(fu.x, 1. - fu.y); vec3 W = vec3(.235, .225, .20), R = vec3(.150, .014, .016), B = vec3(.014, .024, .092), K = vec3(.011), Y = vec3(.225, .135, .014);
  if (n < .5) { fc = fract(q.y * 6.5) < .5 ? R : W; if (q.x < .40 && q.y < .5385) { vec2 c = vec2(q.x / .40 * 6., q.y / .5385 * 5.), g = fract(c) - .5; fc = mix(B, W, smoothstep(.34, .20, length(g))); } } else if (n < 1.5) { fc = R; vec2 g = (q - vec2(.17, .26)) * vec2(1.64, 1.); float l = length(g); if (l < .125 && length(g - vec2(-.035, -.03)) > .105 && g.x + g.y > -.12 || abs(g.x - g.y) < .016 && l < .12) fc = Y; vec2 h = g - vec2(0., -.16); if (length(h) < .034) fc = Y; }
  else if (n < 2.5) { vec2 g = q - .5; float d1 = g.x - g.y, d2 = g.x + g.y, d = min(abs(d1), abs(d2)), c = min(abs(g.x) * 1.64, abs(g.y)); fc = c < .10 ? R : c < .165 ? W : d < .032 ? R : d < .10 ? W : B; } else if (n < 3.5) fc = q.x < .5 - abs(q.y - .5) ? B : q.y < .5 ? W : R; else if (n < 5.5) { fc = q.y < .333 ? K : q.y < .667 ? R : Y; if (n > 4.5) { float l = length((q - .5) * vec2(1.64, 1.)); if (l < .19) fc = l > .15 ? Y : l > .13 ? R : abs(q.x - .5) * 1.64 < .025 && q.y < .60 || abs(q.y - .40) < .025 && l < .11 ? Y : R; } }
  else if (n < 6.5) fc = q.x < .333 ? B : q.x < .667 ? W : R; else fc = q.y < .5 ? W : R; }`;
const FLAGC = `vec2 fu = vFl.xy; float lu = dot(vCl, vec3(.33)); vec3 fc = mix(vec3(lu), vCl, .80) * .17; if (vFl.w > .5) fc = vec3(.12, .118, .11); else { if (vFl.z > 3.5) ${NATION}
  vec4 wn = texture2D(uNoise, fu * vec2(.9, .55) + vFl.z * .17), wf = texture2D(uNoise, fu * vec2(7., 5.)); fc = mix(fc, vec3(dot(fc, vec3(.3, .59, .11))) * vec3(1.06, 1., .88), .10 + .22 * smoothstep(.40, .66, wn.r)); fc *= .84 + .30 * wn.g + .14 * (wf.g - .5); fc *= mix(1., .62, smoothstep(.55, .75, wn.b) * .7) * (fu.x < .025 || fu.x > .985 || fu.y < .02 || fu.y > .98 ? .72 : 1.); } diffuseColor.rgb = fc;`;
const tint = (g, c, s) => { const n = g.attributes.position.count; g.setAttribute('aCol', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c).flat(), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(n).fill(s), 1)); return g.index ? g.toNonIndexed() : g; };
const inst = (l) => { const m = mergeGeometries(l), g = new THREE.InstancedBufferGeometry(); for (const k in m.attributes) g.setAttribute(k, m.attributes[k]); return g; };
const fanGeo = () => inst([tint(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2).translate(0, .02, 0), [.012, .012, .013], 0), tint(new THREE.CylinderGeometry(.24, .24, .2, 8).translate(0, .12, 0), [.10, .10, .10], 1), ...[0, 1, 2, 3].map((i) => tint(new THREE.BoxGeometry(.72, .03, .34).rotateX(.5).translate(.56, .16, 0).rotateY(i * Math.PI / 2), [.085, .085, .085], 1))]);
const capGeo = () => { const l = [], n = 14; for (let i = 0; i < n; i++) l.push(tint(new THREE.SphereGeometry(.62, 2, 7, i / n * Math.PI * 2, Math.PI * 2 / n, .25, 2.2).scale(1, .86, 1).translate(0, .46, 0), i % 2 ? [.21, .21, .205] : [.045, .045, .045], 1)); l.push(tint(new THREE.CylinderGeometry(.22, .22, .06, 10).translate(0, 1.0, 0), [.20, .20, .20], 1)); return inst(l); };
const flagGeo = () => { const p = new THREE.PlaneGeometry(FL_L, FL_H, 26, 8).translate(FL_L / 2, -FL_H / 2, 0), q = new THREE.CylinderGeometry(.045, .06, 1, 6).translate(0, .5, 0); return inst([tint(p, [1, 1, 1], 0), tint(q, [1, 1, 1], 1)]); };
export class Life {
  constructor(world, ents, fx, scene) {
    this.w = world; this.en = ents; this.fx = fx; this.r = mulberry(world.map.def.seed * 31 + 7); this.list = 0; const m = world.map, city = !!m.city; this.smoke = new Smoke(fx);
    this.steam = city ? this.spots(26, (i, x, z) => m.road?.[i] > 0 || m.roadCell?.[i] > 0 ? 1 : 0, 18) : [];
    scene.add(this.fans = many(fanGeo(), 420, SPIN, 'attribute float aS; attribute vec3 aCol; uniform float uTime;\n', 'vCl = aCol;', { key: 'fan', norm: SPINN }), this.caps = many(capGeo(), 260, SPIN, 'attribute float aS; attribute vec3 aCol; uniform float uTime;\n', 'vCl = aCol;', { key: 'fan', norm: SPINN }), this.flags = many(flagGeo(), 90, FLAG, 'attribute float aS; uniform float uTime; uniform vec2 uWind; varying vec4 vFl;\n' + FLAGF, 'vCl = iC.rgb; vFl = vec4(uv, iB.y, aS);', { key: 'flag', fpars: 'varying vec4 vFl;\n', color: FLAGC, norm: 'if (aS < .5) { vec2 fd = normalize(uWind), fq = vec2(position.x, -position.y); vec3 f0 = fp(fq, iB.x, fd); objectNormal = normalize(cross(fp(fq + vec2(0., .02), iB.x, fd) - f0, fp(fq + vec2(.02, 0.), iB.x, fd) - f0)); }' }));
  }
  cell(x, z) { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? 0 : j * N + i; }
  spots(n, ok, gap) { const out = []; for (let t = 0; t < 4000 && out.length < n; t++) { const i = (3 + this.r() * (N - 6) | 0) * N + (3 + this.r() * (N - 6) | 0), x = (i % N + .5) * CELL - HALF, z = ((i / N | 0) + .5) * CELL - HALF; if (ok(i, x, z) && !out.some((s) => Math.hypot(s.x - x, s.z - z) < gap)) out.push({ x, z }); } return out; }
  // everything on buildings: smoke from what is lit, fans and turning vents where there is power, flags
  chimneys() {
    const S = this.smoke, w = this.w, en = this.en, F = this.fans, C = this.caps, L = this.flags; S.begin(this.fx.lamps?.night); let nf = 0, nc = 0, nl = 0; const put = (me, n, a, b, c) => { const [A, B, D] = me.userData.at; if (n >= A.count) return; A.array.set(a, n * 4); B.array.set(b, n * 4); D.array.set(c, n * 4); };
    for (const b of w.blds) {
      if (b.dead || b.build < 1 || !b.shown || !en.inView(b.x, b.z, 18 + (b.d.tall || 0))) continue; const lk = en.st.get(b.id)?.lk; if (!lk || b.d.neutral && lk.sw?.[1] > .3) continue; const m = model(b.type, b.d.neutral ? lk.f : en.facOf(b)), B = sizeOf(b.type), c = Math.cos(lk.r * Math.PI / 2) * B, q = Math.sin(lk.r * Math.PI / 2) * B, up = lk.up || B, on = b.p < 0 || w.powered(w.players[b.p]), well = b.hp > b.mhp * .5; let top = null;
      for (let i = 0; i < (m.marks?.length || 0); i++) { const [t, x, y, z, s] = m.marks[i], X = b.x + x * c + z * q, Y = b.y + y * up, Z = b.z + z * c - x * q, id = b.id * 7 + i * 3; if (!top || y > top[1]) top = [X, y, Z, Y];
        if (t === 'fan') { if (on) put(F, nf++, [X, Y, Z, s * 1.12], [id % 6.28, 5 + id % 3, 0, 0], [1, 1, 1, 0]); } else if (t === 'turbine') { if (on || b.d.neutral) put(C, nc++, [X, Y, Z, s * 1.22], [id % 6.28, 2.2 + id % 3 * .7, 0, 0], [1, 1, 1, 0]); }
        if (t === 'flare' && !b.dead) { /* gas burns at its top for as long as it stands */ let f = lk.torch; if (!f || f.t <= 0) { f = lk.torch = { b, flare: 1, burn: 1, x: X, y: Y, z: Z, s: 2.4, t: 9 }; this.fx.fires.push(f); } f.t = 9; }
        if (SMOKE[t] && well && (on || b.type === 'power' /* overloaded, not out */) && (id * .618 % 1) < LIT[t]) { const wide = t === 'stack' && s > 1.2; S.add(X, Y - (wide ? .8 : 0), Z, wide ? s * 1.2 : Math.min(.8, .22 + s * .5), SMOKE[wide ? 'tower' : t], id); } }
      const col = en.color(b), kind = b.p < 0 || b.d.neutral ? 0 : 4 + en.facOf(b), big = b.type === 'hq' || b.type === 'yard' ? 2.1 : 1.45; for (const [x, y, z] of isHeld(b) && held(b.type, lk.f)?.flags || m.flags || []) put(L, nl++, [b.x + x * c + z * q, b.y + y * up, b.z + z * c - x * q, big], [b.id % 7 + x, kind, 0, 0], b.p < 0 ? [.40, .40, .37, 0] : [col.r, col.g, col.b, 0]);
      if (top && w.map.city && (b.type === 'high' || b.type === 'office') && b.id % 2) put(L, nl++, [top[0] + 1.2, top[3] + 4.6, top[2] + 1.2, 2.1], [b.id % 7, 3, 1, 0], [1, 1, 1, 0]);
    }
    // the flag of a strongpoint climbs its pole while soldiers raise it
    for (const o of w.points || []) if (en.inView(o.x, o.z, 14)) { const q = o.p >= 0 ? w.players[o.p] : null, c = new THREE.Color(q ? COLORS[q.color] : 0), at = o.p >= 0 ? .35 + .65 * o.up : 0; if (q) put(L, nl++, [o.x, o.y + 2.6 + 8.0 * at, o.z, 2.3], [o.id * 1.7, 4 + q.faction + 2 * (q.nat || 0), 0, 0], [c.r, c.g, c.b, 0]); }
    this.steam.forEach((s, i) => { if (en.inView(s.x, s.z, 14)) S.add(s.x, heightAt(w.map.H, s.x, s.z) + .1, s.z, .45, [.78, .24, 3.6, 1.7], i + 5); }); S.end(); this.show(F, Math.min(nf, F.userData.at[0].count)); this.show(C, Math.min(nc, C.userData.at[0].count)); this.show(L, Math.min(nl, L.userData.at[0].count));
  }
  update(dt) { if ((this.list -= dt) <= 0) { this.list = .3; this.chimneys(); } }
  show(me, n) { me.geometry.instanceCount = n; me.visible = n > 0; if (n) for (const a of me.userData.at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
}
