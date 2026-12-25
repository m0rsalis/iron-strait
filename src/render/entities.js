// Draws units, buildings, wrecks, supply piles and projectiles with instancing.
import { thin } from './far.js';
import * as THREE from 'three';
import { model, palette } from './models.js';
import { uberMaterial } from './kit.js';
import { G, patch } from './globals.js';
import { rectOf, sx, sy } from './plate.js';
import { SPRING, PIVOT, newSway, sway } from './sway.js';
import { keepAlpha } from './post.js';
import { heightAt, HALF, HN } from '../sim/map.js';
import { COLORS } from '../sim/data.js';

const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
const lerpA = (a, b, t) => { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return a + d * t; };
const INF_S = 1.32, BARREL = { tank: 1, arty: 1, heavy: 1 }; // guns whose barrel slides back when fired
export const PASS = { dark: 0 }; // 1 while the mirror is drawn

const VARIANTS = { house: 4, house2: 4, shop: 5, flats: 5, office: 5, high: 5 }, CITY = new Set(['shop', 'flats', 'office', 'high']), COVER = 1.11; // ground hidden behind a wall, per metre of its height
const NOSW = [0, 0, 0, 0], AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
export class Batch {
  constructor(geo, mat, inf, scene, still) { this.still = still; this.geo = geo; this.mat = mat; this.inf = inf; this.scene = scene; this.n = 0; this.alloc(48); }
  alloc(cap) {
    this.cap = cap; const g = new THREE.BufferGeometry(); for (const k in this.geo.attributes) g.setAttribute(k, this.geo.attributes[k]); if (this.geo.index) g.setIndex(this.geo.index); if (this.inf && !g.attributes.aBone) g.setAttribute('aBone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    this.aD = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.aT = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); g.setAttribute('aData', this.aD); g.setAttribute('aTeam', this.aT); this.aW = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('aSw', this.aW); if (this.inf) { this.aA = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('aAnim', this.aA); }
    const im = new THREE.InstancedMesh(g, this.mat, cap); const L = this.geo.userData.draw; if (L) { g.setDrawRange(...L[0]); im.onBeforeShadow = () => g.setDrawRange(...L[1]); im.onBeforeRender = () => g.setDrawRange(...L[PASS.dark]); } im.frustumCulled = false; if (this.still) im.layers.set(1); im.castShadow = im.receiveShadow = true; if (this.mat.userData.depth) im.customDepthMaterial = this.mat.userData.depth; if (this.mesh) { this.scene.remove(this.mesh); this.mesh.dispose(); } this.mesh = im; this.scene.add(im);
  }
  add(M, d0, d1, d2, d3, c, a, sw = NOSW) { if (this.n >= this.cap) { const o = this.mesh.instanceMatrix.array.slice(), d = this.aD.array.slice(), t = this.aT.array.slice(), sa = this.aW.array.slice(), an = this.aA?.array.slice(); this.alloc(this.cap * 2); this.mesh.instanceMatrix.array.set(o); this.aD.array.set(d); this.aT.array.set(t); this.aW.array.set(sa); if (an) this.aA.array.set(an); } const n = this.n++; this.aW.array.set(sw, n * 4); M.toArray(this.mesh.instanceMatrix.array, n * 16); const D = this.aD.array, k = n * 4; D[k] = d0; D[k + 1] = d1; D[k + 2] = d2; D[k + 3] = d3; const T = this.aT.array; T[n * 3] = c.r; T[n * 3 + 1] = c.g; T[n * 3 + 2] = c.b; if (a) { const A = this.aA.array; A[k] = a[0]; A[k + 1] = a[1]; A[k + 2] = a[2]; A[k + 3] = a[3]; } }
  flush() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; this.aD.needsUpdate = true; this.aT.needsUpdate = true; this.aW.needsUpdate = true; if (this.aA) this.aA.needsUpdate = true; } this.n = 0; }
}

