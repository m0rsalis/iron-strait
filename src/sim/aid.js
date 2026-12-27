// Repair vehicles and ambulances. They drive up to who needs them, the men get out and work, and the vehicle waits until they are back aboard.
// Methods of World, kept in a file of their own.
import { hyp } from './dm.js';
import { DT, DOCTRINE } from './data.js';

// what a vehicle does for whom (d.aid). out: seconds the men need to get out, see: how far from its post it goes by itself, at: metres left between the two,
// rate: share of the full strength per second, cost: share of the price for a full repair, n and R: how many at once and how far around the first one
export const AID = { veh: { out: 1.8, see: 46, at: 6.5, rate: .026, cost: .25, n: 1, R: 0 }, inf: { out: 1.5, see: 46, at: 5, rate: .045, cost: .15, n: 3, R: 8 } };

export const helping = {
  // can this one be helped at all, and is it worth starting?
  needs(u, q, start) { return !!q && q !== u && !q.dead && q.kind === 'u' && q.d.cls === u.d.aid && !q.d.alt && !q.inside && q.p >= 0 && (q.p === u.p || !this.enemy(u.p, q.p)) && q.hp < q.mhp * (start ? .95 : 1) - (start ? 0 : .01) && !(q.aidT > this.time && q.aidBy !== u.id); },
  // the one to see to next: near the post, standing still, not under fire; the worst hit come first among those that are about as far
  patient(u) { const A = AID[u.d.aid]; let best = null, bs = 1e9; this.near(u.hx, u.hz, A.see, (q) => { if (q.moving || q.spd > 1 || this.time - (q.lastHit ?? -99) < 4 || !this.needs(u, q, 1)) return; const s = hyp(q.x - u.x, q.z - u.z) + q.hp / q.mhp * 24; if (s < bs || s === bs && q.id < best.id) { bs = s; best = q; } }); return best; },
  // true while the men are outside: the vehicle must not leave without them
  tickAid(u) {
    const A = AID[u.d.aid], o = u.order, p = this.players[u.p], q = u.aid ? this.ents.get(u.aid) : null, idle = o.t === 'idle' || o.t === 'guard'; u.crew ||= 0;
    if (q && this.needs(u, q) && (idle && hyp(q.x - u.hx, q.z - u.hz) < A.see + 12 || o.t === 'aid' && o.id === q.id)) {
      q.aidT = this.time + .5; q.aidBy = u.id; const d = hyp(q.x - u.x, q.z - u.z) - q.d.r - u.d.r;
      if (d < A.at + (u.crew ? 2 : 0)) {
        u.path = null; u.wantPath = false; if (u.spd > .5 && !u.crew) return false; u.tries = 0; u.crew = Math.min(1, u.crew + DT / A.out); if (u.crew < 1 || (this.tick + u.id) % 4) return true;
        const l = [q]; if (A.n > 1) this.near(q.x, q.z, A.R, (e) => { if (e !== q && !e.moving && this.needs(u, e)) l.push(e); }); l.sort((a, b) => (a !== q) - (b !== q) || a.id - b.id); // the same ones until they are well
        for (const e of l.slice(0, A.n)) { const h = Math.min(e.mhp - e.hp, e.mhp * A.rate * DT * 4), c = h / e.mhp * e.d.cost / (e.d.squad || 1) * A.cost * DOCTRINE[p.faction].mend; if (p.credits < c) break; p.credits -= c; e.hp = Math.min(e.mhp, e.hp + h); e.fix = this.time; if (e === q && this.tick % 3 === 0) this.ev('work', { e: u, q, x: q.x, z: q.z }); } return true;
      }
      if (!u.crew) { if (!u.path && !u.wantPath) { u.tries = (u.tries || 0) + 1; if (u.tries > 6 || u.nopath > 2) { u.tries = u.nopath = 0; u.aid = 0; u.aidW = this.time + 6; if (o.t === 'aid') this.nextOrder(u); return false; } const l = hyp(u.x - q.x, u.z - q.z) || 1, R = q.d.r + u.d.r + A.at * .75, c = this.freeNear(q.x + (u.x - q.x) / l * R, q.z + (u.z - q.z) / l * R, u.type, 8); this.requestPath(u, c.x, c.z); } return false; }
    }
    if (u.crew > 0) { u.crew = Math.max(0, u.crew - DT / A.out); return true; } // the men come back first
    const was = u.aid; u.aid = 0;
    if (o.t === 'aid') { const t = this.ents.get(o.id); if (this.needs(u, t)) u.aid = t.id; else this.nextOrder(u); }
    else if (idle && (was || (this.tick + u.id) % 10 === 0) && !u.wantPath && !(u.aidW > this.time)) { const t = this.patient(u); if (t) { u.aid = t.id; u.path = null; } else if (o.t === 'idle' && !u.path && hyp(u.x - u.hx, u.z - u.hz) > 10) this.requestPath(u, u.hx, u.hz); }
    return false;
  },
};
