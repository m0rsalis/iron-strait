// A squad that has lost men gets new ones: it goes to the nearest barracks, or to a carrier, and they join it one after the other. Each is paid for when he comes. Methods of World.
import { DT, away } from './data.js';
const hyp = (x, z) => Math.sqrt(x * x + z * z);
export const REFILL = { sec: 3.5 /* from one man to the next */, price: .9 /* of what he costs in a new squad */, reach: 17, car: 13 /* metres from the barracks, from a carrier */ };
export const refill = {
  // how many men are missing in the squad of u
  short(u) { return u.kind === 'u' && u.d.squad ? Math.max(0, u.d.squad - this.mates(u).length) : 0; },
  refillCost(u) { return Math.round(u.d.cost * REFILL.price); },
  // where the next men are to be had
  recruits(p, x, z) { let b = null, bd = 1e9; const look = (e) => { const d = hyp(e.x - x, e.z - z); if (d < bd) { bd = d; b = e; } }; for (const e of this.blds) if (e.p === p && e.type === 'barracks' && e.build >= 1) look(e); for (const e of this.units) if (e.p === p && e.type === 'apc' && !e.inside && !e.dead) look(e); return b; },
  refit(pid, us, give) {
    const seen = new Set(); for (const u of us) { const k = u.sq || u.id; if (seen.has(k) || !this.short(u)) continue; seen.add(k); const b = this.recruits(pid, u.x, u.z); if (!b) continue; for (const m of this.mates(u)) if (!m.inside) give(m, { t: 'refill', id: b.id, n: 0 }); }
  },
  tickRefill(u, o) {
    let b = this.ents.get(o.id); if (!b || b.p !== u.p || b.build < 1 || away(b)) { b = this.recruits(u.p, u.x, u.z); if (!b) return this.enough(u); o.id = b.id; } if (!this.short(u)) return this.enough(u);
    const near = b.kind === 'b' ? REFILL.reach : REFILL.car, d = hyp(u.x - b.x, u.z - b.z); if (d > near) { if (!u.path && !u.wantPath) { if (u.nopath > 2 || (o.tries = (o.tries || 0) + 1) > 14) { u.nopath = 0; return this.enough(u); } const c = b.kind === 'b' ? this.door(b, 9) : b; this.requestPath(u, c.x, c.z); } return; }
    if (o.at !== b.id) { o.at = b.id; u.path = null; } const L = this.mates(u); if (L.find((m) => m.order.t === 'refill' && m.order.at) !== u) return; // the first of them who is there does the asking
    if ((o.n += DT) < REFILL.sec) return; const p = this.players[u.p], cost = this.refillCost(u); o.wait = p.credits < cost || !this.hasRoom(p, u.type); if (o.wait) return; o.n = 0; p.credits -= cost; p.stats.spent += cost; p.stats.built++;
    const at = b.kind === 'b' ? this.door(b, 2) : { x: b.x, z: b.z }, c = this.freeNear(at.x, at.z, u.type), m = this.addUnit(u.type, u.p, c.x, c.z); if (!u.sq) this.join(u, u.id); this.join(m, u.sq); this.schooled(p, [m]); this.setOrder(m, { t: 'move', x: u.x + this.rnd() * 3 - 1.5, z: u.z + this.rnd() * 3 - 1.5 });
  },
  enough(u) { u.hx = u.x; u.hz = u.z; u.path = null; this.nextOrder(u); },
};
