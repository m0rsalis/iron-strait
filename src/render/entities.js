// Draws units, buildings, wrecks, supply piles and projectiles with instancing.
import * as THREE from 'three';
import { model, palette } from './models.js';
import { uberMaterial } from './kit.js';
import { G, patch } from './globals.js';
import { heightAt } from '../sim/map.js';
import { COLORS } from '../sim/data.js';

const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
const lerpA = (a, b, t) => { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return a + d * t; };
const INF_S = 1.32;
export const LOD = { v: 0 }; // 0 full detail, 1 usual zoom, 2 reflections

export class Batch {
  constructor(geo, mat, inf, scene) { this.geo = geo; this.mat = mat; this.inf = inf; this.scene = scene; this.n = 0; this.alloc(48); }
  alloc(cap) {
    this.cap = cap; const g = new THREE.BufferGeometry(); for (const k in this.geo.attributes) g.setAttribute(k, this.geo.attributes[k]); if (this.geo.index) g.setIndex(this.geo.index); if (this.inf && !g.attributes.aBone) g.setAttribute('aBone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    this.aD = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.aT = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); g.setAttribute('aData', this.aD); g.setAttribute('aTeam', this.aT); if (this.inf) { this.aA = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('aAnim', this.aA); }
    const im = new THREE.InstancedMesh(g, this.mat, cap); const L = this.geo.userData.lod; this.lod = L; if (L) { g.setDrawRange(...L[LOD.v]); im.onBeforeShadow = () => g.setDrawRange(...L[2]); im.onAfterShadow = im.onAfterRender = () => {}; im.onBeforeRender = () => g.setDrawRange(...L[LOD.v]); } im.frustumCulled = false; im.castShadow = im.receiveShadow = true; if (this.mat.userData.depth && (this.inf || this.mat.userData.bld)) im.customDepthMaterial = this.mat.userData.depth; if (this.mesh) { this.scene.remove(this.mesh); this.mesh.dispose(); } this.mesh = im; this.scene.add(im);
  }
  add(M, d0, d1, d2, d3, c, a) { if (this.n >= this.cap) { const o = this.mesh.instanceMatrix.array.slice(), d = this.aD.array.slice(), t = this.aT.array.slice(), an = this.aA?.array.slice(); this.alloc(this.cap * 2); this.mesh.instanceMatrix.array.set(o); this.aD.array.set(d); this.aT.array.set(t); if (an) this.aA.array.set(an); } const n = this.n++; M.toArray(this.mesh.instanceMatrix.array, n * 16); const D = this.aD.array, k = n * 4; D[k] = d0; D[k + 1] = d1; D[k + 2] = d2; D[k + 3] = d3; const T = this.aT.array; T[n * 3] = c.r; T[n * 3 + 1] = c.g; T[n * 3 + 2] = c.b; if (a) { const A = this.aA.array; A[k] = a[0]; A[k + 1] = a[1]; A[k + 2] = a[2]; A[k + 3] = a[3]; } }
  flush() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; this.aD.needsUpdate = true; this.aT.needsUpdate = true; if (this.aA) this.aA.needsUpdate = true; } this.n = 0; }
}

