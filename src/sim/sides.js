// What makes a war of NATO's different from one of the Soviets', apart from the units themselves: see DOCTRINE and POWERS in data.js.
// Methods of World, kept in a file of their own.
import { sin, cos } from './dm.js';
import { UNITS, POWERS, DOCTRINE, unitDef, homeOf } from './data.js';
import { N } from './map.js';
import { cellOf, tabOf, flying } from './world.js';

export const sides = {
  // ---------- the professionals ----------
  // crews that come out of training while the school of their side stands are veterans from the first day
  schooled(p, l) { const D = DOCTRINE[p.faction]; if (!D.school || !p.count[D.school]) return; for (const u of l) if (u.d.w.length && !u.rank) { u.rank = 1; u.xp = u.d.cost * 3 * D.learn + 1; } },
  // A gun that shells something a player with such a radar can see is seen itself for a while. e: the gun, t: where its shell goes
  trace(e, t) {
    if (!(e.p >= 0) || e.traced > this.time) return; const c = cellOf(t.z) * N + cellOf(t.x); let l = false;
    for (const p of this.players) { const s = DOCTRINE[p.faction].trace; if (!s || !p.alive || !this.enemy(p.id, e.p) || !p.count.radar || !p.vis[c] || !this.powered(p)) continue; p.reveals.push({ x: e.x, z: e.z, r: 9, until: this.time + s }); l = true; } if (l) e.traced = this.time + 3;
  },
  // what a guided bomb called to this place would hit: the nearest building or vehicle of the enemy that can be seen
  aim(pid, x, z) {
    let b = null, bd = POWERS.guided.r; const at = { x, z }, look = (e, d) => { if (d < bd && this.enemy(pid, e.p) && this.visible(pid, e)) { bd = d; b = e; } };
    for (const e of this.blds) if (e.p >= 0 && !e.d.minor) look(e, this.distTo(at, e)); if (b && bd <= 0) return b; this.near(x, z, POWERS.guided.r, (u, q) => { if (u.d.cls !== 'inf' && !flying(u) && !u.inside && !u.dive) look(u, Math.sqrt(q)); }); return b;
  },
  // ---------- the masses ----------
  // a hall that goes on making the same thing gets quicker at it
  pace(p, type) { const D = DOCTRINE[p.faction], l = UNITS[type] && p.line?.[tabOf(type)]; return D.line && l && l.type === type ? 1 + D.line * Math.min(D.most, l.n) : 1; },
  inLine(p, type) { const t = tabOf(type), l = p.line[t]; if (l && l.type === type) l.n++; else p.line[t] = { type, n: 1 }; },
  // what the state sends to a depot every second; more depots than the plan knows of share the same amount
  quota(p) { const D = DOCTRINE[p.faction], n = p.count.depot || 0; return D.quota && n ? D.quota * Math.min(1, D.depots / n) : 0; },
  barrage(pid, x, z) { const P = POWERS.barrage; for (let i = 0; i < P.n; i++) { const a = this.rnd() * 6.2832, r = Math.sqrt(this.rnd()) * (P.r - 3); this.later(3.4 + i * 10 / P.n + this.rnd() * .3, 'shell', pid, x + cos(a) * r, z + sin(a) * r); } },
  echelon(p, x, z) { const P = POWERS.echelon; let t = 1.5; for (const k of P.armour) { this.later(t, 'reserve', p.id, k, x, z); t += 2.2; } for (let i = 0; i < P.men; i++) this.later(1.5 + i * 2, 'reserve', p.id, 'rifle', x, z); },
  reserve(p, type, x, z) {
    const l = this.blds.filter((b) => b.p === p.id && b.build >= 1), f = homeOf(type), b = l.find((q) => q.id === p.primary[f]) || l.find((q) => q.type === f) || l.find((q) => q.type === 'hq'); if (!b) return;
    const o = this.door(b, 2), c = this.freeNear(o.x, o.z, type), us = unitDef(type, p.faction).squad ? this.addSquad(type, p.id, c.x, c.z) : [this.addUnit(type, p.id, c.x, c.z)]; this.command(p.id, us.map((u) => u.id), { t: 'amove', x, z }); this.ev('unit', { e: us[0], p: p.id });
  },
};
