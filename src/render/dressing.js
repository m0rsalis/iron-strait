// Scenery without any effect on the game: telegraph lines, fences, hay, graves, tank traps, old wrecks and road ruts.
// Vehicles and explosions knock it over; new buildings clear it away.
import * as THREE from 'three';
import { Kit, mat } from './kit.js';
import { lib, model } from './models.js';
import { Batch } from './entities.js';
import { fuse } from './real.js';
import { G, patch } from './globals.js';
import { heightAt, N, HN, HALF } from '../sim/map.js';
import { CELL } from '../sim/data.js';

const M = lib.M, rgb = lib.rgb, iron = mat(1, rgb(.17, .095, .06), 1.5, 0, 6), old = mat(9, rgb(1.0, .92, .80), 1.05), straw = mat(6, rgb(.50, .37, .155), 1.6, 0, 6), strawM = mat(6, rgb(.36, .265, .12), 1.6, 0, 6), strawD = mat(6, rgb(.27, .20, .10), 1.6, 0, 6), stone = mat(2, rgb(.50, .50, .46), 1), sign = mat(0, rgb(.62, .46, .06), .7), blue = mat(0, rgb(.05, .10, .20), .7);
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(), ax = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
const ARM = 7.3, WX = [-.85, .85];
// loose strands that break up a smooth outline
const wisps = (k, n, f) => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = r() * 6.2832, [x, y, z, b, up] = f(a, r()); const l = .28 + r() * .34; k.at(x, y, z, up ? -b + Math.PI / 2 : 0, () => k.box(.035, l, .03, 0, -l * .55, 0, i % 4 ? straw : strawM, { b: 0 }), up ? -.5 - r() * .6 : r() * 6.28, up ? (r() - .5) * .9 : (r() - .5)); } };
// name: [builder, radius, how it falls: 1 tips over, 2 is flattened, 0 stays]
const MODELS = {
  pole: [(k) => { k.cyl(.17, .11, 8.6, 0, 4.1, 0, 'y', old, 8, 2); k.box(2.1, .13, .13, 0, ARM - .1, 0, old, { b: .01 }); k.box(1.5, .11, .11, 0, ARM - .85, 0, old, { b: .01 }); for (const x of [...WX, -.4, .4]) k.cyl(.06, .05, .2, x, ARM + .12, 0, 'y', M.white, 6, 2); k.at(0, 5.9, 0, 0, () => k.box(.07, 1.1, .07, 0, 0, 0, old, { b: 0 }), 0, .62); }, .3, 1],
  fence: [(k) => { for (const x of [-2, -.67, .67]) k.box(.15, 1.25, .13, x, -.1, 0, old, { b: .02, sx: x === .67 ? .05 : -.02 }); for (const [y, r] of [[.38, .012], [.86, -.02]]) k.at(0, y, .09, 0, () => k.box(4.1, .13, .05, 0, 0, 0, old, { b: .01 }), 0, r); }, 1.6, 1],
  fenceB: [(k) => { for (const x of [-2, .67]) k.box(.15, 1.2, .13, x, -.1, 0, old, { b: .02, sx: .08 }); k.at(-.7, .8, .09, 0, () => k.box(2.7, .13, .05, 0, 0, 0, old, { b: .01 }), 0, .02); k.at(1.0, .12, .5, .5, () => k.box(2.6, .13, .05, 0, 0, 0, old, { b: .01 }), 1.4, .04); }, 1.6, 1],
  picket: [(k) => { for (let i = 0; i < 15; i++) if (i !== 6 && i !== 11) k.box(.17, .98 + ((i * 7) % 5) * .05, .035, -1.9 + i * .272, .04, 0, i % 4 ? old : M.wood, { b: .005 }); for (const y of [.3, .78]) k.box(4, .09, .05, 0, y, -.05, old, { b: .01 }); }, 1.6, 1],
  bale: [(k) => { k.cyl(.80, .80, 1.35, 0, .74, 0, 'x', straw, 16); for (const s of [-1, 1]) { k.cyl(.62, .62, .03, s * .69, .74, 0, 'x', strawD, 14); k.cyl(.36, .36, .05, s * .70, .74, 0, 'x', straw, 12); } wisps(k, 70, (a, t) => [(t - .5) * 1.3, .74 + Math.sin(a) * .8, Math.cos(a) * .8, a]); }, .9, 2],
  stackH: [(k) => { // built up in sagging layers around a pole
    const R = (y) => 1.62 * Math.pow(Math.max(0, 1 - Math.pow(y / 3.15, 2.1)), .62) + (y < .5 ? .12 : 0); for (let i = 0; i < 11; i++) { const y = i * .285, r0 = R(y) * (1 + ((i * 7) % 5 - 2) * .022), r1 = Math.max(.08, R(y + .285) * (1 + ((i * 5) % 7 - 3) * .012)); k.cyl(r0, r1, .33, ((i * 3) % 5 - 2) * .025, y + .14, ((i * 7) % 5 - 2) * .025, 'y', i % 3 ? straw : strawM, 15); }
    wisps(k, 330, (a, t) => { const y = .05 + t * 2.9, r = R(y) * 1.0; return [Math.cos(a) * r, y, Math.sin(a) * r, a, 1]; }); k.cyl(.05, .04, 1.1, 0, 3.2, 0, 'y', old, 5, 0); }, 1.8, 2],
  cross: [(k) => { k.box(.13, 1.55, .11, 0, -.1, 0, old, { b: .015 }); k.box(.78, .12, .1, 0, 1.02, 0, old, { b: .015 }); k.at(0, .52, 0, 0, () => k.box(.46, .1, .09, 0, 0, 0, old, { b: .01 }), 0, .32); k.box(.8, .16, 1.7, 0, -.05, 1.0, M.concD, { b: .06, t: [.8, .9] }); }, .5, 1],
  grave: [(k) => { k.box(.72, .95, .16, 0, -.05, 0, stone, { b: .05, t: [.9, 1] }); k.box(.95, .2, .4, 0, -.05, 0, stone, { b: .03 }); k.box(.8, .14, 1.7, 0, -.05, 1.05, stone, { b: .04 }); }, .5, 1],
  trap: [(k) => { const b = () => { k.box(.24, 2.5, .035, 0, -1.25, .1, iron, { b: 0 }); k.box(.24, 2.5, .035, 0, -1.25, -.1, iron, { b: 0 }); k.box(.035, 2.5, .2, 0, -1.25, 0, iron, { b: 0 }); }; for (let i = 0; i < 3; i++) k.at(0, .78, 0, i * 2.094, b, .955); }, 0, 0],
  sign: [(k) => { k.cyl(.05, .05, 2.5, 0, 1.2, 0, 'y', M.steel, 6); k.box(1.5, .36, .05, .35, 1.95, .05, sign, { b: .01 }); k.box(1.2, .3, .05, -.2, 1.5, .05, M.white, { b: .01 }); k.box(.8, .07, .055, .35, 2.09, .055, M.black, { b: 0 }); k.box(.6, .06, .055, -.2, 1.62, .055, M.black, { b: 0 }); }, .4, 1],
  logs: [(k) => { for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) k.cyl(.155, .15, 1.9 + ((i * 5 + r) % 3) * .08, 0, .15 + r * .27, (i - (6 - r) / 2) * .32, 'x', (i + r) % 3 ? old : M.wood, 7); for (const s of [-1, 1]) k.box(.1, 1.2, .1, .5 * s, 0, 1.15, old, { b: .01 }); }, 1, 2],
  well: [(k) => { k.cyl(.85, .8, .95, 0, .42, 0, 'y', stone, 12, 2); k.cyl(.62, .62, .04, 0, .91, 0, 'y', M.black, 12, 2); for (const s of [-1, 1]) k.box(.12, 2.1, .12, s * .75, 0, 0, old, { b: .01 }); k.cyl(.09, .09, 1.6, 0, 1.6, 0, 'x', old, 7); for (const s of [-1, 1]) k.at(0, 2.32, s * .42, 0, () => k.box(2, .06, 1.05, 0, 0, 0, old, { b: .01 }), s * .62); }, 1, 0],
  car: [{ n: 'car3', gain: .55 }, 1.9, 0],
  carA: [{ n: 'car0', gain: .8 }, 2.0, 0],
  carB: [{ n: 'car2' }, 1.9, 0],
  carC: [{ n: 'car1', gain: .85 }, 1.9, 0],
  tractor: [{ n: 'tractor' }, 1.8, 0],
};
const cache = {};
const geoOf = (n) => cache[n] ||= (() => { const b = MODELS[n][0]; if (typeof b !== 'function') return fuse([b]); const k = new Kit(); b(k); return k.geo(); })();