export class Entities {
  constructor(world, assets, theme, scene) { this.rotors = [];
    this.w = world; this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.batches = new Map(); this.st = new Map(); this.wrecks = []; this.ruins = []; this.corpses = []; this.assets = assets; this.view = { x: 0, z: 0, r: 200 };
    this.mats = [0, 1].map((f) => { const pal = palette(f, theme); const o = { u: uberMaterial(assets, { pal }), i: uberMaterial(assets, { pal, infantry: 1 }), b: uberMaterial(assets, { pal, building: 1 }) }; o.b.userData.bld = 1; return o; }); this.ghostMat = uberMaterial(assets, { pal: palette(0, theme), ghost: 1 });
    this.colors = world.players.map((p) => new THREE.Color(COLORS[p.color])); this.neutral = new THREE.Color(0x8d8a80); this.makeNodes(assets); this.bigM = [];
  }
  batch(type, fac, i) { const k = type + fac + '_' + i; let b = this.batches.get(k); if (!b) { const m = model(type, fac); b = new Batch(m.parts[i].geo, m.inf ? this.mats[fac].i : m.isB ? this.mats[fac].b : this.mats[fac].u, m.inf, this.group); this.batches.set(k, b); } return b; }
  makeNodes(as) {
    this.piles = this.w.nodes.map((n) => { const items = []; let s = n.id * 97 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 40; i++) { const a = i * 2.39996, d = Math.sqrt(i / 40) * 6.4 + .3; items.push({ x: n.x + Math.cos(a) * d + (r() - .5) * .5, z: n.z + Math.sin(a) * d + (r() - .5) * .5, r: r() * 6.28, k: r() < .56 ? 0 : 1, s: r(), st: r() }); } items.sort((a, b) => Math.hypot(b.x - n.x, b.z - n.z) - Math.hypot(a.x - n.x, a.z - n.z)); return items; });
    const crateParts = as.crate, bar = as.barrel[0]; const prep = (m, key, tint) => { const q = m.clone(); q.color.multiply(new THREE.Color(...tint)); patch(q, { key }); return q; }; const cm = prep(crateParts[0].mat, 'crate', [1, 1, .9]), bm = prep(bar.mat, 'barrel', [.9, 1, .8]);
    const mk = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.group.add(im); return im; }; const tot = this.w.nodes.length * 60; this.crateIM = crateParts.map((c) => mk(c.geo, cm, tot)); this.barIM = mk(bar.geo, bm, tot * 2); this.nodeState = null;
  }
  updateNodes() {
    const key = this.w.nodes.map((n) => this.inView(n.x, n.z, 40) ? Math.ceil(n.amt / n.max * 40) : -1).join(); if (key === this.nodeState) return; this.nodeState = key; let c = 0, b = 0;
    this.w.nodes.forEach((n, i) => { if (!this.inView(n.x, n.z, 40)) return; const cnt = Math.ceil(n.amt / n.max * 40), l = this.piles[i]; for (let k = l.length - cnt; k < l.length; k++) { const p = l[Math.max(0, k)], y = heightAt(this.w.H, p.x, p.z); if (p.k === 0) { const lay = p.st > .6 ? 3 : p.st > .25 ? 2 : 1; for (let q = 0; q < lay; q++) { q4.setFromAxisAngle(Y, p.r + q * .1); m4.compose(v1.set(p.x, y + q * .82, p.z), q4, v2.set(1.75, 1.75, 1.75)); this.crateIM.forEach((im) => im.setMatrixAt(c, m4)); c++; } } else { for (let q = 0; q < 3; q++) { const a = p.r + q * 2.09; q4.setFromAxisAngle(Y, a); m4.compose(v1.set(p.x + Math.cos(a) * .45, y, p.z + Math.sin(a) * .45), q4, v2.set(1.3, 1.3, 1.3)); this.barIM.setMatrixAt(b++, m4); } } } });
    this.crateIM.forEach((im) => { im.count = c; im.instanceMatrix.needsUpdate = true; }); this.barIM.count = b; this.barIM.instanceMatrix.needsUpdate = true;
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
    m4.makeBasis(v3, s.n, v2); s.M.copy(m4).setPosition(x, y + .02, z); if (s.kick > 0) { const ta = lerpA(e.ptur, e.tur, a) - hd; m5.makeRotationAxis(v1.set(Math.cos(ta), 0, -Math.sin(ta)), -s.kick * .055); s.M.multiply(m5); }
    if (e.moving) { m5.makeRotationX(Math.sin(G.uTime.value * 9 + e.id) * .006 * Math.min(1, e.spd / 5)); s.M.multiply(m5); }
  }
  partM(s, p, ang, out) { out.makeTranslation(p.pivot[0], p.pivot[1], p.pivot[2]); if (p.spin === 'tail') m5.makeRotationX(ang); else if (p.spin === 'pump') m5.makeRotationX(ang); else m5.makeRotationY(ang); out.multiply(m5).premultiply(s.M); return out; }
  muzzle(e, out) { const s = this.state(e), m = model(e.type, this.facOf(e)); const b = e.inside && this.w.ents.get(e.inside); if (b) { const a = e.tur || e.hd; return out.set(b.x + Math.sin(a) * b.r * .8, b.y + 2.6, b.z + Math.cos(a) * b.r * .8); } if (!m.muzzle) return out.set(e.x, e.y + 2, e.z); out.set(...m.muzzle); const t = m.parts.find((p) => p.spin === 'tur'); return out.applyMatrix4(t ? s.tM : s.M); }
  color(e) { return e.p < 0 ? this.neutral : this.colors[e.p]; }
  update(dt, a, pid, sel) {
    const w = this.w, T = G.uTime.value, spec = pid < 0; this.updateNodes(); this.rotors.length = 0;
    for (const e of w.units) {
      if (e.inside) continue; const s = this.state(e); s.kick = Math.max(0, s.kick - dt * 5); s.flash = Math.max(0, s.flash - dt * 7); e.shown = (spec || w.visible(pid, e)); this.unitM(e, s, a, dt); const mvd = Math.hypot(s.x - s.px, s.z - s.pz); s.px = s.x; s.pz = s.z; s.tr += mvd; if (!e.shown || !this.inView(e.x, e.z, 20)) { s.off = 1; continue; } s.off = 0;
      const f = this.facOf(e), m = model(e.type, f), c = this.color(e), dmg = Math.max(0, .75 - e.hp / e.mhp) * .95;
      if (m.inf) { const mv = e.moving ? 1 : 0; s.mv += (mv - s.mv) * Math.min(1, dt * 9); s.ph += mvd * 1.75; s.aim += ((e.tgt ? 1 : 0) - s.aim) * Math.min(1, dt * 7); this.batch(e.type, f, 0).add(s.M, 0, 0, 0, s.flash, c, [s.ph, e.drop ? 0 : s.mv, s.aim, 0]); s.tM.copy(s.M); if (e.drop > 0) { this.batch('chute', f, 0).add(s.M, 0, 1, 1, 0, c); } continue; }
      m.parts.forEach((p, i) => { if (p.load && e.load < 60) return; let M = s.M; if (p.spin === 'tur') M = this.partM(s, p, lerpA(e.ptur, e.tur, a) - s.hd, s.tM); else if (p.spin === 'rotor') { M = this.partM(s, p, T * 21 + e.id, m4.clone()); const R = f ? 7 : 6.4; this.rotors.push({ n: f ? 5 : 4, M: M.clone().scale(v2.set(R, 1, R)) }); } else if (p.spin === 'tail') M = this.partM(s, p, T * 33, m4.clone()); this.batch(e.type, f, i).add(M, dmg, s.tr, e.d.alt ? 1 : 0, s.flash, c); });
    }
    for (const e of w.blds) {
      const s = this.state(e); s.flash = Math.max(0, s.flash - dt * 6); s.kick = Math.max(0, s.kick - dt * 5); e.shown = e.d.neutral || spec || w.visible(pid, e); if (e.shown) s.known = true; if (!s.known || !this.inView(e.x, e.z, 34)) continue;
      const f = e.p < 0 ? (e.id & 1) : this.facOf(e), m = model(e.type, f), c = this.color(e), dmg = Math.max(0, .72 - e.hp / e.mhp) * .9; q4.setFromAxisAngle(Y, 0); s.M.compose(v1.set(e.x, e.y, e.z), q4, one); const on = e.p < 0 || w.powered(w.players[e.p]); if (on && e.build >= 1) s.dish += dt;
      m.parts.forEach((p, i) => { let M = s.M; if (p.spin && e.build < 1) return; if (p.spin === 'tur') M = this.partM(s, p, lerpA(e.ptur, e.tur, a), s.tM); else if (p.spin === 'dish') M = this.partM(s, p, s.dish * .9, m4.clone()); else if (p.spin === 'crane') M = this.partM(s, p, Math.sin(s.dish * .3) * 1.1 + .5, m4.clone()); else if (p.spin === 'pump') M = this.partM(s, p, Math.sin(s.dish * 1.8) * .24, m4.clone()); else if (p.pivot) M = this.partM(s, p, 0, m4.clone()); this.batch(e.type, f, i).add(M, dmg, e.build, m.h + 1, s.flash, c); });
    }
    this.updateWrecks(dt); this.updateProjs(dt, a, pid);
    for (const b of this.batches.values()) b.flush(); if (this.st.size > 900) for (const id of this.st.keys()) if (!w.ents.has(id)) this.st.delete(id);
  }
  die(e) {
    const s = this.st.get(e.id); if (!s) return; const f = this.facOf(e), m = model(e.type, f); this.st.delete(e.id); if (e.kind === 'b') { if (e.type !== 'atgun') { if (this.ruins.length > 28) this.ruins.shift(); const yaw = (e.id * 2.4) % 6.28; this.ruins.push({ x: e.x, z: e.z, y: e.y, r: e.r, w: e.d.w, h: e.d.h, f: e.type === 'house' || e.type === 'church' || e.type === 'factory' || e.type === 'power' || e.id % 3 === 0 ? 1 : 0, q: Math.round(yaw / 1.5708) & 3, t: 0 }); } this.wrecks.push({ b: 1, type: e.type, f, c: this.color(e), M: s.M.clone(), t: 0, h: m.h, m, rx: (Math.random() - .5) * .16, rz: (Math.random() - .5) * .16 }); return; } if (s.off || !e.shown) return;
    if (m.inf) { if (this.corpses.length > 90) this.corpses.shift(); this.corpses.push({ type: e.type, f, c: this.color(e), M: s.M.clone(), t: 0, ph: s.ph }); return; }
    const parts = m.parts.map((p) => { const M = p.spin === 'tur' ? s.tM.clone() : p.spin ? this.partM(s, p, 0, new THREE.Matrix4()) : s.M.clone(); return { M }; }); const wr = { type: e.type, f, c: this.color(e), parts, t: 0, m, tr: s.tr, air: !!e.d.alt };
    if (wr.air) { wr.v = new THREE.Vector3((e.x - e.px) * 20, 1, (e.z - e.pz) * 20); wr.y = heightAt(this.w.H, e.x, e.z); wr.sp = (Math.random() < .5 ? -1 : 1) * 4; } const ti = m.parts.findIndex((p) => p.spin === 'tur'); if (ti >= 0 && Math.random() < .55) { wr.pop = ti; wr.pv = new THREE.Vector3((Math.random() - .5) * 5, 8 + Math.random() * 5, (Math.random() - .5) * 5); wr.pr = new THREE.Vector3(Math.random() - .5, .4, Math.random() - .5).normalize(); wr.pw = 3 + Math.random() * 4; } this.wrecks.push(wr); return wr;
  }
  updateWrecks(dt) {
    for (let i = this.ruins.length - 1; i >= 0; i--) { const r = this.ruins[i]; r.t += dt; if (r.t > 240 || (r.t > 1 && this.w.blds.some((b) => Math.abs(b.x - r.x) < (b.d.w + r.w) * 2 - .5 && Math.abs(b.z - r.z) < (b.d.h + r.h) * 2 - .5))) { this.ruins.splice(i, 1); continue; } if (!this.inView(r.x, r.z, 14)) continue; const up = Math.min(1, Math.max(0, r.t - .5) / 1.5), dn = Math.max(0, r.t - 225) * .16, nx = Math.max(1, Math.round(r.w / 2.7)), nz = Math.max(1, Math.round(r.h / 2.7)); for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const q = (r.q + a * 3 + b * 2) & 3, odd = q & 1, tw = r.w / nx * .43, th = r.h / nz * .43; q4.setFromAxisAngle(Y, q * Math.PI / 2); m4.compose(v1.set(r.x + ((a + .5) / nx - .5) * r.w * 3.8, r.y - .15 - (1 - up) * 2.6 - dn, r.z + ((b + .5) / nz - .5) * r.h * 3.8), q4, v2.set(odd ? th : tw, .85 + ((a + b) & 1) * .3, odd ? tw : th)); this.batch('ruin', (r.f + (a & b)) & 1, 0).add(m4, .42, 1, 1, 0, this.neutral); } }
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const r = this.wrecks[i]; r.t += dt; if (r.b) { if (r.t > 2.2) { this.wrecks.splice(i, 1); continue; } const k = r.t / 2.2; m4.makeRotationFromEuler(new THREE.Euler(r.rx * k * 2, 0, r.rz * k * 2)); const M = r.M.clone().multiply(m4); M.elements[13] -= k * k * (r.h + 2); if (this.inView(M.elements[12], M.elements[14], 30)) r.m.parts.forEach((p, j) => { if (!p.spin) this.batch(r.type, r.f, j).add(p.pivot ? this.partM({ M }, p, 0, m5.clone()) : M, .95, 1, r.h, 0, r.c); }); continue; }
      if (r.t > 62) { this.wrecks.splice(i, 1); continue; } const sink = r.t > 56 ? (r.t - 56) * .45 : 0;
      if (r.air && !r.down) { r.v.y -= 9 * dt; const y = r.parts[0].M.elements[13]; if (y <= r.y + .6) { r.down = 1; r.crash = 1; } else { m4.makeTranslation(r.v.x * dt, r.v.y * dt, r.v.z * dt); for (const p of r.parts) { const e = p.M.elements, x = e[12], yy = e[13], z = e[14]; const c = r.parts[0].M.elements; const cx = c[12], cz = c[14]; m5.makeRotationY(r.sp * dt); p.M.elements[12] -= cx; p.M.elements[14] -= cz; p.M.premultiply(m5); p.M.elements[12] += cx; p.M.elements[14] += cz; p.M.premultiply(m4); } } }
      if (r.pv) { const M = r.parts[r.pop].M; const y0 = r.parts[0].M.elements[13] + .5; r.pv.y -= 18 * dt; const e = M.elements; const px = e[12] + r.pv.x * dt, py = e[13] + r.pv.y * dt, pz = e[14] + r.pv.z * dt; m4.makeRotationAxis(r.pr, r.pw * dt); e[12] = e[13] = e[14] = 0; M.premultiply(m4); M.setPosition(px, py, pz); if (py < y0 && r.pv.y < 0) r.pv = null; }
      if (!this.inView(r.parts[0].M.elements[12], r.parts[0].M.elements[14], 10)) continue; r.parts.forEach((p, j) => { if (r.m.parts[j].load) return; let M = p.M; if (sink) { M = m5.copy(p.M).clone(); M.elements[13] -= sink; } this.batch(r.type, r.f, j).add(M, Math.min(1, .55 + r.t * 1.5), r.tr, Math.exp(-r.t / 15), 0, r.c); });
    }
    for (let i = this.corpses.length - 1; i >= 0; i--) { const r = this.corpses[i]; r.t += dt; if (r.t > 46) { this.corpses.splice(i, 1); continue; } let M = r.M; if (r.t > 43) { M = m4.copy(r.M); M.elements[13] -= (r.t - 43) * .25; } this.batch(r.type, r.f, 0).add(M, 0, 0, 0, 0, r.c, [r.ph, 0, 0, Math.min(1, r.t * 1.4 + .01)]); }
  }
  projPos(q, t, out) { const o = q.from; if (!o) return out.set(q.x, q.y, q.z); const k = Math.min(1, t / q.T); out.set(o.x + (q.x - o.x) * k, o.y + (q.y - o.y) * k, o.z + (q.z - o.z) * k); if (q.w.p === 'arc') out.y += Math.sin(k * Math.PI) * Math.hypot(q.x - o.x, q.z - o.z) * .34; else if (q.w.p === 'missile') out.y += Math.sin(k * Math.PI) * Math.min(3, q.T * 1.6); return out; }
  updateProjs(dt, a, pid) { this.trail = []; for (const q of this.w.projs) { q.from ||= q.ev.from; if (!q.from) continue; const t = Math.max(0, q.t - .05 + a * .05); this.projPos(q, t, v1); this.projPos(q, t + .03, v2); q.pos = q.pos || new THREE.Vector3(); q.pos.copy(v1); if (!this.inView(v1.x, v1.z, 30) || !(pid < 0 || this.w.visible(pid, { x: v1.x, z: v1.z, p: q.p, kind: 'u' }))) { q.hid = 1; continue; } q.hid = 0; const mis = q.w.p === 'missile' || q.wid === 'mlrs'; if (mis) { v3.subVectors(v2, v1).normalize(); if (v3.lengthSq() < .5) v3.set(0, 0, 1); q4.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v3); m4.compose(v1, q4, v2.set(1.5, 1.5, 1.5)); this.batch('missile', 0, 0).add(m4, 0, 0, 0, 0, this.neutral); } this.trail.push(q); } for (const b of this.bigM) if (b.show) this.batch(b.type, b.f, 0).add(b.M, 0, 1, 1, 0, b.c); }
}
