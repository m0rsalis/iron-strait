// The sea: where a hull can float, shipyards, submarines, and landing craft. Methods of World, kept in a file of their own.
import { sin, cos, atan2, hyp } from './dm.js';
import { DT, sizeOf } from './data.js';
import { N, HN } from './map.js';
import { astar } from './path.js';
import { cellOf, cellPos } from './world.js';

const BOW = 3.6; // from the middle of an open boat to its bow
const LIM = 9; // distances to the shore are counted up to this many squares
// grid distance to the nearest square that is not set
function inland(on) { const D = new Uint8Array(N * N); for (let i = 0; i < D.length; i++) D[i] = on[i] ? LIM : 0; for (let r = 1; r < LIM; r++) for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const k = z * N + x; if (D[k] !== LIM) continue; let m = LIM; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (D[k + j * N + i] === r - 1) m = r; if (m === r) D[k] = r; } return D; }
const flood = (ok) => { const R = new Int16Array(N * N), q = []; let n = 0; for (let s = 0; s < N * N; s++) { if (R[s] || !ok(s)) continue; R[s] = ++n; q.length = 0; q.push(s); while (q.length) { const k = q.pop(), x = k % N, z = k / N | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, b = z + j; if (a < 0 || b < 0 || a >= N || b >= N) continue; const m = b * N + a; if (!R[m] && ok(m)) { R[m] = n; q.push(m); } } } } return R; };

