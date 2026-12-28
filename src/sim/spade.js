// Soldiers dig in where they stand: every man a hole of his own, deep enough to hide in and to shoot from. It costs nothing but the time it takes.
// A hole is not a building: nobody has to shoot it to pieces, tanks roll over it, and whoever finds an empty one may use it. Methods of World.
//   this.holes: id -> { id, x, z, a: where it looks, k: how far it is dug (0.5, 1), u: who is in it, t: when it was last used }.   u.hole: the one he is in
import { atan2 } from './dm.js';
import { DT } from './data.js';
import { HALF, N } from './map.js';
import { cellOf } from './world.js';
const hyp = (x, z) => Math.sqrt(x * x + z * z);
export const SPADE = { time: 8, half: 4, gap: 3.2, near: 4.5, most: 160 }; // seconds for a whole hole, after how many the half of it is some cover, metres between two of them, how far a man goes to one that is there already, and how many a map keeps before the oldest empty ones fall in
export const spade = {
  digIn(pid, us, give) {
    const p = this.players[pid], men = us.filter((u) => u.d.cls === 'inf' && !(u.alt > 0) && !u.inside && !this.dug(u)); if (!men.length) return; const by = new Map(), at = []; for (const u of men) { const k = u.sq || -u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); } for (const u of this.units) if (u.order.t === 'dig' && !men.includes(u)) at.push(u.order);
    for (const g of by.values()) {
      let x = 0, z = 0; for (const u of g) { x += u.x; z += u.z; } x /= g.length; z /= g.length; let foe = null, fd = 90; for (const e of this.units) if (this.enemy(pid, e.p) && !(e.alt > 3) && this.visible(pid, e)) { const d = hyp(e.x - x, e.z - z); if (d < fd) { fd = d; foe = e; } }
      const a = foe ? atan2(foe.x - x, foe.z - z) : atan2(x - p.start.x, z - p.start.z); // towards whoever is in sight, or away from home
      for (const u of g) {
        let h = null, hd = SPADE.near; for (const q of this.holes.values()) { const d = hyp(q.x - u.x, q.z - u.z); if (d < hd && !this.manned(q) && !at.some((o) => o.h === q.id)) { hd = d; h = q; } } if (h) { const o = { t: 'dig', x: h.x, z: h.z, n: h.k * SPADE.time, a, h: h.id }; at.push(o); give(u, o); continue; }
        // where he stands, or as close to that as there is room: not in the arms of the next man
        let b = null; for (let r = 0; r < 5 && !b; r++) for (let i = 0; i < (r ? 8 : 1); i++) { const X = u.x + SIN[(i + u.id) & 7] * r * 1.5, Z = u.z + SIN[(i + u.id + 2) & 7] * r * 1.5; if (this.soft(X, Z) && !at.some((o) => hyp(o.x - X, o.z - Z) < SPADE.gap) && ![...this.holes.values()].some((o) => hyp(o.x - X, o.z - Z) < SPADE.gap)) { b = [X, Z]; break; } }
        if (b) { const o = { t: 'dig', x: b[0], z: b[1], n: 0, a, h: 0 }; at.push(o); give(u, o); }
      }
    }
  },
  // ground that a spade gets into: no road, no rock, nothing built on it
  soft(x, z) { if (Math.abs(x) > HALF - 6 || Math.abs(z) > HALF - 6) return false; const k = cellOf(z) * N + cellOf(x); return !this.block[k] && !this.owner[k] && !this.map.roadCell[k]; },
  manned(h) { const u = h.u && this.ents.get(h.u); return !!u && u.hole === h.id; },
  tickSpade(u, o) {
    let h = o.h ? this.holes.get(o.h) : null; if (o.h && !h || h && this.manned(h) && h.u !== u.id || !h && !this.soft(o.x, o.z)) return this.nextOrder(u); // gone, taken, or somebody has built on the spot
    if (hyp(u.x - o.x, u.z - o.z) > .9) { if (!u.path && !u.wantPath) { if ((o.tries = (o.tries || 0) + 1) > 6 || u.nopath > 2) { u.nopath = 0; return this.nextOrder(u); } this.requestPath(u, o.x, o.z); } return; }
    u.path = null; u.hd = o.a; const nx = u.x + (o.x - u.x) * .15, nz = u.z + (o.z - u.z) * .15; if (this.passAt(nx, nz, u)) { u.x = nx; u.z = nz; this.hashMove(u); }
    o.n += DT; if (o.n % .75 < DT) this.ev('spade', { x: u.x, z: u.z, a: o.a });
    if (!h && o.n >= SPADE.half) { h = { id: this.nextId++, x: o.x, z: o.z, a: o.a, k: .5, u: u.id, t: this.time }; this.holes.set(h.id, h); o.h = h.id; this.old(); }
    if (h && o.n >= SPADE.time) { h.k = 1; h.a = o.a; this.setOrder(u, { t: 'idle' }); u.path = null; this.settleIn(u, h); u.hold = -h.id; u.fox = 1; u.hx = h.x; u.hz = h.z; }
  },
  settleIn(u, h) { u.hole = h.id; h.u = u.id; h.t = this.time; },
  // whoever stands still on an empty hole is in it, and whoever walks away has left it
  tickHole(u) {
    const h = u.hole && this.holes.get(u.hole); if (u.hole && (!h || h.u !== u.id || u.path && u.moving || hyp(u.x - h.x, u.z - h.z) > 1.5)) { if (h && h.u === u.id) { h.u = 0; h.t = this.time; } u.hole = 0; } else if (h) { h.t = this.time; return; }
    if (u.path || u.moving || u.alt > 0) return; for (const q of this.holes.values()) if (q.k === 1 && Math.abs(q.x - u.x) < 1.2 && Math.abs(q.z - u.z) < 1.2 && !this.manned(q)) return this.settleIn(u, q);
  },
  old() { while (this.holes.size > SPADE.most) { let b = null; for (const h of this.holes.values()) if (!this.manned(h) && (!b || h.t < b.t)) b = h; if (!b) return; this.holes.delete(b.id); } },
  // something is built there
  fillIn(x0, z0, x1, z1) { for (const h of [...this.holes.values()]) if (h.x > x0 - 1 && h.x < x1 + 1 && h.z > z0 - 1 && h.z < z1 + 1) this.holes.delete(h.id); },
  digs(u) { return u.order.t === 'dig' && u.order.n > SPADE.half; },
};
const R = Math.sqrt(.5), SIN = [0, R, 1, R, 0, -R, -1, -R];
