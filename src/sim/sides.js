// What makes a war of NATO's different from one of the Soviets', apart from the units themselves: see DOCTRINE and POWERS in data.js.
// Methods of World, kept in a file of their own.
import { sin, cos } from './dm.js';
import { UNITS, POWERS, DOCTRINE, KEEP, unitDef, homeOf } from './data.js';
import { N } from './map.js';
import { cellOf, lineOf, flying } from './world.js';

export const sides = {
  // ---------- the professionals ----------
  // while the school of their side stands, every so many-th crew that comes out of training (`every`) is a veteran from the first day. With all of them NATO won about 3 of 4 long battles between teams; with half of them 16 of 30
  schooled(p, l) { const D = DOCTRINE[p.faction]; if (!D.school || !p.count[D.school]) return; p.taught = (p.taught || 0) + 1; if (p.taught % D.every) return; for (const u of l) if (u.d.w.length && !u.rank) { u.rank = 1; u.xp = u.d.cost * 3 * D.learn + 1; } },
  // A gun that shells something a player with such a radar can see is seen itself for a while. e: the gun, t: where its shell goes
  trace(e, t) {
    if (!(e.p >= 0) || e.traced > this.time) return; const c = cellOf(t.z) * N + cellOf(t.x); let l = false;
    for (const p of this.players) { const s = DOCTRINE[p.faction].trace; if (!s || !p.alive || !this.enemy(p.id, e.p) || !p.count.radar || !p.vis[c] || !this.powered(p)) continue; p.reveals.push({ x: e.x, z: e.z, r: 9, until: this.time + s }); l = true; } if (l) e.traced = this.time + 3;
  },
  // ---------- the masses ----------
  // a hall that goes on making the same thing gets quicker at it
  pace(p, type) { const D = DOCTRINE[p.faction], l = UNITS[type] && p.line?.[lineOf(type)]; return D.line && l && l.type === type ? 1 + D.line * Math.min(D.most, l.n) : 1; },
  inLine(p, type) { const t = lineOf(type), l = p.line[t]; if (l && l.type === type) l.n++; else p.line[t] = { type, n: 1 }; },
  // what the state sends to a depot every second; more depots than the plan knows of share the same amount
  // the share of everything earned that goes to the troops in the field: a great army and a full bank do not go together
  upkeep(p) { let v = 0; for (const u of this.units) if (u.p === p.id && u.d.w.length && !u.guest) v += u.d.cost; /* a man has his share of the price of his squad */ return Math.min(KEEP.most, Math.max(0, v - KEEP.free) / KEEP.per); },
  earn(p, v) { v *= p.income * (1 - (p.keep || 0)); p.credits += v; p.stats.earned += v; },
  quota(p) { const D = DOCTRINE[p.faction], n = p.count.depot || 0; return D.quota && n ? D.quota * Math.min(1, D.depots / n) : 0; },
  // ---------- the people next door ----------
  // The place of his own that is closest to a point: something he has built, or a strongpoint that he or an ally holds. Walls and wire are no place to gather
  homeAt(p, x, z) {
    let b = null, bd = POWERS.guard.near; for (const q of this.blds) if (q.p === p.id && q.build >= 1 && !q.d.minor) { const d = this.distTo({ x, z }, q); if (d < bd) { bd = d; b = q; } }
    for (const o of this.points) if (this.players[o.p]?.team === p.team) { const d = Math.sqrt((o.x - x) * (o.x - x) + (o.z - z) * (o.z - z)); if (d < bd) { bd = d; b = o; } } return b;
  },
  // They come out of the door of that building, or up to the flag. If it has fallen meanwhile, they stay at home
  volunteers(p, type, x, z) { const b = p.alive && this.homeAt(p, x, z); if (!b) return; const o = b.d ? this.door(b, 2) : b, c = this.freeNear(o.x, o.z, type), l = this.addSquad(type, p.id, c.x, c.z); this.command(p.id, l.map((u) => u.id), { t: 'amove', x, z }); this.ev('unit', { e: l[0], p: p.id }); },
  // the squads ride, each on a vehicle, and get off at the place they were sent to
  echelon(p, x, z) { const P = POWERS.echelon; P.armour.forEach((k, i) => this.later(1.5 + i * 2.2, 'reserve', p.id, k, x, z, i < P.men ? 'rifle' : '')); for (let i = P.armour.length; i < P.men; i++) this.later(1.5 + i * 2, 'reserve', p.id, 'rifle', x, z); },
  reserve(p, type, x, z, men) {
    const l = this.blds.filter((b) => b.p === p.id && b.build >= 1), f = homeOf(type), b = l.find((q) => q.id === p.primary[f]) || l.find((q) => q.type === f) || l.find((q) => q.type === 'hq'); if (!b) return;
    const o = this.door(b, 2), c = this.freeNear(o.x, o.z, type), us = unitDef(type, p.faction).squad ? this.addSquad(type, p.id, c.x, c.z) : [this.addUnit(type, p.id, c.x, c.z)]; const m = men ? this.addSquad(men, p.id, c.x, c.z) : [], left = m.filter((u) => !this.board(u, us[0])); us[0].climbT = 0;
    this.command(p.id, [...us, ...left].map((u) => u.id), { t: 'amove', x, z }); if (left.length < m.length) this.command(p.id, [us[0].id], { t: 'unload', x, z, queue: true }); this.ev('unit', { e: us[0], p: p.id }); if (m.length) this.ev('unit', { e: m[0], p: p.id });
  },
};
