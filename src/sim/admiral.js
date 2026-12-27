// The computer player at sea and in the air: which ships and planes it builds, where the fleet goes, landings on other islands, air strikes.
// Methods of AI, kept in a file of their own.
import { hyp } from './dm.js';
import { UNITS, BUILDINGS, WEAPONS } from './data.js';
import { N } from './map.js';
import { cellOf } from './world.js';
const p_ = (a) => a.p.count._hangar; // one is being built
const val = (u) => u.d.cost * (.3 + .7 * u.hp / u.mhp);

export const admiral = {
  landOf(q) { const w = this.w; for (let r = 0; r < 6; r++) for (const [i, j] of [[0, r], [r, 0], [0, -r], [-r, 0]]) { const l = w.lands[(cellOf(q.z) + j) * N + cellOf(q.x) + i]; if (l) return l; } return 0; },
  // no enemy can be reached on foot
  get isle() { return this.isle_ ??= !!this.w.wide && this.enemies().every((e) => this.landOf(e.start) !== this.landOf(this.p.start)); },
  // water that touches this base and an enemy's: in a bay of its own a fleet would only cost money
  get fronts() { if (this.fronts_ !== undefined) return this.fronts_; const w = this.w, near = (s, R) => { const o = new Set(), X = cellOf(s.x), Z = cellOf(s.z); for (let z = Math.max(1, Z - R); z <= Math.min(N - 2, Z + R); z++) for (let x = Math.max(1, X - R); x <= Math.min(N - 2, X + R); x++) { const r = w.seas[z * N + x]; if (r && w.open[r]) o.add(r); } return o; }, mine = near(this.p.start, 30); return this.fronts_ = this.enemies().some((e) => [...near(e.start, 34)].some((r) => mine.has(r))); },
  // the next building that a fleet or an air force needs
  wantSea(c, T, safe) {
    const lv = this.lv, isle = this.isle, w = this.w; if (w.navy && this.fronts && !c.yard && T > (isle ? [330, 210, 150, 120] : [800, 460, 340, 270])[lv]) return 'yard';
    // an airfield grows piece by piece: the runway at once, a hangar, and more of them when those are full
    if (lv >= 1 && c.airport) { if (!c.runway) return 'runway'; const h = c.hangar || 0; if (h < 1 || h < [0, 2, 3, 4][lv] && this.p.credits > 1500 + h * 500 && w.bays(this.p) < 1 && !p_(this)) return 'hangar'; }
    if (safe && lv >= 1 && c.radar && !c.airport && T > (this.jets ? [0, 430, 330, 280] : [0, 660, 540, 460])[lv] && this.p.credits > (this.jets ? 900 : 1600)) return 'airport'; return null;
  },
  buildSea(mine) {
    const w = this.w, p = this.p, c = p.count, q = p.q, lv = this.lv, n = (t) => mine.filter((u) => u.type === t).length + q.ship.concat(q.air).filter((i) => i.type === t).length, make = (t, max, over = 1100) => n(t) < max && p.credits > over && w.canBuild(p, t) && w.startProd(p.id, t);
    if (c.yard && !q.ship.length) { const foes = this.enemySeen().filter((u) => u.d.cls === 'ship').length, big = this.isle ? 1.6 : 1; if (this.isle && w.time > 200 && make('lander', [1, 1, 2, 3][lv], 900)) return; for (const [t, m] of [['boat', [1, 2, 2, 3]], ['sweep', [0, 1, 1, 1]], ['frigate', [0, 1, 2, 3]], ['sub', [0, 1, 2, 2]], ['cruiser', [0, 1, 1, 2]], ['boat', [2, 3, 3, 4]]]) if (make(t, Math.ceil(m[lv] * big) + (foes > 2 && t !== 'cruiser' ? 1 : 0), t === 'cruiser' ? 3200 : 1500)) break; }
    if (c.airport && c.runway && c.hangar && q.air.length < 1) { const air = this.enemyAir(); if (air && make('fighter', 2, 700)) return; if (this.own === 'stealth' && c.tech && make('stealth', [0, 1, 1, 2][lv], n('stealth') ? 1600 : 700)) return; if (make('cas', [0, 1, 2, 2][lv], 800)) return; if (make('bomber', [0, 1, 1, 2][lv], 1000)) return; make('fighter', 1, 1500); }
  },
  // planes: one task at a time, against what is worth it and not too well guarded
  strikes(mine) {
    const w = this.w, T = w.time; if (T < (this.airT0 || 0)) return; this.airT0 = T + [20, 12, 7, 4][this.lv]; const ready = mine.filter((u) => u.d.role && u.ph === 'dock' && u.ammo >= u.d.ammo && u.order.t === 'idle' && u.hp > u.mhp * .7); if (!ready.length) return; const seen = this.enemySeen(), known = this.known();
    const guard = (x, z) => known.filter((k) => BUILDINGS[k.type].wp.some((g) => WEAPONS[g].a) && hyp(k.x - x, k.z - z) < 55).length * 2 + seen.filter((u) => !u.d.alt && u.d.w.some((g) => WEAPONS[g].a && WEAPONS[g].prio === 'air') && hyp(u.x - x, u.z - z) < 50).length; let used = 0;
    for (const u of ready) {
      if (used > 1) break; if (u.order.t !== 'idle') continue; let best = null, bs = this.lv >= 2 ? 6 : 1; if (u.d.role === 'cap') { const t = seen.filter((e) => e.d.alt && e.alt > 3 && hyp(e.x - u.x, e.z - u.z) < 260)[0]; if (t) { this.cmd([u], { t: 'attack', id: t.id }); used++; } continue; }
      if (u.d.role === 'bomb') for (const k of known) { const d = BUILDINGS[k.type]; if (d.slots || d.neutral) continue; const s = ({ silo: 34, tech: 26, factory: 26, airport: 24, hangar: 28, runway: 20, yard: 24, howpit: 24, fuel: 26, radar: 18, power: 18, airfield: 18, gunfort: 16, vulcan: 6 }[k.type] || 8) - guard(k.x, k.z) * 5 + w.rnd() * 8; if (s > bs) { bs = s; best = { t: 'attack', id: k.id, x: k.x, z: k.z }; } }
      else for (const e of seen) { if (e.d.alt && e.alt > 3 || !w.canHit(u, e) || e.d.cls === 'inf') continue; const s = Math.min(2000, e.d.cost) * .012 + (e.d.harv ? 9 : 0) - guard(e.x, e.z) * 5 + w.rnd() * 6; if (s > bs) { bs = s; best = { t: 'amove', x: e.x, z: e.z }; } }
      if (best) { if (best.t === 'attack' && !w.ents.has(best.id)) best = { t: 'amove', x: best.x, z: best.z }; const own = mine.filter((q) => q.d.role === u.d.role).length, l = this.lv ? ready.filter((q) => q.d.role === u.d.role && q.order.t === 'idle').slice(0, 4) : [u]; if (l.length < Math.min(own, this.lv + 1) && T < (this.airWait ||= T + 45)) continue; /* the others are still loading */ this.airWait = 0; this.cmd(l, best); used++; }
    }
  },
  // where ships can hurt the enemy: his ships and yards that are known, else the water nearest to his base
  seaGoal(from) {
    const w = this.w, seen = this.enemySeen().filter((u) => u.d.cls === 'ship').sort((a, b) => hyp(a.x - from.x, a.z - from.z) - hyp(b.x - from.x, b.z - from.z))[0]; if (seen) return { x: seen.x, z: seen.z }; const k = this.known(), y = k.find((b) => b.type === 'yard'); if (y) return w.freeNear(y.x, y.z, 'cruiser', 14, false); const e = this.enemies()[0]; if (!e) return null; const s = w.freeNear(e.start.x, e.start.z, 'cruiser', 45, false); return s;
  },
  fleetOps(mine) {
    const w = this.w, T = w.time, ships = mine.filter((u) => u.d.cls === 'ship' && u.d.w.length && !u.d.carry && !u.d.lays); if (!ships.length) return; const yard = this.blds.find((b) => b.type === 'yard'), home = yard || this.p.start;
    // whoever comes near the yard or the base from the sea is met by everything afloat
    const near = this.enemySeen().filter((u) => u.d.cls === 'ship' && (hyp(u.x - home.x, u.z - home.z) < 110 || hyp(u.x - this.p.start.x, u.z - this.p.start.z) < 130)); if (near.length) { const t = near[0], free = ships.filter((u) => u.order.t === 'idle' && !u.tgt); if (free.length) this.cmd(free, { t: 'amove', x: t.x, z: t.z }); return; }
    if (this.lv >= 1) for (const u of ships) if (yard && u.hp < u.mhp * .35 && !u.back && hyp(u.x - yard.x, u.z - yard.z) > 26) { u.back = 1; const c = w.freeNear(yard.x, yard.z, u.type, 20); this.cmd([u], { t: 'move', x: c.x, z: c.z }); } else if (u.back && u.hp > u.mhp * .9) u.back = 0;
    const pool = ships.filter((u) => !u.back), v = pool.reduce((a, u) => a + val(u), 0); if (this.fleetOut) { const idle = pool.filter((u) => u.order.t === 'idle' && !u.tgt); if (v < this.fleetOut * .3) { this.fleetOut = 0; this.fleetT = T + 60; if (yard) { const c = w.freeNear(yard.x, yard.z, 'cruiser', 20); this.cmd(pool, { t: 'move', x: c.x, z: c.z }); } } else if (idle.length > pool.length * .4) { const g = this.seaGoal(idle[0]); if (g && hyp(g.x - idle[0].x, g.z - idle[0].z) > 24) this.cmd(idle, { t: 'amove', x: g.x, z: g.z }); } return; }
    if (T > (this.fleetT || this.c.first + 60) && v > [2200, 3600, 5000, 6200][this.lv] || this.inv?.st === 'go' && v > 1500) { this.fleetOut = v; const g = this.seaGoal(pool[0]); if (g) this.cmd(pool, { t: 'amove', x: g.x, z: g.z }); }
  },
  // Landings, on maps where the enemy lives on another island: load, wait for the fleet to clear the way, go ashore, and from there on it is an ordinary attack
  invade(mine, pool) {
    const w = this.w, T = w.time, I = this.inv; const at = (l) => l.map((i) => w.ents.get(i)).filter(Boolean);
    if (!I) {
      if (T < (this.invT ??= [420, 330, 260, 210][this.lv]) || this.threat && T - this.threat.t < 12) return; const ships = mine.filter((u) => u.d.bay && !u.cargo.length && u.order.t === 'idle' && u.hp > u.mhp * .5); if (!ships.length) return;
      const veh = pool.filter((u) => u.d.cls === 'veh' && u.order.t === 'idle' && u.hp > u.mhp * .6).sort((a, b) => b.d.cost - a.d.cost), men = pool.filter((u) => u.d.cls === 'inf' && u.order.t === 'idle' && u.type !== 'mortar'); const n = Math.min(ships.length, Math.floor(Math.max(veh.length / 2, (veh.length * 4 + men.length) / 14))); if (n < 1 || n < ships.length && T - (this.invW ||= T) < 90) return; this.invW = 0;
      const e = this.enemies()[0]; if (!e) return; const soft = this.known().filter((k) => !BUILDINGS[k.type].wp.length && w.players[k.p]?.id === e.id), to = soft.length && w.rnd() < .7 ? soft[Math.floor(w.rnd() * soft.length)] : e.start; const ids = []; for (let i = 0; i < n; i++) { let room = 16; const g = []; while (veh.length && room >= 8) { g.push(veh.shift()); room -= 4; } while (men.length && room > 0) { g.push(men.shift()); room--; } while (veh.length && room >= 4) { g.push(veh.shift()); room -= 4; } if (!g.length) break; this.cmd(g, { t: 'enter', id: ships[i].id }); ids.push(...g.map((u) => u.id)); }
      this.inv = { st: 'load', t: T, ships: ships.slice(0, n).map((u) => u.id), ids, to: { x: to.x, z: to.z, id: to.type ? to.id : 0 } }; return;
    }
    const ships = at(I.ships), men = at(I.ids), end = (wait) => { const out = men.filter((u) => !u.inside); if (out.length) { const land = this.landOf(this.p.start), over = out.filter((u) => this.landOf(u) !== land); if (over.length) this.squads.push(this.mk(over, 'main', I.to, over[0].x, over[0].z)); } this.inv = null; this.invT = T + wait; };
    if (!ships.length) return end(40); if (I.st === 'load') { if (men.every((u) => u.inside) || T - I.t > 70) { const full = ships.filter((s) => s.cargo.length); if (!full.length) return end(30); I.st = 'go'; I.t = T + (this.fleetOut || mine.filter((u) => u.d.cls === 'ship' && u.d.w.length && !u.d.carry).length > 1 ? 14 : 0); I.ships = full.map((s) => s.id); } return; }
    if (I.st === 'go' && T >= I.t) { I.st = 'sea'; I.t = T; ships.forEach((s, i) => { const o = (i - (ships.length - 1) / 2) * 34; this.cmd([s], { t: 'unload', x: Math.max(-250, Math.min(250, I.to.x + o * .7)), z: Math.max(-250, Math.min(250, I.to.z + o * .7)) }); }); return; }
    if (I.st === 'sea' && (ships.every((s) => !s.cargo.length) || T - I.t > 150)) { const y = this.blds.find((b) => b.type === 'yard'); for (const s of ships) if (!s.cargo.length) { const c = w.freeNear(y?.x ?? this.p.start.x, y?.z ?? this.p.start.z, 'lander', 45); this.cmd([s], { t: 'move', x: c.x, z: c.z }); } end([120, 80, 50, 30][this.lv]); }
  },
};
