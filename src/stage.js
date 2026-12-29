// What goes on behind the main menu: short pieces of war on the chosen map, one after another, with a cut between them. They are played by the rules of the game itself,
// from the same start every time, so each piece is a small plan: who stands where, who gets which order, and what happens at which second.
import { HALF, N } from './sim/map.js'; import { cellOf } from './sim/world.js';
import { UNITS, unitDef } from './sim/data.js';

const DT = .05, EDGE = 74; // metres to the edge of the map, so that no picture shows it
const RIGHT = [Math.SQRT1_2, -Math.SQRT1_2]; // to the right in the picture, away from the panel of the menu: that is where things should be heading
const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);

export class Stage {
  // base: a picture of the first base, where every map begins
  constructor(w) { this.w = w; this.used = []; this.acc = 0; this.i = -1; this.beats = []; w.checkEnd = () => {}; for (const u of w.units.slice()) w.remove(u); this.list = this.plan(); this.next(); }
  // ---------- places ----------
  far(x, z, d) { return this.w.players.every((p) => Math.hypot(p.start.x - x, p.start.z - z) > d) && this.used.every((q) => Math.hypot(q[0] - x, q[1] - z) > 62); }
  // the best place on a grid over the map. f: what it is worth, or 0
  best(f, away = 84) { let b = null, s = 0; const L = HALF - EDGE; for (let x = -L; x <= L; x += 9) for (let z = -L; z <= L; z += 9) { if (!this.far(x, z, away)) continue; const v = f(x, z); if (v && v[0] > s) { s = v[0]; b = { x, z, d: v[1] || [1, 0] }; } } if (b) this.used.push([b.x, b.z]); return b; }
  free(x, z, type) { return Math.abs(x) < HALF - 6 && Math.abs(z) < HALF - 6 && this.w.passAt(x, z, { d: unitDef(type, 0) }); }
  // a straight stretch that wheels can drive, the more of it on a road the better. n: half its length
  street(x, z, n = 54) { let b = 0, d = null; for (const q of DIRS) { let r = 1; for (let k = -n; k <= n; k += 4) { const X = x + q[0] * k, Z = z + q[1] * k; if (!this.free(X, Z, 'truck')) { r = 0; break; } r += this.w.map.roadCell[cellOf(Z) * N + cellOf(X)] ? 1 : 0; /* a wood on the near side would hide the whole column */ for (const o of [7, 14]) if (this.w.map.forest[cellOf(Z + o) * N + cellOf(X + o)]) r -= .8; } if (r > b) { b = r; d = q; } } return b ? [b, d[0] * RIGHT[0] + d[1] * RIGHT[1] < 0 ? [-d[0], -d[1]] : d] : 0; }
  // how much of a circle is free for this kind of unit
  room(x, z, R, type) { let n = 0; for (const [a, b] of DIRS) for (const k of [-1, -.66, -.33, .33, .66, 1]) if (this.free(x + a * k * R, z + b * k * R, type)) n++; return n / 48; }
  houses(x, z, R) { return this.w.blds.filter((b) => b.d.neutral && b.d.slots && !b.dead && b.hp > b.mhp * .6 && Math.hypot(b.x - x, b.z - z) < R); }
  // the direction in which a formation finds most room to come from
  way(x, z, n = 46) { let b = -1, d = DIRS[0]; for (const [p, q] of DIRS) for (const s of [1, -1]) { let r = 0; for (let k = 8; k <= n; k += 4) r += this.free(x - p * s * k, z - q * s * k, 'tank') ? 1 : 0; r *= 1 + .35 * s * (p * RIGHT[0] + q * RIGHT[1]); if (r > b) { b = r; d = [p * s, q * s]; } } return d; }
  // ---------- actors ----------
  // f metres ahead of the middle of the scene, s to its side
  at(f, s = 0) { const { x, z, d } = this.o; return [x + d[0] * f - d[1] * s, z + d[1] * f + d[0] * s]; }
  put(type, p, f, s = 0, turn = 0, extra) { const [x, z] = this.at(f, s), air = UNITS[type].alt, c = air ? { x, z } : this.w.freeNear(x, z, type), a = Math.atan2(this.o.d[0], this.o.d[1]) + turn; const u = this.w.addUnit(type, p, c.x, c.z, { hd: a, phd: a, tur: a, ptur: a, ...(UNITS[type].top ? { top: a, ptop: a } : null), ...(air ? { alt: air } : null), ...extra }); u.lane = s; return u; }
  squad(type, p, f, s = 0) { const [x, z] = this.at(f, s), a = Math.atan2(this.o.d[0], this.o.d[1]) + (p ? Math.PI : 0), l = this.w.addSquad(type, p, x, z); for (const u of l) u.hd = u.phd = a; return l; }
  ride(l, car) { for (const u of l) if (this.w.room(car) > 0) this.w.board(u, car); car.climbT = 0; }
  go(l, t, f, s = 0) { l = l.flat().filter((u) => !u.dead); if (!l.length) return; const [x, z] = this.at(f, s); this.w.command(l[0].p, l.map((u) => u.id), { t, x, z }); }
  // every one of them straight ahead, so that a line stays a line
  line(l, t, f) { for (const u of l.flat()) if (!u.dead) this.go([u], t, f, u.lane || 0); }
  // what has burnt here before the piece begins
  wreck(type, p, f, s, turn) { const u = this.put(type, p, f, s, turn); this.w.kill(u, null); }
  hit(l, e) { l = l.flat().filter((u) => !u.dead); if (l.length && e && !e.dead) this.w.command(l[0].p, l.map((u) => u.id), { t: 'attack', id: e.id }); }
  // shells from guns that stand far outside the picture
  shell(f, s, p, k = 1) { const [x, z] = this.at(f, s); this.w.blast(x, z, 5.5 * k, 70 * k, 'he', p, 'how'); }
  rain(t, n, gap, f, s, wide, p) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = wide * Math.sqrt((i * .37 + .2) % 1); this.when(t + i * gap + (i * .618 % 1) * gap * .7, () => this.shell(f + Math.cos(a) * r, s + Math.sin(a) * r, p)); } }
  when(t, f) { this.beats.push([t, f]); }
  // ---------- the pieces ----------
  // each finds its place, or returns nothing where the map has none. A scene: where it is, how the view drifts (metres), how long it lasts, whether it is night, and who is in it
  plan() {
    const w = this.w, s = w.players[0].start, L = [], C = Math.hypot(s.x, s.z) || 1; const add = (name, o, length, run, more) => { if (o) L.push({ name, ...o, length, run, ...more }); };
    add('base', { x: s.x + 4, z: s.z + 4, d: [-s.x / C, -s.z / C] }, 27, () => this.base()); this.used.push([s.x, s.z]);
    add('column', this.best((x, z) => this.street(x, z)), 25, () => this.column());
    const v = (away) => this.best((x, z) => { const n = this.houses(x, z, 34).length, r = n ? this.room(x, z, 40, 'tank') : 0; return n && r > .4 ? [Math.min(n, 7) * r, this.way(x, z)] : 0; }, away);
    add('village', v(84), 30, () => this.village());
    add('tanks', this.best((x, z) => { const r = this.room(x, z, 46, 'tank'); return r > .8 ? [r - this.houses(x, z, 50).length * .02 - Math.hypot(x, z) * .0006, this.way(x, z)] : 0; }), 28, () => this.tanks());
    add('sea', this.best((x, z) => { const r = this.room(x, z, 46, 'frigate'); return r > .9 ? [r - Math.hypot(x, z) * .0004, RIGHT] : 0; }), 30, () => this.sea());
    add('landing', this.best((x, z) => { const r = this.room(x, z, 34, 'tank'); return r > .7 ? [r + Math.min(3, this.houses(x, z, 52).length) * .05 - Math.hypot(x, z) * .0006, this.way(x, z)] : 0; }), 27, () => this.landing(), { night: .8 });
    return L;
  }
  // the enemy has found the base: aircraft come in low, the guns answer, and a column leaves for the front
  base() {
    const w = this.w, col = ['tank', 'tank', 'ifv', 'heavy', 'ifv', 'truck'].map((t, i) => this.put(t, 0, 22 - i * 10, 26)), sq = this.squad('rifle', 0, 20, 14); this.put('spaa', 0, 6, 38); this.put('spaa', 0, 30, -4); this.ride(this.squad('rifle', 0, 10, 32), col[1]); this.ride(this.squad('at', 0, 2, 34), col[3]); this.squad('at', 0, 26, 40); this.wreck('truck', 0, 36, 12, .6);
    for (const g of [-14, -23, -32]) this.put('arty', 0, g, 46); this.when(.1, () => col.forEach((u, i) => this.go([u], 'move', 118 - i * 11, 24))); this.when(1.5, () => this.go([sq], 'move', 70, 10));
    const e = []; this.when(3.5, () => { for (const q of [-7, 7]) e.push(this.put('cas', 1, 128, 14 + q, Math.PI)); const t = w.blds.filter((b) => b.p === 0 && b.type === 'power'); this.hit([e[0]], t[0]); this.hit([e[1]], t[1] || t[0]); }); this.when(11, () => { const h = [-9, 9].map((q) => this.put('heli', 0, -80, 12 + q)); this.line(h, 'move', 130); });
    this.rain(6, 12, 1.5, 42, 24, 19, 1);
    /* the second wave comes for the guns */ this.when(16, () => { const q = [-8, 8].map((s) => this.put('heli', 1, 118, 26 + s, Math.PI)); this.line(q, 'amove', 20); const j = this.put('cas', 1, 140, 44, Math.PI); this.hit([j], w.units.find((u) => !u.p && u.type === 'arty')); }); return [[-6, 8], [24, 14]];
  }
  // a convoy on the road, and somebody has been waiting for it
  column() {
    const cars = ['ifv', 'tank', 'truck', 'tank', 'apc', 'truck', 'ifv', 'jeep'].map((t, i) => this.put(t, 0, -4 - i * 10, 0)); for (const i of [1, 3]) this.ride(this.squad('rifle', 0, -4 - i * 10, 6), cars[i]); this.wreck('truck', 0, 34, -7, .9); this.when(.1, () => cars.forEach((u, i) => this.go([u], 'move', 92 - i * 10)));
    const a = [-15, 15].map((s) => this.put('heli', 0, -86, s)); this.line(a, 'move', 150); this.rain(7, 13, 1.15, 22, 3, 15, 1);
    this.when(9.5, () => { const e = [this.squad('at', 1, 38, 36), this.squad('at', 1, 10, 36), this.squad('mgun', 1, 24, 40), [this.put('tank', 1, 60, 26, Math.PI * .8), this.put('tank', 1, 64, 6, Math.PI), this.put('ifv', 1, -6, 42, -Math.PI / 2)]]; this.go(e.slice(0, 3), 'amove', 24, 12); this.go(e[3].slice(0, 2), 'amove', 34, 8); this.go(e[3].slice(2), 'amove', 0, 16); }); this.when(11.5, () => { cars.forEach((u, i) => { if (!u.dead) this.go([u], 'amove', 36 - i * 9, i & 1 ? 7 : -6); }); this.go([this.w.units.filter((u) => u.p === 0 && u.d.cls === 'inf' && !u.inside)], 'amove', 24, 14); });
    this.when(19, () => { const h = [-9, 9].map((q) => this.put('cas', 0, -140, 10 + q)); this.line(h, 'amove', 40); }); return [[-14, 0], [32, 6]];
  }
  // house by house
  village() {
    const w = this.w, h = this.houses(this.o.x, this.o.z, 40).sort((a, b) => a.x * this.o.d[0] + a.z * this.o.d[1] - b.x * this.o.d[0] - b.z * this.o.d[1]); for (const b of h.slice(-4)) for (const u of this.squad('rifle', 1, 12, 0)) if (!w.tryEnter(u, b)) w.remove(u); this.squad('at', 1, 6, 12); this.squad('mgun', 1, 2, -14); this.squad('rifle', 1, 8, -2); this.put('ifv', 1, 24, 8, Math.PI); this.put('tank', 1, 30, -10, Math.PI); this.wreck('jeep', 1, -8, 8, 2); this.wreck('ifv', 0, -20, -12, .4);
    const inf = [-22, -8, 8, 22].map((s) => this.squad('rifle', 0, -26 - (s & 7), s)), arm = [this.put('tank', 0, -38, -16), this.put('ifv', 0, -42, 2), this.put('tank', 0, -38, 18), this.put('heavy', 0, -54, -6)]; this.rain(.4, 20, 1.25, 10, 0, 27, 0); this.rain(3, 8, 2.4, -14, 0, 22, 1);
    this.when(1, () => { inf.forEach((l, i) => this.go([l], 'amove', -4, -20 + i * 13)); this.line(arm, 'amove', -12); }); this.when(13, () => { inf.forEach((l, i) => this.go([l], 'amove', 20, -18 + i * 12)); this.line(arm, 'amove', 8); }); this.when(12, () => { const a = [-12, 12].map((s) => this.put('heli', 0, -90, s)); this.line(a, 'amove', 4); }); return [[-14, 0], [4, 0]];
  }
  // two companies meet in the open
  tanks() {
    const side = (p) => { const k = p ? 1 : -1, l = [-30, -15, 0, 15, 30].map((s, i) => this.put(i === 2 ? 'heavy' : i & 1 ? 'tank' : p ? 'tank' : 'ifv', p, k * (44 + (i & 1) * 9), s, p ? Math.PI : 0)); return { l, m: [-16, 0, 16].map((s) => this.squad('rifle', p, k * 54, s)) }; }, A = side(0), B = side(1); this.wreck('tank', 1, 8, -20, 2.4); this.wreck('ifv', 0, -12, 18, .5); this.when(.4, () => { this.line(A.l, 'amove', 2); this.line(B.l, 'amove', -2); A.m.forEach((l, i) => this.go([l], 'amove', -10, -16 + i * 16)); B.m.forEach((l, i) => this.go([l], 'amove', 10, -16 + i * 16)); });
    this.rain(3, 14, 1.5, 12, 0, 28, 0); this.rain(4, 11, 1.8, -14, 4, 24, 1); this.when(8, () => { const a = [-9, 9].map((s) => this.put('cas', 0, -140, s)); this.line(a, 'amove', 24); }); this.when(14, () => { this.line(A.l, 'amove', 40); const a = [-14, 14].map((s) => this.put('heli', 1, 110, s, Math.PI)); this.line(a, 'amove', -6); }); return [[-8, -3], [8, 3]];
  }
  // frigates and fast boats in open water
  sea() {
    const A = [this.put('frigate', 0, -44, -10), this.put('cruiser', 0, -58, 12), this.put('boat', 0, -36, 24), this.put('boat', 0, -30, -26)], B = [this.put('frigate', 1, 48, 8, Math.PI), this.put('boat', 1, 40, -20, Math.PI), this.put('boat', 1, 44, 28, Math.PI), this.put('frigate', 1, 60, -14, Math.PI)]; this.when(.5, () => { this.line(A, 'amove', 2); this.line(B, 'amove', -2); }); this.when(10, () => { const a = [-9, 9].map((s) => this.put('heli', 0, -100, s)); this.go(a, 'amove', 20); }); return [[-14, 0], [12, 0]];
  }
  // by night: helicopters set down a company under fire
  landing() {
    const w = this.w, E = [this.squad('rifle', 1, 34, -10), this.squad('mgun', 1, 28, 10), this.squad('rifle', 1, 38, 14), [this.put('spaa', 1, 44, 0, Math.PI), this.put('ifv', 1, 40, -20, Math.PI)]]; const c = [-14, 0, 14].map((s, i) => { const l = this.put('lift', 0, -104 - i * 9, s); this.ride(this.squad('rifle', 0, -60, s), l); return l; }), g = [-24, 24].map((s) => this.put('heli', 0, -92, s)); this.when(.1, () => { this.go(g, 'amove', 20); for (const [i, u] of c.entries()) { const [x, z] = this.at(-10 - i * 3, -14 + i * 14); w.command(0, [u.id], { t: 'unload', x, z }); } });
    this.wreck('truck', 1, 22, -4, 1); this.rain(2, 14, 1.4, 34, 0, 22, 0); this.rain(6, 7, 2.2, -4, 0, 20, 1); this.when(14, () => { this.go([w.units.filter((u) => u.p === 0 && u.d.cls === 'inf' && !u.inside)], 'amove', 34); this.go(E, 'amove', 0); for (const u of c) if (!u.dead) this.go([u], 'move', -120, -40); }); return [[-14, 0], [10, 0]];
  }
  // ---------- running ----------
  // clears the stage and sets the next piece
  next() {
    const w = this.w; for (const u of w.units.slice()) w.remove(u); for (const b of w.blds) { if (b.d.neutral && b.p >= 0) { b.inside.length = 0; b.p = -1; } b.fire = 0; } w.projs.length = w.delayed.length = w.events.length = 0; this.beats = []; this.t = this.acc = 0; this.i = (this.i + 1) % this.list.length; this.o = this.list[this.i]; this.drift = this.o.run(); this.beats.sort((a, b) => a[0] - b[0]);
  }
  get over() { return this.t >= this.o.length; }
  // e: what takes the events of the rules
  step(dt, e) { this.t += dt; this.acc += dt; for (let n = 0; this.acc >= DT; n++) { this.acc -= DT; if (n > 4) { this.acc = 0; break; } while (this.beats.length && this.beats[0][0] <= this.t) this.beats.shift()[1](); this.w.step(); e(this.w.events.splice(0)); } return this.acc / DT; }
  // where the view is
  get view() { const [a, b] = this.drift, k = Math.min(1, this.t / this.o.length), [x, z] = this.at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); return { x, z, y: this.w.h(this.o.x, this.o.z) }; }
}
