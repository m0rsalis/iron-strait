// The ground as it is dug and shelled. The landscape is a mesh with a point every two metres; wherever somebody digs or something explodes, single
// squares of it are taken out and put back finely divided, and those can sink, heap up and turn to bare soil. The same material draws both, so
// grass and mud run on without a seam. Heights are kept in millimetres on one grid for the whole map, so that craters add up.
import * as THREE from 'three';
import { N, HN, HALF, heightAt } from '../sim/map.js';
import { FACE, DITCH } from '../sim/world.js';
import { CRATER } from '../sim/data.js';
import { rectOf } from './plate.js';
const S = 6, D = 2 / S, W = (HN - 1) * S + 1, V = (S + 1) * (S + 1), Q = S * S * 6, MOST = 9000, sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const wob = (x, z) => .5 * Math.sin(x * 2.3 + z * 1.1 + .6) + .3 * Math.sin(z * 3.7 - x * 1.9) + .2 * Math.sin(x * 6.1 + z * 5.3);
export const FLOOR = -1.3, PIT = -.85; // how deep men and tanks stand
export class Dig {
  constructor(t) { this.t = t; this.w = t.w; this.off = new Int16Array(W * W); this.fin = new Int16Array(W * W); this.veh = new Int16Array(W * W); this.soil = new Uint8Array(W * W); this.works = new Map(); this.todo = new Map(); this.n = 0; this.seg = t.seg; this.C = (HN - 1) / t.seg; }
  // how much lower or higher than the map the ground is; loose: without the trenches, which a vehicle bridges
  at(x, z, loose) { const u = (x + HALF) / D, v = (z + HALF) / D, i = u | 0, j = v | 0; if (i < 0 || j < 0 || i >= W - 1 || j >= W - 1) return 0; const A = loose ? this.veh : this.fin, k = j * W + i, a = u - i, b = v - j; if (!(A[k] | A[k + 1] | A[k + W] | A[k + W + 1])) return 0; return ((A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + W] * (1 - a) + A[k + W + 1] * a) * b) / 1000; }
  // ---- what changes the ground
  blast(o) {
    const h = CRATER[o.w]; if (!h || o.direct && h[0] < 1.5 || heightAt(this.w.H, o.x, o.z) < .45 || this.n > MOST) return; const rn = Math.abs(Math.sin(o.x * 12.9 + o.z * 78.2)), r = h[0] * (.85 + .3 * rn), dep = h[1] * (.85 + .3 * rn), R = r * 2.1, I0 = Math.max(0, Math.ceil((o.x - R + HALF) / D)), I1 = Math.min(W - 1, Math.floor((o.x + R + HALF) / D)), J0 = Math.max(0, Math.ceil((o.z - R + HALF) / D)), J1 = Math.min(W - 1, Math.floor((o.z + R + HALF) / D)), hard = (x, z) => { const i = Math.floor((x + HALF) / 4), j = Math.floor((z + HALF) / 4); if (i < 0 || j < 0 || i >= N || j >= N) return 1; const b = this.w.block[j * N + i]; return b === 4 || b === 5 || b === 1 ? 1 : b === DITCH ? .7 : 0; }; let hit = 0;
    for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) {
      const x = i * D - HALF, z = j * D - HALF, dx = x - o.x, dz = z - o.z, a = Math.atan2(dx, dz), q = Math.hypot(dx, dz) / (r * (1 + .10 * Math.sin(a * 3 + rn * 20) + .07 * Math.sin(a * 7 + rn * 50))); if (q > 2) continue; const free = 1 - Math.max(hard(x, z), hard(x + 1, z), hard(x - 1, z), hard(x, z + 1), hard(x, z - 1)); if (free <= 0) continue; const k = j * W + i, was = this.off[k] / 1000;
      const bowl = q < 1 ? -dep * (1 - q * q) * (1 - q * q * .25) : 0, rim = .30 * dep * Math.exp(-(((q - 1.14) / .24) ** 2)) * (1 + .5 * Math.sin(a * 5 + rn * 9)); let y = was + free * (bowl * Math.max(.12, 1 + was / (dep * 1.5 + .3)) + rim * Math.max(0, 1 - was / .6)); y += free * wob(x * 1.7, z * 1.7) * .05 * dep * sm(1.7, .6, q); this.off[k] = Math.max(-4200, Math.min(900, Math.round(y * 1000))); this.soil[k] = Math.max(this.soil[k], 255 * free * sm(1.95, 1.0, q + .22 * Math.sin(a * 11 + rn * 30) + .12 * Math.sin(a * 23))); hit = 1; }
    if (hit) this.commit(I0, J0, I1, J1, o.x, o.z, R);
  }
  // a trench or tank position appears, or its neighbours have changed; lk: which sides lead on
  work(b, mask) { this.works.set(b.id, { b, mask: mask ?? 0, pit: !!b.d.pit, bank: !b.d.dig, f: b.face || 0 }); this.around(b); }
  drop(b) { if (this.works.delete(b.id)) this.around(b); } // the bank around a defence goes with the trench
  // one is destroyed or filled in: a shallow, broken furrow stays
  close(b) { if (!this.works.has(b.id)) return; if (this.works.get(b.id).bank) return this.drop(b); const o = this.works.get(b.id); this.works.delete(b.id); const R = o.pit ? 6 : 3, I0 = Math.ceil((b.x - R + HALF) / D), J0 = Math.ceil((b.z - R + HALF) / D), n = Math.floor(2 * R / D); for (let j = J0; j <= J0 + n; j++) for (let i = I0; i <= I0 + n; i++) { if (i < 0 || j < 0 || i >= W || j >= W) continue; const k = j * W + i, f = this.fin[k] / 1000, x = i * D - HALF, z = j * D - HALF; this.off[k] = Math.round((f * .42 + wob(x * 1.3, z * 1.3) * .16 * Math.min(1, Math.abs(f) * 2)) * 1000); } this.around(b); }
  around(b) { const R = b.d.pit ? 7.3 : b.d.dig ? 5 : Math.max(b.d.w, b.d.h) * 2 + 3; this.commit(Math.max(0, Math.ceil((b.x - R + HALF) / D)), Math.max(0, Math.ceil((b.z - R + HALF) / D)), Math.min(W - 1, Math.floor((b.x + R + HALF) / D)), Math.min(W - 1, Math.floor((b.z + R + HALF) / D)), b.x, b.z, R); }
  // ---- heights
  resolve(I0, J0, I1, J1) {
    const near = []; const x0 = I0 * D - HALF, x1 = I1 * D - HALF, z0 = J0 * D - HALF, z1 = J1 * D - HALF; for (const o of this.works.values()) if (o.b.x > x0 - 8 && o.b.x < x1 + 8 && o.b.z > z0 - 8 && o.b.z < z1 + 8) near.push(o);
    for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) {
      const k = j * W + i, x = i * D - HALF, z = j * D - HALF; let y = this.off[k] / 1000, t = null, td = 9, bd = 9, p = null, pd = 9, pz = 0;
      for (const o of near) { const lx = x - o.b.x, lz = z - o.b.z; if (Math.abs(lx) > 7.4 || Math.abs(lz) > 7.4) continue; if (o.bank) { const d = Math.hypot(Math.max(Math.abs(lx) - o.b.d.w * 2 + .15, 0), Math.max(Math.abs(lz) - o.b.d.h * 2 + .15, 0)); if (d < bd) bd = d; } else if (o.pit) { const [fx, fz] = FACE[o.f], a = lx * fz - lz * fx, c = lx * fx + lz * fz; /* a: across, c: towards the front */ const d = Math.hypot(Math.max(Math.abs(a) - 2.34, 0), Math.max(c - 3.0, 0)); if (d < pd) { pd = d; p = o; pz = c; } } else { let d = Math.hypot(lx, lz); FACE.forEach(([a, c], q) => { if (o.mask >> q & 1 && lx * a + lz * c > 0 && lx * a + lz * c < 2.2) d = Math.min(d, Math.abs(lx * c - lz * a)); }); if (d < td) { td = d; t = o; } } }
      let soil = this.soil[k];
      if (bd < 2.7) { /* earth thrown up against the walls of a defence */ y += (.46 + wob(x * .9, z * .9) * .13) * sm(0, .45, bd) * (1 - sm(.7, 2.5 + wob(x * .6, z * .6) * .2, bd)); soil = Math.max(soil, 255 * (1 - sm(1.4, 2.7, bd + wob(x, z) * .3))); }
      if (p && pd < 2.6) { const b = sm(-6.4, -3.3, pz), bank = (.44 + wob(x * .8, z * .8) * .10) * sm(-4.6, -2.6, pz), v = pd < .01 ? PIT * b : pd < .34 ? PIT * b + (bank - PIT * b) * (pd / .34) : bank * (1 - sm(.7, 2.3 + wob(x * .5, z * .5) * .2, pd)), lv = (p.b.y - heightAt(this.w.H, x, z)) * (1 - sm(.4, 2.5, pd)) * sm(-6.4, -4, pz); y = v + lv + y * sm(.3, 2, pd); soil = Math.max(soil, 255 * (1 - sm(1.3, 2.6, pd + wob(x, z) * .3)) * sm(-7, -5, pz)); }
      this.veh[k] = Math.round(y * 1000);
      if (t && td < 3.1) { const bank = .30 + wob(x, z) * .09, v = td < 1.01 ? FLOOR : td < 1.34 ? FLOOR + (bank - FLOOR) * (td - 1) / .334 : bank * (1 - sm(1.55, 2.85 + wob(x * .7, z * .7) * .25, td)), lv = (t.b.y - heightAt(this.w.H, x, z)) * (1 - sm(1.4, 3, td)), c = v + lv + y * sm(1.3, 2.6, td); y = p && pd < 2.6 ? Math.min(y, c) : c; soil = Math.max(soil, 255 * (1 - sm(1.8, 3.0, td + wob(x * 1.4, z * 1.4) * .35))); }
      this.fin[k] = Math.round(y * 1000); this.soil2 ||= new Uint8Array(W * W); this.soil2[k] = soil;
    }
  }
  commit(I0, J0, I1, J1, x, z, R) {
    this.resolve(I0, J0, I1, J1); const K = [], ch = new Set(), m = this.t.mask, F = this.fin, G = this.soil2, i0 = Math.max(0, Math.floor((I0 - 1) / S)), i1 = Math.min(HN - 2, Math.floor((I1 + 1) / S)), j0 = Math.max(0, Math.floor((J0 - 1) / S)), j1 = Math.min(HN - 2, Math.floor((J1 + 1) / S)); let paint = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { let on = false; for (let b = 0; b <= S && !on; b++) for (let a = 0; a <= S; a++) { const k = (j * S + b) * W + i * S + a; if (F[k] > 4 || F[k] < -4 || G[k] > 10) { on = true; break; } } if (on || this.cell(i, j)) K.push([i, j]); const g = G[j * S * W + i * S], q = (j * HN + i) * 4 + 2; if (g > 90 && m[q] < 255) { m[q] = 255; paint = 1; } }
    if (!K.length) return; const go = () => { for (const [i, j] of K) { const k = j * HN + i; if (!p || this.todo.has(k)) { this.todo.delete(k); this.write(i, j, ch); } else ch.add(this.chunk(i, j)); } for (const c of ch) this.index(c); if (paint) this.t.maskTex.needsUpdate = true; }, p = this.plate; if (!p) return go(); for (const [i, j] of K) this.todo.set(j * HN + i, 1); const y = heightAt(this.w.H, x, z); p.change(rectOf(x, z, R, R, y - 1.5, y + 1.2, 1), go, null, 1);
  }
  // Every square costs some work, and a salvo digs hundreds of them, many several times over. They are prepared a few per frame, each once,
  // while the change waits for its turn in the picture of the landscape; they show when that is redrawn
  ahead(most = Math.max(10, this.todo.size >> 4)) { const ch = new Set(); for (const k of this.todo.keys()) { if (most-- <= 0) return; this.todo.delete(k); this.write(k % HN, k / HN | 0, ch); } }
  // ---- the mesh
  chunk(i, j) { return this.t.chunks[Math.floor(j / this.seg) * this.C + Math.floor(i / this.seg)]; }
  cell(i, j) { return this.chunk(i, j).fine?.at.get(j % this.seg * this.seg + i % this.seg); }
  grow(c) {
    const o = c.fine, n = o ? o.cap * 2 : 24, g = new THREE.BufferGeometry(), at = (name, k) => { const a = new Float32Array(n * V * k); if (o) a.set(o.g.attributes[name].array); g.setAttribute(name, new THREE.BufferAttribute(a, k)); }; at('position', 3); at('normal', 3); at('aDig', 3); const ix = new Uint32Array(n * Q); if (o) ix.set(o.g.index.array); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, o ? o.g.drawRange.count : 0); g.boundingSphere = c.mesh.geometry.boundingSphere.clone(); g.boundingSphere.radius += 5;
    if (o) { o.g.dispose(); o.g = o.mesh.geometry = g; o.cap = n; return; } const me = new THREE.Mesh(g, this.t.groundMat); me.receiveShadow = me.castShadow = true; me.renderOrder = .5; me.matrixAutoUpdate = false; me.layers.set(1); this.t.group.add(me); c.fine = { g, mesh: me, cap: n, at: new Map() };
  }
  write(i, j, ch) {
    const c = this.chunk(i, j), seg = this.seg, n = seg + 1, li = i % seg, lj = j % seg, key = lj * seg + li; ch.add(c); if (!c.fine) this.grow(c); let s = c.fine.at.get(key); if (s === undefined) { if (c.fine.at.size >= c.fine.cap) this.grow(c); s = c.fine.at.size; c.fine.at.set(key, s); this.n++; c.stale = true; }
    const A = c.fine.g.attributes, P = A.position.array, M = A.normal.array, X = A.aDig.array, CP = c.mesh.geometry.attributes.position.array, CN = c.mesh.geometry.attributes.normal.array, q = lj * n + li, k00 = q * 3, k10 = k00 + 3, k01 = (q + n) * 3, k11 = k01 + 3, diag = c.all[key * 6 + 2] === q + n + 1, F = this.fin, G = this.soil2 || this.soil, O = this.off, f = (a, b) => F[Math.min(W - 1, Math.max(0, b)) * W + Math.min(W - 1, Math.max(0, a))] / 1000;
    for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) {
      const u = a / S, v = b / S; let w00, w10, w01, w11; if (diag) { if (v >= u) { w00 = 1 - v; w01 = v - u; w11 = u; w10 = 0; } else { w00 = 1 - u; w10 = u - v; w11 = v; w01 = 0; } } else if (u + v <= 1) { w00 = 1 - u - v; w10 = u; w01 = v; w11 = 0; } else { w11 = u + v - 1; w10 = 1 - v; w01 = 1 - u; w00 = 0; }
      const I = i * S + a, J = j * S + b, e = J * W + I, t = (s * V + b * (S + 1) + a) * 3, y = F[e] / 1000; for (let d = 0; d < 3; d++) P[t + d] = CP[k00 + d] * w00 + CP[k10 + d] * w10 + CP[k01 + d] * w01 + CP[k11 + d] * w11; P[t + 1] += y;
      let nx = CN[k00] * (1 - u) * (1 - v) + CN[k10] * u * (1 - v) + CN[k01] * (1 - u) * v + CN[k11] * u * v, ny = CN[k00 + 1] * (1 - u) * (1 - v) + CN[k10 + 1] * u * (1 - v) + CN[k01 + 1] * (1 - u) * v + CN[k11 + 1] * u * v, nz = CN[k00 + 2] * (1 - u) * (1 - v) + CN[k10 + 2] * u * (1 - v) + CN[k01 + 2] * (1 - u) * v + CN[k11 + 2] * u * v; nx -= (f(I + 1, J) - f(I - 1, J)) / (2 * D) * ny; nz -= (f(I, J + 1) - f(I, J - 1)) / (2 * D) * ny; const l = Math.hypot(nx, ny, nz); M[t] = nx / l; M[t + 1] = ny / l; M[t + 2] = nz / l;
      // how far the spot lies below what surrounds it: less sky gets there
      let r = 0; for (const [p, g] of RING) r += Math.max(0, f(I + p, J + g) - y); X[t] = G[e] / 255; X[t + 1] = Math.min(1, r / RING.length * 1.15); X[t + 2] = O[e] < 0 && F[e] <= O[e] + 60 ? -O[e] / 1000 : 0;
    }
    const ix = c.fine.g.index.array, v0 = s * V; let o = s * Q; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { const p = v0 + b * (S + 1) + a, r = p + S + 1, Y = (h) => P[h * 3 + 1]; if (Math.abs(Y(p) - Y(r + 1)) < Math.abs(Y(p + 1) - Y(r)) - 1e-5 || Math.abs(Y(p) - Y(r + 1)) <= Math.abs(Y(p + 1) - Y(r)) + 1e-5 && diag) { ix[o++] = p; ix[o++] = r; ix[o++] = r + 1; ix[o++] = p; ix[o++] = r + 1; ix[o++] = p + 1; } else { ix[o++] = p; ix[o++] = r; ix[o++] = p + 1; ix[o++] = p + 1; ix[o++] = r; ix[o++] = r + 1; } }
    for (const a of [A.position, A.normal, A.aDig]) { a.addUpdateRange(s * V * 3, V * 3); a.needsUpdate = true; } c.fine.g.index.addUpdateRange(s * Q, Q); c.fine.g.index.needsUpdate = true;
  }
  // the coarse mesh without the squares that are drawn finely now. In a city eight by eight squares share one fan of triangles; such a block falls back to squares
  index(c) { c.fine.g.setDrawRange(0, c.fine.at.size * Q); if (!c.stale) return; c.stale = false; const at = c.fine.at, seg = this.seg, l = []; for (const b of c.blocks) { let cut = false; for (let j = b.z; j < b.z + b.s && !cut; j++) for (let i = b.x; i < b.x + b.s; i++) if (at.has(j * seg + i)) { cut = true; break; } if (!cut) { for (const q of b.idx) l.push(q); continue; } for (let j = b.z; j < b.z + b.s; j++) for (let i = b.x; i < b.x + b.s; i++) { const k = j * seg + i; if (!at.has(k)) for (let q = 0; q < 6; q++) l.push(c.all[k * 6 + q]); } } c.mesh.geometry.setIndex(l); }
}
const RING = Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos(i * .785) * 3), Math.round(Math.sin(i * .785) * 3)]).concat(Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos(i * .785 + .39) * 6), Math.round(Math.sin(i * .785 + .39) * 6)]));