export class Dressing {
  constructor(world, ents, fx, scene, theme) {
    this.w = world; this.en = ents; this.fx = fx; this.theme = theme; this.group = new THREE.Group(); scene.add(this.group); this.items = []; this.grid = new Map(); this.hulks = []; this.spans = []; this.anim = new Set(); this.dirty = true; this.bat = {}; this.cx = 1e9; this.cz = 0; this.cr = 0;
    let s = world.map.def.seed * 7919 + 17; this.r = () => (s = (s * 16807) % 2147483647) / 2147483647; this.occ = new Uint8Array(N * N); for (const b of world.map.neutral) { const [w, h] = { house: [2, 2], house2: [3, 2], barn: [3, 2], church: [3, 3], oil: [2, 2] }[b.t]; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) this.occ[(b.cz + z) * N + b.cx + x] = 1; }
    this.poles(); this.yards(); this.fields(); this.roadside(); this.wires(); this.ruts();
  }
  cell(x, z) { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return i < 2 || j < 2 || i > N - 3 || j > N - 3 ? -1 : j * N + i; }
  road(x, z) { const i = Math.round((x + HALF) / 2), j = Math.round((z + HALF) / 2); return this.w.map.road[Math.max(0, Math.min(HN - 1, j)) * HN + Math.max(0, Math.min(HN - 1, i))]; }
  inBase(x, z, k = 1) { return this.w.map.starts.some((p) => Math.hypot(x - p.x, z - p.z) < 44 * k) || this.w.map.nodes.some((p) => Math.hypot(x - p.x, z - p.z) < 11); }
  free(x, z, rd = .12) { const c = this.cell(x, z), m = this.w.map; return c >= 0 && !m.block[c] && !this.occ[c] && this.road(x, z) < rd && heightAt(m.H, x, z) > 1.0; }
  put(n, x, z, ry, s = 1, o = {}) { const [, r, f] = MODELS[n], H = this.w.map.H, it = { n, x, z, y: heightAt(H, x, z), ry, s, r: r * s, f, d: this.r() * .3, t: 0, ...o }; if (n[0] === 'f' || n === 'picket') { const dx = Math.cos(ry) * 2, dz = -Math.sin(ry) * 2; it.tl = Math.atan2(heightAt(H, x + dx, z + dz) - heightAt(H, x - dx, z - dz), 4); } this.items.push(it); const k = ((x + HALF) >> 3) * 1000 + ((z + HALF) >> 3); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(it); return it; }
  // telegraph poles follow the roads at a steady distance, linked by wires
  poles() {
    const all = []; for (const pts of this.w.map.roadLines) {
      let d = 0, last = null, chain = []; const side = this.r() < .5 ? 1 : -1; for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i - 1], b = pts[i + 1]; d += Math.hypot(pts[i].x - a.x, pts[i].z - a.z); if (d < 21) continue; const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, x = pts[i].x + dz * 6.4 * side, z = pts[i].z - dx * 6.4 * side;
        if (!this.free(x, z) || this.inBase(x, z, .95) || all.some((p) => !chain.includes(p) && Math.hypot(p.x - x, p.z - z) < 17)) { if (d > 30) { last = null; chain = []; } continue; } d = 0; const it = this.put('pole', x, z, Math.atan2(dx, dz) + (this.r() - .5) * .1, 1, { lean: (this.r() - .5) * .09 }); all.push(it); chain.push(it); if (last && Math.hypot(last.x - x, last.z - z) < 34) this.spans.push([last, it]); last = it;
      }
    }
  }
  edge(cx, cz, vert, kind) { // one fence section on a cell edge
    const k = (vert ? 'v' : 'h') + cx + '_' + cz; if ((this.edges ||= new Set()).has(k)) return; const x = cx * CELL - HALF + (vert ? 0 : 2), z = cz * CELL - HALF + (vert ? 2 : 0); if (!this.free(x + (vert ? .5 : 0), z + (vert ? 0 : .5)) || !this.free(x - (vert ? .5 : 0), z - (vert ? 0 : .5)) || this.inBase(x, z)) return; this.edges.add(k); this.put(kind === 'picket' ? 'picket' : this.r() < .16 ? 'fenceB' : 'fence', x, z, vert ? Math.PI / 2 : this.r() < .5 ? 0 : Math.PI);
  }
  rect(x0, z0, x1, z1, kind, keep) { for (let x = x0; x < x1; x++) { if (this.r() < keep) this.edge(x, z0, false, kind); if (this.r() < keep) this.edge(x, z1, false, kind); } for (let z = z0; z < z1; z++) { if (this.r() < keep) this.edge(x0, z, true, kind); if (this.r() < keep) this.edge(x1, z, true, kind); } }
  yards() {
    for (const b of this.w.map.neutral) {
      const x = b.cx * CELL - HALF, z = b.cz * CELL - HALF, near = (n, a, d, s) => { for (let t = 0; t < 8; t++) { const px = x + 5 + Math.cos(a + t) * d, pz = z + 4 + Math.sin(a + t) * d; if (this.free(px, pz)) { this.put(n, px, pz, this.r() * 6.28, s); return; } } };
      if (b.t === 'oil') continue; if (b.t === 'church') { // graveyard on the first free side
        for (const [ox, oz] of [[-10, 0], [14, 0], [0, 14], [0, -10]]) { let n = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = x + ox + i * 2.5 + (this.r() - .5) * .5, pz = z + oz + j * 2.9 + (this.r() - .5) * .5; if (this.free(px, pz) && this.r() < .85) { this.put(this.r() < .55 ? 'cross' : 'grave', px, pz, (this.r() - .5) * .3, .85 + this.r() * .3, { lean: (this.r() - .5) * .22 }); n++; } } if (n > 7) break; }
        this.rect(b.cx - 3, b.cz - 3, b.cx + 6, b.cz + 6, 'picket', .7); continue; }
      const w = b.t === 'house' ? 2 : 3; this.rect(b.cx - 2, b.cz - 1, b.cx + w + 1, b.cz + 4, b.t === 'barn' ? 'fence' : 'picket', .72);
      if (b.t === 'barn') { for (let i = 0; i < 4; i++) near('bale', this.r() * 6, 9 + this.r() * 3, 1); near('stackH', 2, 11, .9 + this.r() * .3); if (this.r() < .45) near('tractor', -4, 10, 1.1); } else { near('logs', 1, 8, 1); if (this.r() < .4) near('well', 4, 9, 1); if (this.r() < .35) near(['carA', 'carB', 'carC'][this.r() * 3 | 0], 3, 10, 1.12); }
    }
  }
  fields() { // fenced meadows with rows of bales, away from roads and bases
    const m = this.w.map; let n = 0; for (let t = 0; t < 900 && n < 9; t++) { const w = 7 + this.r() * 6 | 0, h = 6 + this.r() * 5 | 0, cx = 4 + this.r() * (N - w - 8) | 0, cz = 4 + this.r() * (N - h - 8) | 0; let bad = 0; for (let z = cz; z < cz + h; z++) for (let x = cx; x < cx + w; x++) { const i = z * N + x; if (m.block[i] || m.roadCell[i] || this.occ[i] || m.nobuild[i]) bad++; } if (bad > w * h * .07) continue; const X = (cx + w / 2) * CELL - HALF, Z = (cz + h / 2) * CELL - HALF; if (this.inBase(X, Z, 1.5) || (this.fl ||= []).some((f) => Math.hypot(f[0] - X, f[1] - Z) < 52)) continue; this.fl.push([X, Z]); n++; this.rect(cx, cz, cx + w, cz + h, 'fence', .8); if (n % 3 === 0) continue;
      for (let j = 1; j < h; j += 3) for (let i = 1; i < w; i += 2) { const px = (cx + i + this.r() * .8) * CELL - HALF, pz = (cz + j + this.r() * .8) * CELL - HALF; if (this.r() < .6 && this.free(px, pz)) this.put('bale', px, pz, 1.57 * (this.r() < .8 ? 0 : 1) + (this.r() - .5) * .5, .95 + this.r() * .12); } }
  }
  roadside() {
    const L = this.w.map.roadLines, off = (p, a, b, k) => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [p.x + (b.z - a.z) / l * k, p.z - (b.x - a.x) / l * k, Math.atan2(b.x - a.x, b.z - a.z)]; };
    L.forEach((pts, n) => { if (pts.length < 14) return;
      if (n < 8) { const i = pts.length - 5 - (this.r() * 4 | 0), [x, z, a] = off(pts[i], pts[i - 1], pts[i + 1], 5.2); if (this.free(x, z)) this.put('sign', x, z, a + 1.4); }
      if (n % 2 === 0) { const i = pts.length * (.35 + this.r() * .3) | 0; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const j = Math.min(pts.length - 2, i + k), [x, z] = off(pts[j], pts[j - 1], pts[j + 1], s * (5.6 + (k & 1) * 1.8)); if (this.free(x, z) && !this.inBase(x, z)) this.put('trap', x, z, this.r() * 6, .95 + this.r() * .15); } }
      if (n % 3 === 1) { const i = pts.length * (.25 + this.r() * .5) | 0, [x, z, a] = off(pts[i], pts[i - 1], pts[i + 1], (this.r() < .5 ? -1 : 1) * 5.6); if (this.free(x, z) && !this.inBase(x, z)) this.put(['car', 'carB', 'carA', 'car', 'carC'][n % 5], x, z, a + (this.r() - .5) * 1.4, 1.1, n % 5 % 3 ? {} : { d: .5 + this.r() * .3 }); }
    });
    // burnt-out vehicles at the forest edge, where nothing drives
    const m = this.w.map, c = []; for (let z = 3; z < N - 3; z++) for (let x = 3; x < N - 3; x++) { const i = z * N + x; if (m.block[i] === 2 && [1, -1, N, -N].some((d) => !m.block[i + d])) { const X = (x + .5) * CELL - HALF, Z = (z + .5) * CELL - HALF; if (!this.inBase(X, Z, 1.1) && !m.trees.some((t) => Math.hypot(t.x - X, t.z - Z) < 1.7)) c.push([X, Z]); } }
    const K = [['tank', 1], ['truck', 1], ['ifv', 0], ['jeep', 1], ['truck', 0], ['tank', 0], ['ifv', 1]]; for (let n = 0, t = 0; n < 9 && t < 200 && c.length; t++) { const [x, z] = c[this.r() * c.length | 0]; if (this.hulks.some((h) => Math.hypot(h.x - x, h.z - z) < 50)) continue; const [type, f] = K[n % K.length], H = m.H, M = new THREE.Matrix4(), nr = new THREE.Vector3(heightAt(H, x - 2, z) - heightAt(H, x + 2, z), 4, heightAt(H, x, z - 2) - heightAt(H, x, z + 2)).normalize(); q.setFromUnitVectors(Y, nr).multiply(q2.setFromAxisAngle(Y, this.r() * 6.28)); M.compose(v.set(x, heightAt(H, x, z) - .22, z), q, one.set(1, 1, 1)); this.hulks.push({ type, f, x, z, M, tur: this.r() * 6 }); this.near(x, z, 3, (p) => { p.gone = 1; }); n++; }
  }
  wires() {
    const S = 7; this.wp = new Float32Array(this.spans.length * 2 * S * 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.wp, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const m = new THREE.LineBasicMaterial({ color: 0x0b0c0c, transparent: true, opacity: .62, depthWrite: false }); patch(m, { key: 'wire' }); this.wm = new THREE.LineSegments(g, m); this.wm.frustumCulled = false; this.group.add(this.wm);
    this.spans.forEach((_, i) => this.span(i));
  }
  span(i) {
    const S = 7, [a, b] = this.spans[i], o = i * 2 * S * 6, P = this.wp; if (a.t || b.t || a.gone || b.gone) { P.fill(-999, o, o + 2 * S * 6); this.wm.geometry.attributes.position.needsUpdate = true; return; }
    WX.forEach((wx, w) => { const e = (p) => [p.x + Math.cos(p.ry) * wx, p.y + ARM + .2, p.z - Math.sin(p.ry) * wx], A = e(a), B = e(b), sag = Math.hypot(A[0] - B[0], A[2] - B[2]) * .035, at = (k, d) => { const y = A[1] + (B[1] - A[1]) * k - sag * 4 * k * (1 - k); P[d] = A[0] + (B[0] - A[0]) * k; P[d + 1] = y; P[d + 2] = A[2] + (B[2] - A[2]) * k; }; for (let s = 0; s < S; s++) { at(s / S, o + (w * S + s) * 6); at((s + 1) / S, o + (w * S + s) * 6 + 3); } }); this.wm.geometry.attributes.position.needsUpdate = true;
  }
  ruts() { // years of lorries: two worn lines along every road
    for (const pts of this.w.map.roadLines) for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; for (let k = 0; k < 2; k++) for (const s of [-1, 1]) { const o = s * 1.15 + (this.r() - .5) * .1, f = k * .5; this.fx.stamp(pts[i].x + (b.x - pts[i].x) * f + dz / l * o, pts[i].z + (b.z - pts[i].z) * f - dx / l * o, Math.atan2(dx, dz), .75, 2.6, .2, .30 + this.r() * .14); } if (this.fx.stamps.length > 1500) while (this.fx.stamps.length) this.fx.flushStamps(); }
    while (this.fx.stamps.length) this.fx.flushStamps();
  }
  near(x, z, r, f) { for (let i = (x + HALF - r - 2) >> 3; i <= (x + HALF + r + 2) >> 3; i++) for (let j = (z + HALF - r - 2) >> 3; j <= (z + HALF + r + 2) >> 3; j++) for (const p of this.grid.get(i * 1000 + j) || []) if (!p.gone && !p.t && Math.hypot(p.x - x, p.z - z) < r + p.r) f(p); }
  fell(p, a) { if (!p.f) return; p.t = .01; p.dir = a; this.anim.add(p); if (p.n === 'pole') this.spans.forEach((s, i) => { if (s.includes(p)) this.span(i); }); }
  blast(x, z, r) { this.near(x, z, r, (p) => this.fell(p, Math.atan2(p.x - x, p.z - z))); }
  clear(b) { const hw = b.d.w * 2 + 1.6, hh = b.d.h * 2 + 1.6; for (const p of this.items) if (!p.gone && Math.abs(p.x - b.x) < hw + p.r * .4 && Math.abs(p.z - b.z) < hh + p.r * .4) { p.gone = 1; this.dirty = true; if (p.n === 'pole') this.spans.forEach((s, i) => { if (s.includes(p)) this.span(i); }); } }
  update(dt) {
    for (const u of this.w.units) if (u.moving && !u.d.alt && !u.inside && u.d.cls !== 'inf') this.near(u.x, u.z, u.r * .8, (p) => this.fell(p, u.hd));
    for (const p of this.anim) { p.t = Math.min(1, p.t + dt * (p.n === 'pole' ? .75 : 2.2)); this.dirty = true; if (p.t >= 1) this.anim.delete(p); }
    const E = this.en, vw = E.view; for (const h of this.hulks) if (E.inView(h.x, h.z, 10)) { const m = model(h.type, h.f); m.parts.forEach((p, i) => { if (p.load || p.spin === 'rotor') return; E.batch(h.type, h.f, i).add(p.pivot ? E.partM(h, p, p.spin === 'tur' ? h.tur : 0, m4) : h.M, .97, 0, 0, 0, E.neutral); }); }
    if (!this.dirty && Math.abs(vw.x - this.cx) + Math.abs(vw.z - this.cz) < 8 && Math.abs(vw.r - this.cr) < 6) return; this.dirty = false; this.cx = vw.x; this.cz = vw.z; this.cr = vw.r;
    for (const p of this.items) { if (p.gone || !E.inView(p.x, p.z, 16)) continue; q.setFromAxisAngle(Y, p.ry); if (p.tl) q.multiply(q2.setFromAxisAngle(ax.set(0, 0, 1), p.tl)); if (p.lean) q.multiply(q2.setFromAxisAngle(ax.set(.6, 0, .8), p.lean)); one.set(p.s, p.s, p.s); let y = p.y; if (p.t) { const k = p.t * p.t; if (p.f === 1) { q.premultiply(q2.setFromAxisAngle(ax.set(Math.cos(p.dir), 0, -Math.sin(p.dir)), k * 1.5)); y += .08 * k; } else { one.y *= 1 - k * .72; one.x *= 1 + k * .3; one.z *= 1 + k * .3; } }
      m4.compose(v.set(p.x, y, p.z), q, one); (this.bat[p.n] ||= new Batch(geoOf(p.n), E.mats[0].b, false, this.group)).add(m4, p.d, 1, 12, 0, E.neutral); }
    for (const n in this.bat) this.bat[n].flush();
  }
}