export const fleet = {
  // measures the sea bed once, and again when a shipyard is built or lost
  soundings() {
    if (!this.bed) { const B = this.bed = new Uint8Array(N * N); for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { let hi = -99; const k = z * 2 * HN + x * 2; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) hi = Math.max(hi, this.H[k + j * HN + i]); B[z * N + x] = hi < -1.5 ? 2 : hi < -.35 ? 1 : 0; } this.lands = flood((k) => this.map.block[k] === 0 || this.map.block[k] === 2); }
    const wet = new Uint8Array(N * N), deep = new Uint8Array(N * N); for (let k = 0; k < wet.length; k++) if (this.bed[k] && !this.owner[k]) { wet[k] = 1; if (this.bed[k] > 1) deep[k] = 1; } this.wet = inland(wet); this.deep = inland(deep); this.seas = flood((k) => this.deep[k] >= 2); const size = []; for (const r of this.seas) size[r] = (size[r] || 0) + 1; this.open = size.map((n, i) => i > 0 && n >= 420); this.navy = this.open.some(Boolean); /* a pond is no place for a ship, a bay is */ this.wide = size.some((n, i) => i > 0 && n >= 2100); /* a sea that parts the land */ this.shoals = flood((k) => this.wet[k] >= 1);
    // beaches: a square of shallow water beside ground that a tank can drive on
    this.shore = []; for (let z = 2; z < N - 2; z++) for (let x = 2; x < N - 2; x++) { const k = z * N + x; if (!this.wet[k] || this.wet[k] > 3) continue; let b = null, bd = 99; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const a = x + i, c = z + j; if (a < 2 || c < 2 || a >= N - 2 || c >= N - 2) continue; const m = c * N + a, d = i * i + j * j; if (d < bd && this.map.block[m] === 0 && this.H[(c * 2 + 1) * HN + a * 2 + 1] < 3.4) { bd = d; b = m; } } if (b !== null && bd <= 13) this.shore.push({ k, l: b, x: cellPos(x), z: cellPos(z), lx: cellPos(b % N), lz: cellPos(b / N | 0) }); }
  },
  floats(k, d) { return (d.shoal ? this.wet[k] : this.deep[k]) >= d.deep; },
  seaOk(p, cx, cz) { const k = cz * N + cx; return !!this.bed[k] && !this.owner[k]; },
  // a yard needs open water beside it, wide enough for a ship that leads somewhere
  slipway(cx, cz, d) { for (let j = -3; j < d.h + 3; j++) for (let i = -3; i < d.w + 3; i++) { if (i >= 0 && j >= 0 && i < d.w && j < d.h) continue; const x = cx + i, z = cz + j; if (x > 1 && z > 1 && x < N - 2 && z < N - 2 && this.deep[z * N + x] >= 3 && this.open[this.seas[z * N + x]]) return true; } return false; },
  sail(u) {
    const d = u.d, F = (k) => this.floats(k, d); let tx = cellOf(u.gx), tz = cellOf(u.gz); if (!F(tz * N + tx)) { const c = this.freeNear(u.gx, u.gz, u.type, 40, false); tx = cellOf(c.x); tz = cellOf(c.z); u.gx = c.x; u.gz = c.z; }
    const D = d.shoal ? this.wet : this.deep, bad = this.mined(u) /* known mines */, p = astar(N, cellOf(u.x), cellOf(u.z), tx, tz, (k) => F(k) ? 1 + Math.max(0, 3 - D[k]) * .5 + (bad?.has(k) ? 14 : 0) : 0, N * N * .78, .95); if (!p) { u.path = null; u.nopath = (u.nopath || 0) + 1; return; } u.nopath = 0;
    const free = (a, b) => { const n = Math.ceil(hyp(b.x - a.x, b.z - a.z) / 2); for (let i = 0; i <= n; i++) { const k = cellOf(a.z + (b.z - a.z) * i / (n || 1)) * N + cellOf(a.x + (b.x - a.x) * i / (n || 1)); if (!F(k) || bad?.has(k) || D[k] < Math.min(3, D[cellOf(a.z) * N + cellOf(a.x)])) return false; } return true; };
    const pts = p.map((i) => ({ x: cellPos(i % N), z: cellPos(i / N | 0) })); if (!p.partial) pts[pts.length - 1] = { x: u.gx, z: u.gz }; const out = []; let a = { x: u.x, z: u.z }, i = 0; while (i < pts.length) { let j = Math.min(pts.length - 1, i + 24); while (j > i && !free(a, pts[j])) j--; out.push(pts[j]); a = pts[j]; i = j + 1; } u.path = out; u.pi = 0;
  },
  // who hears a submerged submarine: warships, other submarines and shipyards close by
  listen() {
    for (const s of this.units) { if (!s.d.dive) continue; let m = 0; const was = s.spotted || 0; this.near(s.x, s.z, 66, (u, q) => { if (u.d.sonar && this.enemy(u.p, s.p)) { const b = this.teamBits(u.p), r = u.d.sonar + (was & b ? 7 : 0); if (q < r * r) m |= b; } }); for (const b of this.blds) if (b.d.sea && b.build >= 1 && this.enemy(b.p, s.p) && hyp(b.x - s.x, b.z - s.z) < 42) m |= this.teamBits(b.p); if (m & ~was) this.ev('ping', { e: s, m: m & ~was }); s.spotted = m; }
  },
  // ---------- landing craft ----------
  room(c) { let n = this.seats(c); for (const id of c.cargo) { const u = this.ents.get(id); if (u) n -= c.d.bay ? sizeOf(u.d) : 1; } return n; },
  fits(u, c) { return !!this.seats(c) && u !== c && !(c.d.open && u.d.cls !== 'inf') && (c.d.bay ? sizeOf(u.d) <= this.room(c) : u.d.cls === 'inf' && this.room(c) > 0); },
  // the beach nearest to a place that this ship can reach
  beach(c, x, z, land) { const R = this.shoals[cellOf(c.z) * N + cellOf(c.x)]; let b = null, bd = 1e9; for (const s of this.shore) { if (R && this.shoals[s.k] !== R || !this.wet[s.k] || this.block[s.l] || land && this.lands[s.l] !== land) continue; const d = hyp(s.lx - x, s.lz - z) + hyp(s.x - c.x, s.z - c.z) * .02; if (d < bd) { bd = d; b = s; } } return b; },
  // near enough to a beach to get off the ship, or to wade ashore from a boat that is hit
  inReach(c, b = this.beach(c, c.x, c.z)) { return b && hyp(b.lx - c.x, b.lz - c.z) < 22 ? b : null; },
  // An open boat goes on towards the land until its bow lies on the sand; the middle of it always keeps water under it. True once it is there
  runUp(u, lx, lz) {
    if (!u.d.open || hyp(lx - u.x, lz - u.z) < 4) return true; const s = 5 * DT, sx = sin(u.hd), sz = cos(u.hd), x = u.x + sx * s, z = u.z + sz * s; if (!this.floats(cellOf(z) * N + cellOf(x), u.d) || this.h(x, z) > -.3 || this.h(x + sx * BOW, z + sz * BOW) > .15) return true;
    u.x = x; u.z = z; u.moving = true; this.hashMove(u); return false;
  },
  // called when units are told to board: the ship comes to the shore where they are
  pickUp(c, u) { if (c.p !== u.p || c === u || !this.fits(u, c) || c.order.t === 'pier' && this.time - c.order.at < 6) return; const b = this.beach(c, u.x, u.z, this.lands[cellOf(u.z) * N + cellOf(u.x)]); if (!b) return; c.queue.length = 0; this.setOrder(c, { t: 'pier', x: b.x, z: b.z, lx: b.lx, lz: b.lz, at: this.time }); },
  tickPier(u, o) { if (!u.path && !u.wantPath) { if (!o.run && hyp(u.x - o.x, u.z - o.z) > 5 && (o.tries = (o.tries || 0) + 1) < 6) return this.requestPath(u, o.x, o.z); const a = atan2(o.lx - u.x, o.lz - u.z); o.in = 1; u.px = u.x; if (Math.abs(a - u.hd) > .01) { let d = (a - u.hd) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; u.hd += Math.max(-.6 * DT, Math.min(.6 * DT, d)); if (Math.abs(d) < .3) { o.run = 1; o.up ||= this.runUp(u, o.lx, o.lz); } } else { o.run = 1; o.up ||= this.runUp(u, o.lx, o.lz); } } if (u.think > .3) { let some = false; for (const q of this.units) if (q.p === u.p && q.order.t === 'enter' && q.order.id === u.id) { some = true; break; } if (!some || this.time - o.at > 90) this.nextOrder(u); } },
  // a unit walks or drives to the beach and up the ramp
  toPier(u, c, o, scan) {
    const p = c.order.t === 'pier' ? c.order : null, x = p ? p.lx : c.x, z = p ? p.lz : c.z, d = hyp(u.x - c.x, u.z - c.z), there = p?.in && d < 22 && hyp(u.x - x, u.z - z) < 9; /* on the beach it lies at, which is as near as he can walk */
    if ((d < c.d.r + u.d.r + 9 || there) && !c.moving && !(p && c.d.open && !p.up)) { if (this.board(u, c)) return; this.nextOrder(u); return; } if (d < c.d.r + u.d.r + 5) { u.path = null; return; }
    if (!u.wantPath && (!u.path || scan && hyp((o.gx ?? x) - x, (o.gz ?? z) - z) > 5)) { if (p && hyp(u.x - x, u.z - z) < 9) return; if (!u.path && (o.tries = (o.tries || 0) + 1) > 60) return this.nextOrder(u); o.gx = x; o.gz = z; this.requestPath(u, x + (u.id % 5 - 2) * 1.5, z + (u.id % 3 - 1) * 1.5); }
  },
  // one unit leaves the ship. Without a beach beside it there is only the water
  ashore(c, u, frac) {
    const b = this.inReach(c); if (!b) { u.x = c.x; u.z = c.z; this.hashAdd(u); u.hp = 0; this.kill(u, null); return null; }
    const p = this.freeNear(b.lx, b.lz, u.type); u.x = u.px = p.x; u.z = u.pz = p.z; u.y = u.py = this.h(p.x, p.z); const a = atan2(b.lx - b.x, b.lz - b.z); u.hd = u.phd = u.tur = u.ptur = a; u.hp *= frac; this.hashAdd(u); const e = 9 + this.rnd() * 12, s = (this.rnd() - .5) * 16, q = this.freeNear(b.lx + sin(a) * e + cos(a) * s, b.lz + cos(a) * e - sin(a) * s, u.type); this.setOrder(u, { t: u.d.w.length ? 'amove' : 'move', x: q.x, z: q.z }); return u;
  },
  landing(u, o) {
    if (!o.go) { o.go = 1; const b = this.beach(u, o.x ?? u.x, o.z ?? u.z, o.x == null ? 0 : this.lands[cellOf(o.z) * N + cellOf(o.x)]) || this.beach(u, o.x ?? u.x, o.z ?? u.z); if (!b) { this.ev('msg', { p: u.p, s: 'No beach to land on' }); return this.nextOrder(u); } o.bx = b.x; o.bz = b.z; o.a = atan2(b.lx - b.x, b.lz - b.z); this.requestPath(u, b.x, b.z); }
    if (u.path || u.wantPath) return; if (!o.run && hyp(o.bx - u.x, o.bz - u.z) > 6 && (o.tries = (o.tries || 0) + 1) < 7) return this.requestPath(u, o.bx, o.bz); let d = (o.a - u.hd) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; u.hd += Math.max(-.8 * DT, Math.min(.8 * DT, d)); if (Math.abs(d) > .5) return; if (!o.up) { o.run = 1; if (!(o.up = this.runUp(u, o.bx + sin(o.a) * 20, o.bz + cos(o.a) * 20))) return; }
    o.w = (o.w ?? .6) - DT; if (o.w <= 0) { const f = this.ents.get(u.cargo[0]); o.w = f?.d.cls === 'veh' ? .9 : .28; this.putOut(u, u.cargo[0]); this.ev('unboard', { e: u }); if (!u.cargo.length) { this.nextOrder(u); const off = u.d.open ? 34 : 16 /* a small boat does not wait to be shot at */, k = this.freeNear(u.x - sin(o.a) * off, u.z - cos(o.a) * off, u.type, 14); if (u.order.t === 'idle') this.setOrder(u, { t: 'move', x: k.x, z: k.z }); } }
  },
};
