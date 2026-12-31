// The computer player at sea and in the air: which ships and planes it builds, where the fleet goes, landings on other islands, air strikes.
// Methods of AI, kept in a file of their own.
import { hyp } from './dm.js';
import { UNITS, BUILDINGS, WEAPONS } from './data.js';
import { N, HALF } from './map.js';
import { cellOf } from './world.js';
const p_ = (a) => a.p.count._hangar; // one is being built
const val = (u) => u.d.cost * (.3 + .7 * u.hp / u.mhp);

export const admiral = {
  landOf(q) { const w = this.w; for (let r = 0; r < 6; r++) for (const [i, j] of [[0, r], [r, 0], [0, -r], [-r, 0]]) { const l = w.lands[(cellOf(q.z) + j) * N + cellOf(q.x) + i]; if (l) return l; } return 0; },
  // no enemy can be reached on foot
  get isle() { return this.isle_ ??= !!this.w.wide && this.enemies().every((e) => this.landOf(e.start) !== this.landOf(this.p.start)); },
  // water that touches this base and an enemy's: in a bay of its own a fleet would only cost money
  get fronts() { if (this.fronts_ !== undefined) return this.fronts_; const w = this.w, near = (s, R) => { const o = new Set(), X = cellOf(s.x), Z = cellOf(s.z); for (let z = Math.max(1, Z - R); z <= Math.min(N - 2, Z + R); z++) for (let x = Math.max(1, X - R); x <= Math.min(N - 2, X + R); x++) { const r = w.seas[z * N + x]; if (r && w.open[r]) o.add(r); } return o; }, mine = near(this.p.start, 30); return this.fronts_ = this.enemies().some((e) => [...near(e.start, 34)].some((r) => mine.has(r))); },
  // how much of the map is water that ships can use
  get sea() { if (this.sea_ !== undefined) return this.sea_; const w = this.w; let n = 0; for (const r of w.seas) if (w.open[r]) n++; return this.sea_ = n / N / N; },
  // How the money is shared out: ships, aircraft; the rest is for the ground. Between islands most of it swims or flies. Where one can also march the
  // land decides, so there the fleet starts small and grows with what the enemy sends by sea
  get shares() { if (this.isle) return { ship: .5, air: .3 }; const wet = this.w.navy && this.fronts; return { ship: wet ? Math.min(.36, .02 + this.sea * .35 + (this.seaV || 0) / 26000) : 0, air: Math.min(.30, .18 + (this.airV || 0) / 60000) }; },
  // the most enemy ships and aircraft seen at one time, in money; forgotten slowly
  watch() { let s = 0, a = 0; for (const u of this.enemySeen()) if (u.d.cls === 'ship') s += u.d.cost; else if (u.d.alt) a += u.d.cost; this.seaV = Math.max(s, (this.seaV || 0) * .985); this.airV = Math.max(a, (this.airV || 0) * .985); },
  // what stands and what is being made, by kind, and how far ships and aircraft are behind their share: 1 is nothing at all, 0 is enough
  force(mine) {
    const v = { ship: 0, air: 0, land: 0 }, add = (d, k) => { if (!d.harv && !d.deploy) v[d.cls === 'ship' ? 'ship' : d.alt ? 'air' : 'land'] += d.cost * k / (d.squad || 1); }; for (const u of mine) add(u.d, 1); for (const k of ['inf', 'veh', 'air', 'jet', 'ship']) for (const i of this.p.q[k]) if (UNITS[i.type]) add(UNITS[i.type], UNITS[i.type].squad || 1);
    const all = Math.max(v.ship + v.air + v.land, [6000, 9000, 12000, 14000][this.lv]), S = this.shares, lack = (k) => S[k] ? Math.max(0, 1 - v[k] / (all * S[k])) : 0; return { ...v, all, lack: { ship: lack('ship'), air: lack('air') } };
  },
  // Troops that cannot walk to anybody: enough to hold the island, and as many as the landing craft can take. More would only stand about
  landFull(mine) { if (!this.isle) return false; const home = this.landOf(this.p.start); let v = 0, n = 0; for (const u of mine) if (u.d.bay && !u.d.open) n++; else if ((u.d.cls === 'veh' || u.d.cls === 'inf') && !u.d.harv && !u.d.deploy && !u.inside && this.landOf(u) === home) v += u.d.cost / (u.d.squad || 1); return v > [4500, 5500, 6500, 8000][this.lv] + n * 6500; },
  // the next building that a fleet or an air force needs
  wantSea(c, T, safe) {
    const lv = this.lv, isle = this.isle, w = this.w, p = this.p; if (w.navy && this.fronts) { if (!c.yard && T > (isle ? [330, 210, 150, 120] : [800, 460, 340, 270])[lv]) return 'yard'; if (lv >= 2 && c.yard === 1 && isle && T > 420 && p.credits > 2600) return 'yard'; }
    // an airfield grows piece by piece: the runway at once, a hangar, and more of them when those are full
    if (lv >= 1 && c.airport) { if (!c.runway) return 'runway'; const h = c.hangar || 0; if (h < 1 || h < [0, 2, 3, 4][lv] && this.p.credits > 1500 + h * 500 && w.bays(this.p) < 1 && !p_(this)) return 'hangar'; }
    if (safe && lv >= 1 && c.radar && !c.airport && T > (isle ? [0, 380, 280, 230] : this.jets ? [0, 430, 330, 280] : [0, 660, 540, 460])[lv] && this.p.credits > (this.jets || isle ? 900 : 1600)) return 'airport'; return null;
  },
  buildSea(mine, F = this.force(mine)) {
    const w = this.w, p = this.p, c = p.count, q = p.q, lv = this.lv, n = (t) => mine.filter((u) => u.type === t).length + q.ship.concat(q.air, q.jet).filter((i) => i.type === t).length, make = (t, max, over = 1100) => n(t) < max && p.credits > over && w.canBuild(p, t) && w.startProd(p.id, t);
    // the kind of which there are fewest for its weight comes next
    const next = (o) => { let b = null, bs = 1e9; for (const t in o) { if (!(o[t] > 0) || !w.canBuild(p, t)) continue; const s = (n(t) + .5) / o[t]; if (s < bs) { bs = s; b = t; } } return b; };
    if (c.yard && q.ship.length < (c.yard > 1 && p.credits > 3000 ? 2 : 1)) {
      const foes = this.enemySeen().filter((u) => u.d.cls === 'ship'), big = foes.filter((u) => u.d.cost > 1400).length, subs = foes.filter((u) => u.d.dive).length;
      if (w.time > 200 && n('boat') + n('frigate') > (this.isle ? 0 : 1) && make('lander', this.isle ? [1, 2, 3, 4][lv] : this.sea > .1 && w.time > 560 ? [0, 1, 2, 2][lv] : 0, this.isle ? 700 : 2000)) return;
      if (F.lack.ship > 0 || p.credits > 5000 && F.ship < F.all * .55) { const t = next({ boat: n('boat') < 2 ? 4 : 2.6, frigate: lv ? 2.4 + subs * .8 : 1, sub: lv ? 1.6 + big * .5 : 0, cruiser: lv && p.credits > 800 ? 2.6 : 0 /* the best ship for the money */, sweep: lv && n('sweep') < 1 && F.ship > 5000 ? 1 : 0 }); if (t && p.credits > (F.lack.ship > .4 ? 450 : 1300)) w.startProd(p.id, t); }
    }
    if (c.airport && c.runway && c.hangar && q.jet.length < 1) {
      const air = this.enemyAir(), over = F.lack.air > .4 ? 500 : 1000, room = w.bays(p) - q.jet.length; if (this.own === 'stealth' && c.tech && room > 0 && !n('stealth') && make('stealth', [0, 1, 1, 1][lv], 700)) return; /* what only this army has comes before the interceptors, or they take every bay */ if (air && make('fighter', 2 + Math.min(3, Math.floor((this.airV || 0) / 3000)), 600) || room < 1) return; if (this.own === 'stealth' && c.tech && make('stealth', [0, 1, 1, 2][lv], 1600)) return;
      if (F.lack.air > 0 || p.credits > 4000) { const t = next({ cas: 2, bomber: lv ? 1.5 : 0, fighter: .8 }); if (t && p.credits > over) w.startProd(p.id, t); }
    }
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
    const w = this.w; const A = this.inv?.at; if (A) { const q = hyp(A.x - A.lx, A.z - A.lz) || 1; return w.freeNear(A.x + (A.x - A.lx) / q * 34, A.z + (A.z - A.lz) / q * 34, 'frigate', 30, false); } /* troops are on their way: the ships go ahead and clear the beach */ const seen = this.enemySeen().filter((u) => u.d.cls === 'ship').sort((a, b) => hyp(a.x - from.x, a.z - from.z) - hyp(b.x - from.x, b.z - from.z))[0]; if (seen) return { x: seen.x, z: seen.z }; const k = this.known(), y = k.find((b) => b.type === 'yard'); if (y) return w.freeNear(y.x, y.z, 'cruiser', 14, false); const e = this.enemies()[0]; if (!e) return null; const s = w.freeNear(e.start.x, e.start.z, 'cruiser', 45, false); return s;
  },
  fleetOps(mine) {
    const w = this.w, T = w.time, ships = mine.filter((u) => u.d.cls === 'ship' && u.d.w.length && !u.d.carry && !u.d.lays); if (!ships.length) return; const yard = this.blds.find((b) => b.type === 'yard'), home = yard || this.p.start;
    // whoever comes near the yard or the base from the sea is met by everything afloat
    const near = this.enemySeen().filter((u) => u.d.cls === 'ship' && (hyp(u.x - home.x, u.z - home.z) < 110 || hyp(u.x - this.p.start.x, u.z - this.p.start.z) < 130)); if (near.length) { const t = near[0], free = ships.filter((u) => u.order.t === 'idle' && !u.tgt); if (free.length) this.cmd(free, { t: 'amove', x: t.x, z: t.z }); return; }
    if (this.lv >= 1) for (const u of ships) if (yard && u.hp < u.mhp * .35 && !u.back && hyp(u.x - yard.x, u.z - yard.z) > 26) { u.back = 1; const c = w.freeNear(yard.x, yard.z, u.type, 20); this.cmd([u], { t: 'move', x: c.x, z: c.z }); } else if (u.back && u.hp > u.mhp * .9) u.back = 0;
    const pool = ships.filter((u) => !u.back), v = pool.reduce((a, u) => a + val(u), 0); if (this.fleetOut) { const idle = pool.filter((u) => u.order.t === 'idle' && !u.tgt); if (v < this.fleetOut * .3) { this.fleetOut = 0; this.fleetT = T + 60; if (yard) { const c = w.freeNear(yard.x, yard.z, 'cruiser', 20); this.cmd(pool, { t: 'move', x: c.x, z: c.z }); } } else if (idle.length > pool.length * .4) { const g = this.seaGoal(idle[0]); if (g && hyp(g.x - idle[0].x, g.z - idle[0].z) > 24) this.cmd(idle, { t: 'amove', x: g.x, z: g.z }); } return; }
    if (T > (this.fleetT || this.c.first + 60) && v > [2200, 3600, 5000, 6200][this.lv] * (this.isle ? 1 : .6) || this.inv?.st === 'go' && v > 1500) { this.fleetOut = v; const g = this.seaGoal(pool[0]); if (g) this.cmd(pool, { t: 'amove', x: g.x, z: g.z }); }
  },
  // Where to go ashore for this target: near it but not under its guns, with room for tanks behind the beach, and not at the far end of the map
  beachFor(c, to, land) {
    const w = this.w, R = w.shoals[cellOf(c.z) * N + cellOf(c.x)], guns = this.lv ? this.known().filter((k) => BUILDINGS[k.type].wp.length) : []; let b = null, bs = 1e9;
    for (const s of w.shore) { if (w.shoals[s.k] !== R || !w.wet[s.k] || w.block[s.l] || w.lands[s.l] !== land) continue; let v = Math.abs(hyp(s.lx - to.x, s.lz - to.z) - 40) * .5 + hyp(s.x - c.x, s.z - c.z) * .05 + w.rnd() * 5; if (v >= bs) continue; for (const g of guns) { const d = hyp(g.x - s.lx, g.z - s.lz); if (d < 60) v += (60 - d) * .45; } if (v >= bs) continue; let room = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const k = s.l + j * N + i; if (k > 0 && k < N * N && w.passable(k, false)) room++; } v += Math.max(0, 45 - room) * .8; if (v < bs) { bs = v; b = s; } }
    return b;
  },
  // Landings: load, let the warships clear the way, go ashore together, and from there on it is an ordinary attack. On maps where the enemy lives on another
  // island it is the only way to him; elsewhere a second front behind his back
  invade(mine, pool) {
    const w = this.w, T = w.time, I = this.inv, lv = this.lv, isle = this.isle; const at = (l) => l.map((i) => w.ents.get(i)).filter(Boolean);
    if (!I) {
      for (const u of mine) if (u.d.bay && u.cargo.length && u.order.t === 'idle' && u.id !== this.raid?.car) this.cmd([u], { t: 'unload' }); // an attempt that came to nothing: off they get, wherever that is
      if (T < (this.invT ??= (isle ? [420, 320, 250, 200] : [900, 620, 480, 400])[lv]) || this.threat && T - this.threat.t < 12) return; const all = mine.filter((u) => u.d.bay && !u.d.open), ships = all.filter((u) => !u.cargo.length && u.order.t === 'idle' && u.hp > u.mhp * .5); if (!ships.length) return;
      const hold = (isle ? [2500, 4000, 5000, 6000][lv] : [2000, 2500, 3000, 3500][lv]) * (this.press && isle ? .5 : 1); /* a much weaker enemy is not going to land here */ if (isle && lv > 1 && T < 900 && mine.reduce((a, u) => a + (u.d.cls === 'ship' && u.d.w.length && !u.d.bay && !u.d.lays ? val(u) : 0), 0) < 4500) return; /* first the sea, then the shore */
      const veh = pool.filter((u) => u.d.cls === 'veh' && !u.d.aid && u.order.t === 'idle' && u.hp > u.mhp * .6).sort((a, b) => b.d.cost - a.d.cost), men = pool.filter((u) => u.d.cls === 'inf' && u.order.t === 'idle' && u.type !== 'mortar'); let left = 0; while (veh.length && left < hold) left += val(veh.pop()); /* somebody stays at home */
      // together: one craft alone is lost, so the others are waited for, and for enough troops to fill them
      const n = Math.min(ships.length, Math.floor((veh.length * 4 + Math.min(men.length, veh.length * 4 + 16)) / 14)), least = Math.min(2, all.length < 2 && T - (this.invT + 200) > 0 ? 1 : lv ? 2 : 1); if (n < least || n < all.length && T - (this.invW ||= T) < 60) return; this.invW = 0;
      for (const e of this.enemies()) {
        const land = this.landOf(e.start), soft = this.known().filter((k) => !BUILDINGS[k.type].wp.length && !BUILDINGS[k.type].slots && k.p === e.id && this.landOf(k) === land), to = soft.length && w.rnd() < .7 ? soft[Math.floor(w.rnd() * soft.length)] : e.start, b = this.beachFor(ships[0], to, land); if (!b) continue;
        const ids = []; for (let i = 0; i < n; i++) { let room = 16; const g = []; while (veh.length && room >= (men.length > 3 ? 8 : 4)) { g.push(veh.shift()); room -= 4; } while (men.length && room > 0) { g.push(men.shift()); room--; } while (veh.length && room >= 4) { g.push(veh.shift()); room -= 4; } if (!g.length) break; this.cmd(g, { t: 'enter', id: ships[i].id }); ids.push(...g.map((u) => u.id)); }
        this.inv = { st: 'load', t: T, ships: ships.slice(0, n).map((u) => u.id), ids, at: { x: b.x, z: b.z, lx: b.lx, lz: b.lz }, to: { x: to.x, z: to.z, id: to.type ? to.id : 0 } }; return;
      }
      return;
    }
    const ships = at(I.ships), men = at(I.ids), end = (wait) => { const over = men.filter((u) => !u.inside && hyp(u.x - I.at.lx, u.z - I.at.lz) < 90); if (over.length) this.squads.push(this.mk(over, 'main', I.to, over[0].x, over[0].z)); this.inv = null; this.invT = T + wait; };
    if (!ships.length) return end(40); const war = mine.filter((u) => u.d.cls === 'ship' && u.d.w.length && !u.d.carry && !u.d.lays && !u.back), off = hyp(I.at.x - I.at.lx, I.at.z - I.at.lz) || 1, send = (l, x, z) => { /* off the coast, where their guns reach the beach and the guns on land do not reach them */ const c = w.freeNear(x + (I.at.x - I.at.lx) / off * 34, z + (I.at.z - I.at.lz) / off * 34, 'frigate', 30, false); this.cmd(l, { t: 'amove', x: c.x, z: c.z }); };
    if (I.st === 'load') { if (men.every((u) => u.inside) || T - I.t > 75) { const full = ships.filter((s) => s.cargo.length); if (!full.length) return end(30); I.st = 'go'; I.t = T; I.ships = full.map((s) => s.id); this.fleetOut ||= 1; if (war.length) send(war, I.at.x, I.at.z); } return; }
    // the craft put to sea when the first warships are there, or when waiting any longer makes no sense
    if (I.st === 'go') { if (war.length && T - I.t < [20, 50, 80, 80][lv] && war.filter((u) => hyp(u.x - I.at.x, u.z - I.at.z) < 75).length < Math.min(2, war.length)) return; I.st = 'sea'; I.t = T; const dx = I.at.lx - I.at.x, dz = I.at.lz - I.at.z, l = hyp(dx, dz) || 1; ships.forEach((s, i) => { const o = (i - (ships.length - 1) / 2) * 13; this.cmd([s], { t: 'unload', x: Math.max(8 - HALF, Math.min(HALF - 8, I.at.lx - dz / l * o)), z: Math.max(8 - HALF, Math.min(HALF - 8, I.at.lz + dx / l * o)) }); }); return; }
    if (I.st === 'sea' && (ships.every((s) => !s.cargo.length) || T - I.t > 150)) { const y = this.blds.find((b) => b.type === 'yard'); for (const s of ships) if (!s.cargo.length) { const c = w.freeNear(y?.x ?? this.p.start.x, y?.z ?? this.p.start.z, 'lander', 45); this.cmd([s], { t: 'move', x: c.x, z: c.z }); } end((isle ? [90, 50, 25, 12] : this.press ? [200, 120, 60, 40] : [240, 180, 120, 90])[lv]); }
  },
};
