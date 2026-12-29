// How a match begins: nobody finds a finished base. The first troops come down the road, over a beach or under parachutes, the command
// vehicle opens up where the Command HQ is to stand, and only then do the players (and the computer) take over, all at the same moment.
// The soldiers ride on the tank and in the carrier, and get off when it has parked. Only from aeroplanes everybody jumps on his own.
// Everything here belongs to the rules, so every computer in a match sees the same. Methods of World, kept in a file of their own.
import { sin, cos, atan2, hyp } from './dm.js';
import { N, HALF } from './map.js';
import { UNITS, unitDef } from './data.js';
import { cellOf, cellPos } from './world.js'; import { ranks } from './lines.js';

export const LASTS = { sea: 29, road: 20, air: 17 }; // the longest it may take, in seconds. The orders become the players' at the same moment for all of them
const FIRST = [['tank', -6, 15], ['ifv', 4, 15], ['rifle', -7, 22], ['rifle', 5, 22]]; // who comes along, and where each stands when it begins
const at = (path, d) => { let i = 0; for (; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], l = hyp(b.x - a.x, b.z - a.z); if (d <= l || i === path.length - 2) { const k = Math.min(1, l ? d / l : 0); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, hd: atan2(b.x - a.x, b.z - a.z) }; } d -= l; } return { ...path[0], hd: 0 }; };