export class Entities {
  constructor(world, assets, theme, scene) { this.rotors = [];
    this.w = world; this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.batches = new Map(); this.st = new Map(); this.wrecks = []; this.ruins = []; this.corpses = []; this.assets = assets; this.view = { x: 0, z: 0, r: 200 };
    this.mats = [0, 1].map((f) => { const pal = palette(f, theme); const o = { u: uberMaterial(assets, { pal }), i: uberMaterial(assets, { pal, infantry: 1 }), b: uberMaterial(assets, { pal, building: 1 }), s: uberMaterial(assets, { pal, building: 1, solid: 1 }) }; o.b.userData.bld = o.s.userData.bld = 1; return o; }); this.ghostMat = uberMaterial(assets, { pal: palette(0, theme), ghost: 1 });
    this.colors = world.players.map((p) => new THREE.Color(COLORS[p.color])); this.neutral = new THREE.Color(0x8d8a80); this.kept = new Map(); this.makeNodes(assets); this.makeContacts(); this.bigM = [];
  }
  // how a building stands and looks: turned by quarters, one of several models, one of several paints. Only the picture, never the game.
  look(b) {
    let s = b.id * 7 + (b.cx * 31 + b.cz * 17); const h = (n) => { s = Math.imul(s ^ s >>> 13, 0x5bd1e995) + 0x9e3779b9 | 0; return ((s ^ s >>> 15) >>> 0) % n; }; h(9); const neu = b.d.neutral && b.type !== 'oil', n = VARIANTS[b.type] || 2, city = CITY.has(b.type) && this.street(b), sq = b.d.w === b.d.h, r = b.face ?? (neu ? sq ? h(4) : h(2) * 2 : 0), f = city ? city.f : neu ? h(n) : 0;
    return { r: b.type === 'church' ? 0 : r, f, up: city ? .90 + h(5) * .04 : 1, sw: neu ? [b.type === 'church' ? 0 : 1 + (city ? 8 + city.p : h(8)) + 24 * h(6), 0, 0, 0] : [.03 + .4 * (((this.made ||= {})[b.type + b.p] = (this.made[b.type + b.p] || 0) + 1) * .618 % 1), 0, b.d.minor || b.d.w < 2 ? 0 : b.d.w * 2, b.d.h * 2] };
  }
  // Model and paint of every city building, chosen one after another: whatever is rarest among the buildings around it, so that neighbours differ.
  street(b) {
    if (!this.streets) { this.streets = new Map(); const done = [], pick = (n, cost, seed) => { let k = 0, best = 1e9; for (let i = 0; i < n; i++) { const c = cost(i) + (Math.imul(seed + i * 7919, 0x5bd1e995) >>> 20) / 4096 * .004; if (c < best) { best = c; k = i; } } return k; }; for (const q of this.w.blds) { if (!CITY.has(q.type)) continue; const near = done.map((o) => ({ o, w: 1 / (8 + Math.hypot(o.x - q.x, o.z - q.z)) ** 1.5 })), sum = (t) => near.reduce((s, e) => s + (t(e.o) ? e.w : 0), 0), f = pick(VARIANTS[q.type], (i) => sum((o) => o.t === q.type && o.f === i), q.id), p = pick(12, (i) => sum((o) => o.p === i) + sum((o) => o.t === q.type && o.f === f && o.p === i) * 3, q.id * 31); done.push({ x: q.x, z: q.z, t: q.type, f, p }); this.streets.set(q.id, { f, p }); } }
    return this.streets.get(b.id) || { f: b.id % VARIANTS[b.type], p: b.id % 12 };
  }
  // tall buildings turn glassy while something worth seeing stands behind them
  hides(b, H) {
    const c = b.d.tall * COVER, hw = Math.max(b.d.w, b.d.h) * 2 + 1, hit = (x, z, m) => { const dx = x - b.x, dz = z - b.z, al = -(dx + dz) * .7071, ac = Math.abs(dx - dz) * .7071; return al > -hw * .4 && al < c + m && ac < hw * 1.15 + m; };
    if (this.cursor && hit(this.cursor.x, this.cursor.z, -2)) return 1; for (const u of this.w.units) if (u.shown && !u.inside && !u.d.alt && hit(u.x, u.z, 1)) return 1; for (const q of this.w.blds) if (q !== b && q.p >= 0 && !q.d.neutral && q.shown && hit(q.x, q.z, 2)) return 1; return 0;
  }
  // still: belongs to the kept landscape (plate.js) and is only handed over when a tile is drawn
  batch(type, fac, i, solid, still) { const k = type + fac + '_' + i + (solid ? 's' : '') + (still ? '#' : ''); let b = this.batches.get(k); if (!b) { const m = model(type, fac); b = new Batch(m.parts[i].geo, m.inf ? this.mats[fac].i : m.isB ? this.mats[fac & 1][solid ? 's' : 'b'] : this.mats[fac].u, m.inf, this.group, still); this.batches.set(k, b); } return b; }
  makeNodes(as) {
    this.piles = this.w.nodes.map((n) => { const items = []; let s = n.id * 97 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 40; i++) { const a = i * 2.39996, d = Math.sqrt(i / 40) * 6.4 + .3; items.push({ x: n.x + Math.cos(a) * d + (r() - .5) * .5, z: n.z + Math.sin(a) * d + (r() - .5) * .5, r: r() * 6.28, k: r() < .56 ? 0 : 1, s: r(), st: r() }); } items.sort((a, b) => Math.hypot(b.x - n.x, b.z - n.z) - Math.hypot(a.x - n.x, a.z - n.z)); return items; });
    const crateParts = as.crate, bar = as.barrel[0]; const prep = (m, key, tint) => { const q = m.clone(); patch(q, { key, color: `#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); vec4 n = texture2D(uNoise, vWPos.xz * .31 + vWPos.y * .2); ${tint} diffuseColor.rgb *= mix(1., .7, uWet); }` }); return q; };
    // army stores: weathered planks and olive drums with rust showing through
    const cm = prep(crateParts[0].mat, 'crate', 'diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, .42) * vec3(1.04, 1., .84) * (.75 + .5 * n.r);'), bm = prep(bar.mat, 'barrel', 'diffuseColor.rgb = mix(vec3(.95, 1., .60) * (l * .75 + .035), diffuseColor.rgb * vec3(.55, .62, .55), smoothstep(.55, .72, n.g) * .8);');
    const mk = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.layers.set(1); this.group.add(im); return im; }; const tot = this.w.nodes.length * 60; this.crateIM = crateParts.map((c) => mk(thin(c.geo, .1), cm, tot)); this.barIM = mk(thin(bar.geo, .2), bm, tot * 2); this.nodeK = this.w.nodes.map(() => 0);
  }
  // piles are part of the kept landscape; every crate that is carried off has its tiles drawn again
  updateNodes() {
    this.nodeN ||= this.w.nodes.map(() => undefined); this.w.nodes.forEach((n, i) => { const k = Math.ceil(n.amt / n.max * 40); if (k === this.nodeN[i]) return; const first = this.nodeN[i] === undefined; this.nodeN[i] = k; if (first) { this.nodeK[i] = k; return; } this.plate.change(rectOf(n.x, n.z, 8, 8, heightAt(this.w.H, n.x, n.z), heightAt(this.w.H, n.x, n.z) + 3), () => { this.nodeK[i] = k; }); });
  }
  nodesIn(test) {
    let c = 0, b = 0; this.w.nodes.forEach((n, i) => { const y0 = heightAt(this.w.H, n.x, n.z); if (!test(sx(n.x, n.z), sy(n.x, y0, n.z), 12)) return; const cnt = this.nodeK[i], l = this.piles[i]; for (let k = l.length - cnt; k < l.length; k++) { const p = l[Math.max(0, k)], y = heightAt(this.w.H, p.x, p.z); if (p.k === 0) { const lay = p.st > .6 ? 3 : p.st > .25 ? 2 : 1; for (let q = 0; q < lay; q++) { q4.setFromAxisAngle(Y, p.r + q * .1); m4.compose(v1.set(p.x, y + q * .82, p.z), q4, v2.set(1.75, 1.75, 1.75)); this.crateIM.forEach((im) => im.setMatrixAt(c, m4)); c++; } } else { for (let q = 0; q < 3; q++) { const a = p.r + q * 2.09; q4.setFromAxisAngle(Y, a); m4.compose(v1.set(p.x + Math.cos(a) * .45, y, p.z + Math.sin(a) * .45), q4, v2.set(1.3, 1.3, 1.3)); this.barIM.setMatrixAt(b++, m4); } } } });
    for (const [im, k] of [...this.crateIM.map((m) => [m, c]), [this.barIM, b]]) { im.count = k; im.visible = k > 0; if (k) { im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, k * 16); im.instanceMatrix.needsUpdate = true; } }
  }
  state(e) { let s = this.st.get(e.id); if (!s) { s = { ph: Math.random() * 6, tr: 0, kick: 0, flash: 0, aim: 0, mv: 0, n: new THREE.Vector3(0, 1, 0), M: new THREE.Matrix4(), tM: new THREE.Matrix4(), px: e.x, pz: e.z, dish: Math.random() * 6 }; this.st.set(e.id, s); } return s; }
  facOf(e) { return e.p < 0 ? 0 : this.w.players[e.p].faction; }
  inView(x, z, m = 0) { return Math.abs(x - this.view.x) + Math.abs(z - this.view.z) < this.view.r + m; }
  // world matrix of a unit, tilted to the ground
  unitM(e, s, a, dt) {
    const x = e.px + (e.x - e.px) * a, z = e.pz + (e.z - e.pz) * a, y = e.py + (e.y - e.py) * a, hd = lerpA(e.phd, e.hd, a); s.x = x; s.y = y; s.z = z; s.hd = hd; const inf = e.d.cls === 'inf', air = !!e.d.alt;
    if (inf) { q4.setFromAxisAngle(Y, hd); s.M.compose(v1.set(x, y, z), q4, v2.set(INF_S, INF_S, INF_S)); return; }
    if (air) { const sp = Math.hypot(e.x - e.px, e.z - e.pz) * 20 / e.d.speed; let tn = lerpA(0, e.hd - (s.lhd ?? e.hd), 1) / Math.max(dt, .001); s.lhd = e.hd; s.pit = (s.pit || 0) + (sp * .24 - (s.pit || 0)) * Math.min(1, dt * 3); s.rol = (s.rol || 0) + (Math.max(-.4, Math.min(.4, -tn * .22)) - (s.rol || 0)) * Math.min(1, dt * 3); q4.setFromEuler(new THREE.Euler(s.pit, hd, s.rol, 'YXZ')); s.M.compose(v1.set(x, y + Math.sin(G.uTime.value * 1.4 + e.id) * .25, z), q4, one); return; }
    const H = this.w.H, r = 1.8; v1.set(heightAt(H, x - r, z) - heightAt(H, x + r, z), 2 * r, heightAt(H, x, z - r) - heightAt(H, x, z + r)).normalize(); s.n.lerp(v1, Math.min(1, dt * 8)).normalize(); const fx = Math.sin(hd), fz = Math.cos(hd); v2.set(fx, 0, fz); v3.crossVectors(s.n, v2).normalize(); v2.crossVectors(v3, s.n).normalize();
    m4.makeBasis(v3, s.n, v2); s.M.copy(m4).setPosition(x, y + .02, z); const w = s.sw ||= newSway(), k = SPRING[e.type] || SPRING.ifv, far = s.wx == null || Math.abs(x - s.wx) + Math.abs(z - s.wz) > 6; if (far) { w.gp = -v2.y; w.gr = v3.y; }
    if (dt > 0) { sway(w, k, { spd: e.spd, yaw: far ? 0 : lerpA(0, hd - s.whd, 1) / dt, gp: -v2.y, gr: v3.y, x, z }, dt); s.wx = x; s.wz = z; s.whd = hd; }
    // the shader lifts and tilts everything above the running gear; turrets ride along on this matrix
    const o = s.so ||= [0, 0, 0, 0]; o[0] = w.p; o[1] = w.r; o[2] = w.h; m4.makeRotationAxis(AZ, w.r); m5.makeRotationAxis(AX, w.p); m4.multiply(m5).multiply(m5.makeTranslation(0, -PIVOT, 0)); m4.elements[13] += PIVOT + w.h; (s.hM ||= new THREE.Matrix4()).multiplyMatrices(s.M, m4);
  }
  // how a soldier holds himself: runs or walks, kneels or lies down to fire, crawls when pinned, rests on one knee after a while
  pose(e, s, mvd, dt) {
    const v = dt > 0 ? mvd / dt : 0, crew = e.type === 'mortar', pin = e.sup > this.w.time, h = (e.id * 7919 >>> 3) % 10, ease = (a, b, k) => a + (b - a) * Math.min(1, dt * k), mv = e.moving && !e.drop; s.still = mv ? 0 : (s.still || 0) + dt;
    const low = !crew && !e.drop && (pin || (!mv && e.tgt && s.still > .35 && (e.type === 'mgun' || e.type === 'spec' || (e.type === 'rifle' && h < 2)))), knee = !crew && !low && !mv && !e.drop && (e.tgt ? s.still > .25 && (e.type === 'at' ? h < 7 : e.type === 'rifle' && h < 7) : s.still > 4 && h < 4);
    const P = s.ps ||= [0, 0, 0]; P[0] = ease(P[0], knee ? 1 : 0, 6); P[1] = ease(P[1], low ? 1 : 0, 5); P[2] = crew ? -1 : ease(P[2], v > 3 ? 1 : 0, 5); s.mv = ease(s.mv, mv ? 1 : 0, 9); s.aim = ease(s.aim, e.tgt ? 1 : 0, 7); s.ph += mvd * (P[1] > .5 ? 3.0 : 2.35 - .62 * P[2]);
    if (s.force) { const [t, i] = s.force; P[0] = t === 'kneel' ? 1 : 0; P[1] = t === 'prone' || t === 'crawl' ? 1 : 0; P[2] = t === 'run' ? 1 : 0; s.mv = t === 'run' || t === 'walk' || t === 'crawl' ? 1 : 0; s.aim = t === 'aim' || t === 'kneel' || t === 'prone' ? 1 : 0; s.ph = i * .9; if (t === 'dead') return [i, 0, 0, .12 + i * .14]; } return [s.ph, s.mv, s.aim, 0];
  }
  partM(s, p, ang, out) { out.makeTranslation(p.pivot[0], p.pivot[1], p.pivot[2]); if (p.spin === 'tail') m5.makeRotationX(ang); else if (p.spin === 'pump') m5.makeRotationX(ang); else m5.makeRotationY(ang); out.multiply(m5).premultiply(s.hM || s.M); return out; }
  muzzle(e, out) { const s = this.state(e), m = model(e.type, this.facOf(e)); const b = e.inside && this.w.ents.get(e.inside); if (b) { const a = e.tur || e.hd; return out.set(b.x + Math.sin(a) * b.r * .8, b.y + 2.6, b.z + Math.cos(a) * b.r * .8); } if (!m.muzzle) return out.set(e.x, e.y + 2, e.z); out.set(...m.muzzle); if (s.ps) { out.y -= s.ps[0] * .44 + s.ps[1] * (out.y - .42); out.z += s.ps[1] * .75; } const t = m.parts.find((p) => p.spin === 'tur'); return out.applyMatrix4(t ? s.tM : s.M); }
  color(e) { return e.p < 0 ? this.neutral : this.colors[e.p]; }
  update(dt, a, pid, sel) {
    const w = this.w, T = G.uTime.value, spec = pid < 0; this.updateNodes(); this.rotors.length = 0; 
    for (const e of w.units) {
      if (e.inside) continue; const s = this.state(e); s.kick = Math.max(0, s.kick - dt * 5); s.flash = Math.max(0, s.flash - dt * 7); e.shown = (spec || w.visible(pid, e)); this.unitM(e, s, a, dt); const mvd = Math.hypot(s.x - s.px, s.z - s.pz), H = s.hM || s.M; s.px = s.x; s.py = s.y; s.pz = s.z; s.tr += mvd; if (!e.shown || !this.inView(e.x, e.z, 20)) { s.off = 1; continue; } s.off = 0;
      const f = this.facOf(e), m = model(e.type, f), c = this.color(e), dmg = Math.max(0, .75 - e.hp / e.mhp) * .95;
      if (m.inf) { const an = this.pose(e, s, mvd, dt), P = s.ps; this.batch(e.type, f, 0).add(s.M, P[0], P[1], P[2], s.flash, c, an); if (m.parts[1] && !e.moving && s.mv < .25 && !e.drop) this.batch(e.type, f, 1).add(s.M, 0, 0, 0, s.flash, c, [0, 0, 0, 0]); s.tM.copy(s.M); if (e.drop > 0) { this.batch('chute', f, 0).add(s.M, 0, 1, 1, 0, c, null); } continue; }
      m.parts.forEach((p, i) => { if (p.load && e.load < 60) return; let M = s.M; if (p.spin === 'tur') M = this.partM(s, p, lerpA(e.ptur, e.tur, a) - s.hd, s.tM); else if (p.spin === 'rotor') { M = this.partM(s, p, T * 21 + e.id, m4.clone()); const [n, R] = m.rot || (f ? [5, 7] : [4, 6.4]); this.rotors.push({ n, M: M.clone().scale(v2.set(R, 1, R)) }); } else if (p.spin === 'tail') M = this.partM(s, p, T * 33, m4.clone()); let sw = s.so; if (p.spin === 'tur') { sw = s.sr ||= [0, 0, 0, 0]; sw[2] = s.sw?.rec || 0; sw[3] = BARREL[e.type] ? Math.max(1.6, m.muzzle?.[2] || 0) : 0; } this.batch(e.type, f, i).add(M, dmg, s.tr, e.d.alt ? 1 : 0, s.flash, c, null, sw); });
    }
    for (const e of w.blds) {
      const s = this.state(e); s.flash = Math.max(0, s.flash - dt * 6); s.kick = Math.max(0, s.kick - dt * 5); e.shown = e.d.neutral || spec || w.visible(pid, e); if (e.shown) s.known = true; if (!s.known) continue; const seen = this.inView(e.x, e.z, 34 + (e.d.tall || 0)), lk = s.lk ||= this.look(e); if (!seen && s.kept !== undefined) { if (!lk.sw[1]) this.keep(e, s, lk); continue; }
      const f = e.d.neutral ? lk.f : this.facOf(e), m = model(e.type, f), c = this.color(e), dmg = this.dmg(e), town = CITY.has(e.type); q4.setFromAxisAngle(Y, lk.r * Math.PI / 2);
      if (town) { if ((s.ht = (s.ht || 0) - dt) <= 0) { s.ht = .15; if (this.hides(e)) { s.hide = 1; s.hideT = 1.6; } else if ((s.hideT -= .15) < 0 || s.hideT !== s.hideT) s.hide = 0; } if (s.live !== false) { lk.sw[1] += ((s.hide || 0) - lk.sw[1]) * Math.min(1, dt * 7); if (lk.sw[1] < .01) lk.sw[1] = 0; } }
      s.M.compose(v1.set(e.x, e.y + (e.type === 'oil' && w.map.city ? .16 : 0), e.z), q4, lk.up && lk.up !== 1 ? v2.set(1, lk.up, 1) : one); const on = e.p < 0 || w.powered(w.players[e.p]); if (on && e.build >= 1) s.dish += dt; this.keep(e, s, lk); if (!seen) continue;
      m.parts.forEach((p, i) => { let M = s.M; if (!p.spin && s.live === false) return; if (p.spin && e.build < 1) return; if (p.charge >= 0 && e.hp / e.mhp * e.d.charges < p.charge + .02) return; if (p.spin === 'tur') M = this.partM(s, p, lerpA(e.ptur, e.tur, a), s.tM); else if (p.spin === 'dish') M = this.partM(s, p, s.dish * .9, m4.clone()); else if (p.spin === 'move') { M = m4.clone(); p.pose(s.dish + e.id * 3.7, M, Math.atan2(G.uWind.value.x, G.uWind.value.y) - lk.r * Math.PI / 2 + Math.PI); M.premultiply(s.M); } else if (p.spin === 'crane') M = this.partM(s, p, Math.sin(s.dish * .3) * 1.1 + .5, m4.clone()); else if (p.spin === 'pump') M = this.partM(s, p, Math.sin(s.dish * 1.8) * .24, m4.clone()); else if (p.pivot) M = this.partM(s, p, 0, m4.clone()); this.batch(e.type, f, i, town && dmg <= 0 && lk.sw[1] <= 0 && e.build >= 1).add(M, dmg, e.build, m.h + 1, s.flash, c, null, lk.sw); });
    }
    // sold or taken over by something else: whatever is no longer in the world leaves the picture too
    for (const [id, o] of this.kept) if (!o.off && !w.ents.has(id)) { o.off = 1; this.plate.change([o.X - o.r, o.Y - o.r, o.X + o.r, o.Y + o.r + o.t], () => this.kept.delete(id)); }
    this.updateWrecks(dt); this.updateProjs(dt, a, pid);
    this.contacts(dt); for (const b of this.batches.values()) if (!b.still) b.flush(); if (this.st.size > 900) for (const id of this.st.keys()) if (!w.ents.has(id)) this.st.delete(id);
  }
  // damage in steps, so that a burning house is not drawn anew with every shot
  dmg(e) { return Math.round(Math.max(0, .72 - e.hp / e.mhp) * .9 * 14) / 14; }
  // the piece of screen a building and its shadow take up
  rect(e, pad = 1.5) { const h = e.d.tall ?? Math.min(14, 6 + Math.max(e.d.w, e.d.h) * 1.6); return rectOf(e.x, e.z, e.d.w * 2, e.d.h * 2, e.y, e.y + h, pad); }
  redraw(e, pad) { this.plate.change(this.rect(e, pad)); }
  // A finished building that nobody has to look through stands in the kept landscape; under construction or cut open it is drawn live.
  // What it looks like is put into one word: only when that changes, its tiles are drawn again.
  keep(e, s, lk) {
    const still = e.build >= 1 && !s.hide && !lk.sw[1], dmg = this.dmg(e), n = e.d.charges ? Math.floor((e.hp / e.mhp * e.d.charges - .02)) : 0, k = still ? e.p + '|' + dmg + '|' + n : ''; if (k === s.kept) return; const first = s.kept === undefined; s.kept = k; if (first && !k) return;
    const f = e.d.neutral ? lk.f : this.facOf(e), m = model(e.type, f), solid = CITY.has(e.type) && dmg <= 0, M = s.M.clone(), parts = []; if (k) m.parts.forEach((p, i) => { if (p.spin || p.charge >= 0 && e.hp / e.mhp * e.d.charges < p.charge + .02) return; parts.push([i, p.pivot ? this.partM(s, p, 0, new THREE.Matrix4()) : M]); });
    const rec = k && { id: e.id, type: e.type, f, solid, parts, dmg, h: m.h + 1, c: this.color(e), sw: lk.sw.slice(), X: sx(e.x, e.z), Y: sy(e.x, e.y, e.z), r: Math.max(e.d.w, e.d.h) * 2.6 + 3, t: (e.d.tall || 14) * .75, l: (e.d.tall || 9) * 2 };
    this.plate.change(this.rect(e), () => { if (rec) this.kept.set(e.id, rec); else this.kept.delete(e.id); }, () => { if (s.kept === k) s.live = !k; });
  }
  // hands over whatever still stands in a region. far: also what only throws its shadow into it
  still(test, far) {
    for (const o of this.kept.values()) if (test(o.X, o.Y + o.t * .5, o.r + o.t * .5 + (far ? o.l : 0))) for (const [i, M] of o.parts) this.batch(o.type, o.f, i, o.solid, 1).add(M, o.dmg, 1, o.h, 0, o.c, null, o.sw); this.nodesIn(test);
  }
  flushStill() { for (const b of this.batches.values()) if (b.still) b.flush(); }
  // soft dark patches where wheels, tracks and boots meet the ground: without them everything would seem to float over the kept landscape
  contacts() {
    let n = 0; const A = this.cA.array, B = this.cB.array; for (const u of this.w.units) { if (u.inside || !u.shown || u.d.alt) continue; const s = this.st.get(u.id); if (!s || s.off) continue; const inf = u.d.cls === 'inf', i = n * 4; if (n >= this.cN) break; A[i] = s.x; A[i + 1] = s.z; A[i + 2] = s.hd; A[i + 3] = inf ? .42 : .66; const k = u.r || 1.6; B[n * 2] = inf ? .75 : k * .95; B[n * 2 + 1] = inf ? .75 : k * 1.75; n++; }
    for (const r of this.wrecks) if (!r.b && r.down !== 0 && n < this.cN && r.t < 57) { const e = r.parts[0].M.elements; A.set([e[12], e[14], Math.atan2(e[8], e[10]), .66], n * 4); B.set([1.9, 3.4], n * 2); n++; } this.cM.geometry.instanceCount = n; this.cM.visible = n > 0; this.cA.needsUpdate = this.cB.needsUpdate = true;
  }
  makeContacts() {
    const n = this.cN = 420, g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2, 6, 6); g.setAttribute('position', p.attributes.position); g.setIndex(p.index); this.cA = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.cB = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aA', this.cA); g.setAttribute('aB', this.cB); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = keepAlpha(new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: G, vertexShader: `attribute vec4 aA; attribute vec2 aB; uniform sampler2D uHeight; varying vec2 vU; varying float vA; void main(){ vec2 q = position.xy * (aB + .55); float c = cos(aA.z), s = sin(aA.z); vec2 w = aA.xy + vec2(q.x * c + q.y * s, q.y * c - q.x * s); vU = q / aB; vA = aA.w; float h = max(texture2D(uHeight, ((w + ${HALF.toFixed(1)}) / ${(HALF * 2).toFixed(1)} * ${(HN - 1).toFixed(1)} + .5) / ${HN.toFixed(1)}).r, .2); gl_Position = projectionMatrix * viewMatrix * vec4(w.x, h + .22, w.y, 1.); }`, fragmentShader: `varying vec2 vU; varying float vA; void main(){ vec2 q = max(abs(vU) - .55, 0.) / .75; float a = smoothstep(1., 0., length(q)); gl_FragColor = vec4(0., 0., 0., a * a * vA); }` }));
    this.cM = new THREE.Mesh(g, m); this.cM.frustumCulled = false; this.cM.renderOrder = .2; this.scene.add(this.cM);
  }
  die(e) {
    const s = this.st.get(e.id); if (!s) return; const f = e.kind === 'b' && e.d.neutral ? (s.lk ||= this.look(e)).f : this.facOf(e), m = model(e.type, f); this.st.delete(e.id); if (e.kind === 'b') { if (e.type !== 'atgun' && !e.d.minor) { if (this.ruins.length > 28) this.ruins.shift(); const yaw = (e.id * 2.4) % 6.28; this.ruins.push({ x: e.x, z: e.z, y: e.y, r: e.r, w: e.d.w, h: e.d.h, f: e.type === 'house' || e.type === 'church' || e.type === 'factory' || e.type === 'power' || e.id % 3 === 0 ? 1 : 0, q: Math.round(yaw / 1.5708) & 3, t: 0 }); } const wr = { b: 1, type: e.type, f, c: this.color(e), M: s.M.clone(), t: 0, h: m.h, m, sw: (s.lk ||= this.look(e)).sw.slice(), T: .9 + Math.sqrt(m.h) * .34, rx: (Math.random() - .5) * .10, rz: (Math.random() - .5) * .10, wait: s.live === false }; this.wrecks.push(wr); this.plate.change(this.rect(e, 12), () => { this.kept.delete(e.id); }, () => { wr.wait = false; }); return; } if (s.off || !e.shown) return;
    if (m.inf) { if (this.corpses.length > 90) this.corpses.shift(); this.corpses.push({ type: e.type, f, c: this.color(e), M: s.M.clone(), t: 0, ph: s.ph }); return; }
    const parts = m.parts.map((p) => { const M = p.spin === 'tur' ? s.tM.clone() : p.spin ? this.partM(s, p, 0, new THREE.Matrix4()) : s.M.clone(); return { M }; }); const wr = { type: e.type, f, c: this.color(e), parts, t: 0, m, tr: s.tr, air: !!e.d.alt };
    if (wr.air) { wr.v = new THREE.Vector3((e.x - e.px) * 20, 1, (e.z - e.pz) * 20); wr.y = heightAt(this.w.H, e.x, e.z); wr.sp = (Math.random() < .5 ? -1 : 1) * 4; } const ti = m.parts.findIndex((p) => p.spin === 'tur'); if (ti >= 0 && Math.random() < .55) { wr.pop = ti; wr.pv = new THREE.Vector3((Math.random() - .5) * 5, 8 + Math.random() * 5, (Math.random() - .5) * 5); wr.pr = new THREE.Vector3(Math.random() - .5, .4, Math.random() - .5).normalize(); wr.pw = 3 + Math.random() * 4; } this.wrecks.push(wr); return wr;
  }
  updateWrecks(dt) {
    for (let i = this.ruins.length - 1; i >= 0; i--) { const r = this.ruins[i]; r.t += dt; if (r.t > 240 || (r.t > 1 && this.w.blds.some((b) => Math.abs(b.x - r.x) < (b.d.w + r.w) * 2 - .5 && Math.abs(b.z - r.z) < (b.d.h + r.h) * 2 - .5))) { this.ruins.splice(i, 1); continue; } if (!this.inView(r.x, r.z, 14)) continue; const up = Math.min(1, Math.max(0, r.t - .5) / 1.5), dn = Math.max(0, r.t - 225) * .16, nx = Math.max(1, Math.round(r.w / 2.7)), nz = Math.max(1, Math.round(r.h / 2.7)); for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const q = (r.q + a * 3 + b * 2) & 3, odd = q & 1, tw = r.w / nx * .43, th = r.h / nz * .43; q4.setFromAxisAngle(Y, q * Math.PI / 2); m4.compose(v1.set(r.x + ((a + .5) / nx - .5) * r.w * 3.8, r.y - .15 - (1 - up) * 2.6 - dn, r.z + ((b + .5) / nz - .5) * r.h * 3.8), q4, v2.set(odd ? th : tw, .85 + ((a + b) & 1) * .3, odd ? tw : th)); this.batch('ruin', (r.f + (a & b)) & 1, 0).add(m4, .42, 1, 1, 0, this.neutral); } }
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const r = this.wrecks[i]; if (r.wait) continue; r.t += dt; if (r.b) { const up = Math.max(0, r.t - r.T - .4); if (up > 3) { this.wrecks.splice(i, 1); continue; } /* walls and floors come down on each other, the heap then sinks into the rubble */ const k = Math.min(1, r.t / r.T); r.sw[1] = 1 + Math.max(.001, k); m4.makeRotationFromEuler(new THREE.Euler(r.rx * k * (1 - k) * 2, 0, r.rz * k * (1 - k) * 2)); const M = r.M.clone().multiply(m4); M.elements[13] -= up * .8; if (this.inView(M.elements[12], M.elements[14], 30)) r.m.parts.forEach((p, j) => { if (!p.spin) this.batch(r.type, r.f, j).add(p.pivot ? this.partM({ M }, p, 0, m5.clone()) : M, CITY.has(r.type) ? .55 : .95, 1, r.h, 0, r.c, null, r.sw); }); continue; }
      if (r.t > 62) { this.wrecks.splice(i, 1); continue; } const sink = r.t > 56 ? (r.t - 56) * .45 : 0;
      if (r.air && !r.down) { r.v.y -= 9 * dt; const y = r.parts[0].M.elements[13]; if (y <= r.y + .6) { r.down = 1; r.crash = 1; } else { m4.makeTranslation(r.v.x * dt, r.v.y * dt, r.v.z * dt); for (const p of r.parts) { const e = p.M.elements, x = e[12], yy = e[13], z = e[14]; const c = r.parts[0].M.elements; const cx = c[12], cz = c[14]; m5.makeRotationY(r.sp * dt); p.M.elements[12] -= cx; p.M.elements[14] -= cz; p.M.premultiply(m5); p.M.elements[12] += cx; p.M.elements[14] += cz; p.M.premultiply(m4); } } }
      if (r.pv) { const M = r.parts[r.pop].M; const y0 = r.parts[0].M.elements[13] + .5; r.pv.y -= 18 * dt; const e = M.elements; const px = e[12] + r.pv.x * dt, py = e[13] + r.pv.y * dt, pz = e[14] + r.pv.z * dt; m4.makeRotationAxis(r.pr, r.pw * dt); e[12] = e[13] = e[14] = 0; M.premultiply(m4); M.setPosition(px, py, pz); if (py < y0 && r.pv.y < 0) r.pv = null; }
      if (!this.inView(r.parts[0].M.elements[12], r.parts[0].M.elements[14], 10)) continue; r.parts.forEach((p, j) => { if (r.m.parts[j].load) return; let M = p.M; if (sink) { M = m5.copy(p.M).clone(); M.elements[13] -= sink; } this.batch(r.type, r.f, j).add(M, Math.min(1, .55 + r.t * 1.5), r.tr, Math.exp(-r.t / 15), 0, r.c); });
    }
    for (let i = this.corpses.length - 1; i >= 0; i--) { const r = this.corpses[i]; r.t += dt; if (r.t > 46) { this.corpses.splice(i, 1); continue; } let M = r.M; if (r.t > 43) { M = m4.copy(r.M); M.elements[13] -= (r.t - 43) * .25; } this.batch(r.type, r.f, 0).add(M, 0, 0, 0, 0, r.c, [r.ph, 0, 0, Math.min(1, r.t * 1.0 + .01)]); }
  }
  projPos(q, t, out) { const o = q.from; if (!o) return out.set(q.x, q.y, q.z); const k = Math.min(1, t / q.T); out.set(o.x + (q.x - o.x) * k, o.y + (q.y - o.y) * k, o.z + (q.z - o.z) * k); if (q.w.p === 'arc') out.y += Math.sin(k * Math.PI) * Math.hypot(q.x - o.x, q.z - o.z) * .34; else if (q.w.p === 'missile') out.y += Math.sin(k * Math.PI) * Math.min(3, q.T * 1.6); return out; }
  updateProjs(dt, a, pid) { this.trail = []; for (const q of this.w.projs) { q.from ||= q.ev.from; if (!q.from) continue; const t = Math.max(0, q.t - .05 + a * .05); this.projPos(q, t, v1); this.projPos(q, t + .03, v2); q.pos = q.pos || new THREE.Vector3(); q.pos.copy(v1); if (!this.inView(v1.x, v1.z, 30) || !(pid < 0 || this.w.visible(pid, { x: v1.x, z: v1.z, p: q.p, kind: 'u' }))) { q.hid = 1; continue; } q.hid = 0; const mis = q.w.p === 'missile' || q.wid === 'mlrs' || q.wid === 'flame'; if (mis) { v3.subVectors(v2, v1).normalize(); if (v3.lengthSq() < .5) v3.set(0, 0, 1); q4.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v3); m4.compose(v1, q4, v2.set(1.5, 1.5, 1.5)); this.batch('missile', 0, 0).add(m4, 0, 0, 0, 0, this.neutral); } this.trail.push(q); } for (const b of this.bigM) if (b.show) this.batch(b.type, b.f, 0).add(b.M, 0, 1, 1, 0, b.c, null); }
}