export const arriving = {
  arrivals() {
    const want = this.cfg.map?.arrive || 'road'; this.go = LASTS[want]; this.camp = this.players.map((p) => { const c = { way: want, mcv: 0, men: [], out: [] }; p.reveals.push({ x: p.start.x, z: p.start.z, r: 58, until: this.go + 1 }); return c; });
    for (const p of this.players) { const c = this.camp[p.id]; if (want === 'sea' && !this.bySea(p, c)) c.way = 'road'; if (c.way === 'road' && !this.byRoad(p, c)) c.way = 'air'; if (c.way === 'air') this.byAir(p, c); }
  },
  // one more for the camp. to: where it goes once it has arrived; without one it is the command vehicle
  comes(p, c, type, x, z, hd, to, extra) { const u = this.addUnit(type, p.id, x, z, { hd, phd: hd, tur: hd, ptur: hd, ...(UNITS[type].top ? { top: hd, ptop: hd } : null), ...extra }); if (to) c.men.push([u.id, to.x, to.z, 0]); else c.mcv = u.id; return u; },
  places(p) { return FIRST.map(([t, x, z]) => ({ t, ...this.freeNear(p.start.x + x, p.start.z + z, t) })); },
  // in loose ranks, as addSquad does it
  inFile(i) { const [e, b] = ranks(i + 1)[i]; return [e, b - 3.6]; },

  // a squad on or in the vehicle that brings it. T: where its men stand when it begins
  mounts(p, c, car, T) { const n = Math.min(unitDef('rifle', p.faction).squad || 1, this.room(car)); let sq = 0; for (let i = 0; i < n; i++) { const [a, b] = this.inFile(i), u = this.comes(p, c, 'rifle', car.x, car.z, car.hd, { x: T.x + a, z: T.z + b }); this.join(u, sq ||= u.id); this.board(u, car); } car.climbT = 0; },

  // ---------- by road ----------
  byRoad(p, c) {
    const s = p.start, L = HALF - 14, home = this.lands?.[cellOf(s.z) * N + cellOf(s.x)], l = [];
    for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, x = s.x + cos(a) * 74, z = s.z + sin(a) * 74; if (Math.abs(x) > L || Math.abs(z) > L) continue; const k = cellOf(z) * N + cellOf(x); if (!this.passable(k, false) || this.lands && this.lands[k] !== home) continue; let foe = 1e9, road = 0; for (const o of this.players) if (o !== p) foe = Math.min(foe, hyp(o.start.x - x, o.start.z - z)); for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) if (this.map.roadCell[k + j * N + q]) road = 1; l.push({ x: cellPos(cellOf(x)), z: cellPos(cellOf(z)), v: road * 90 + Math.min(foe, 400) * .2 }); }
    l.sort((a, b) => b.v - a.v || a.x - b.x || a.z - b.z); let path = null;
    for (const q of l.slice(0, 8)) { const u = this.addUnit('mcv', p.id, q.x, q.z); u.gx = s.x; u.gz = s.z; this.solvePath(u); const w = u.path; this.remove(u); if (!w) continue; const e = [{ x: q.x, z: q.z }, ...w]; let len = 0; for (let i = 1; i < e.length; i++) len += hyp(e[i].x - e[i - 1].x, e[i].z - e[i - 1].z); if (len < 112 && hyp(w[w.length - 1].x - s.x, w[w.length - 1].z - s.z) < 6) { path = e; break; } }
    if (!path) return false; const T = this.places(p), put = (type, d, to, side = 0) => { const q = at(path, d), f = this.freeNear(q.x + cos(q.hd) * side, q.z - sin(q.hd) * side, type, 5); return this.comes(p, c, type, f.x, f.z, q.hd, to, { spd: UNITS[type].speed * .7 }); };
    const tank = put('tank', 32, T[0]); put('mcv', 16, null); const ifv = put('ifv', 1, T[1]); this.mounts(p, c, tank, T[2]); this.mounts(p, c, ifv, T[3]);
    return true;
  },

  // ---------- by sea ----------
  bySea(p, c) {
    const s = p.start, home = this.lands[cellOf(s.z) * N + cellOf(s.x)], l = []; for (const q of this.shore || []) { if (!this.wet[q.k] || this.block[q.l] || this.lands[q.l] !== home) continue; const d = hyp(q.lx - s.x, q.lz - s.z); if (d < 96) l.push([d, q]); }
    l.sort((a, b) => a[0] - b[0] || a[1].k - b[1].k); const two = []; // two beaches side by side, each with open water in front of it
    for (const [d, q] of l) { if (two.length > 1) break; if (two.length && hyp(two[0].q.x - q.x, two[0].q.z - q.z) < 13) continue; const a = atan2(q.lx - q.x, q.lz - q.z), most = Math.max(20, Math.min(62, (15.5 - d / 6.6) * 9)); let far = 0; for (let r = 4; r <= most; r += 3) { const x = q.x - sin(a) * r, z = q.z - cos(a) * r; if (Math.abs(x) > HALF - 8 || Math.abs(z) > HALF - 8 || !this.wet[cellOf(z) * N + cellOf(x)]) break; far = r; } if (far >= 18) two.push({ q, a, far }); }
    if (two.length < 2) return false; const T = this.places(p);
    two.forEach(({ q, a, far }, i) => {
      const x = q.x - sin(a) * far, z = q.z - cos(a) * far, b = this.addUnit('lander', p.id, x, z, { hd: a, phd: a, guest: 1, spd: 8 }); c.out.push([b.id, x, z, 0]); const load = (type, to) => { const u = this.comes(p, c, type, x, z, a, to); this.board(u, b); return u; };
      if (i) load('mcv', null); else [['tank', T[0], T[2]], ['ifv', T[1], T[3]]].forEach(([type, to, men]) => { const u = this.comes(p, c, type, x, z, a, to); this.mounts(p, c, u, men); this.board(u, b); });
      this.setOrder(b, { t: 'unload', x: q.lx, z: q.lz });
    }); return true;
  },

  // ---------- by parachute ----------
  byAir(p, c) {
    const s = p.start, a = atan2(-s.x, -s.z), T = this.places(p), q = this.freeNear(s.x + sin(a + 1.2) * 17, s.z + cos(a + 1.2) * 17, 'mcv'), n = unitDef('rifle', p.faction).squad || 1; this.ev('airlift', { p: p.id, x: s.x, z: s.z + 8, from: a });
    this.later(3.5, 'chute', p.id, 'mcv', q.x, q.z, a, 30); this.later(3.8, 'chute', p.id, 'tank', T[0].x, T[0].z, a, 36, T[0]); this.later(4.1, 'chute', p.id, 'ifv', T[1].x, T[1].z, a, 34, T[1]);
    for (const g of [0, 1]) { const sq = [0]; for (let i = 0; i < n; i++) { const [e, f] = this.inFile(i), to = { x: T[2 + g].x + e, z: T[2 + g].z + f }, o = this.freeNear(to.x + (i % 4 - 1.5) * 5, to.z + (i >> 2) * 6 - 2, 'rifle'); this.later(3.4 + i * .13 + g * .06, 'chute', p.id, 'rifle', o.x, o.z, a, 32 + i % 3 * 2, to, sq); } }
  },

  // ---------- until everybody is there ----------
  tickArrival() {
    // over as soon as every headquarters stands and everybody has got off, and at the latest when the time is up
    const over = this.time >= this.go || this.players.every((p) => !p.alive || this.blds.some((b) => b.p === p.id && b.type === 'hq' && b.build >= 1) && !this.camp[p.id].men.some((m) => this.ents.get(m[0])?.inside));
    if (over || this.tick % 4 === 0) for (const p of this.players) {
      const c = this.camp[p.id], s = p.start; if (!p.alive) continue;
      for (const m of c.men) { const u = this.ents.get(m[0]); if (!u || u.inside || u.drop > 0 || m[3]) continue; m[3] = 1; this.setOrder(u, { t: u.cargo?.length ? 'unload' : 'move', x: m[1], z: m[2] }); }
      this.leaves(c);
      const v = this.ents.get(c.mcv); if (!v || v.inside || v.drop > 0) continue; const d = hyp(v.x - s.x, v.z - s.z); if (d < 1.6 || d < 9 && v.order.t === 'idle' && c.told) { this.opens(p, v); continue; } if (!c.told || v.order.t === 'idle') { c.told = 1; this.setOrder(v, { t: 'move', x: s.x, z: s.z }); }
    }
    if (over) this.allThere();
  },
  // a ship that is empty goes back out to sea and is gone there
  leaves(c) { for (const o of c.out) { const b = this.ents.get(o[0]); if (b && !b.cargo.length && !o[3]) { o[3] = 1; this.setOrder(b, { t: 'move', x: o[1], z: o[2] }); this.later(12, 'gone', b.id); } } },
  // the command vehicle becomes the headquarters
  opens(p, v) { if (v) this.remove(v); const b = this.addBuilding('hq', p.id, cellOf(p.start.x) - 2, cellOf(p.start.z) - 2, !v); this.pushOut(b); this.camp[p.id].mcv = 0; return b; },
  // whoever has been held up on the way is simply there now: nobody may begin with less than the others
  allThere() {
    for (const p of this.players) { if (!p.alive) continue; const c = this.camp[p.id]; if (!this.blds.some((b) => b.p === p.id && b.type === 'hq')) this.opens(p, this.ents.get(c.mcv)); for (const [id, x, z] of c.men) { const u = this.ents.get(id); if (!u || !u.inside && !(u.drop > 0)) continue; /* on its way already */ const b = this.ents.get(u.inside); if (b) { b.cargo.splice(b.cargo.indexOf(id), 1); u.inside = 0; u.aboard = false; } else this.hashDel(u); const q = this.freeNear(x, z, u.type); u.drop = 0; u.x = u.px = q.x; u.z = u.pz = q.z; this.hashAdd(u); this.setOrder(u, { t: 'idle' }); u.hx = q.x; u.hz = q.z; } }
    for (const p of this.players) { this.leaves(this.camp[p.id]); p.reveals.length = 0; } this.go = this.time; this.camp = null; this.dirtyPlayers = true; this.ev('arrived', {});
  },
};
