// Soldiers on vehicles. A carrier has seats inside; on tanks and carriers more of them sit on the deck. Whoever sits on top jumps off as soon as it gets serious, those inside wait for the order
// and leave by the ramp or the doors at the back. All of them count as inside (u.inside), so nobody can aim at them; u.ride says which place on the deck, from 1. Methods of World.
import { DT } from './data.js';
import { sin, cos } from './dm.js';
export const RIDE = { ramp: .9 /* seconds until the ramp is down */, open: 1.6 /* and how long it stays down after the last man */, hop: .1, hurt: .85, climb: 1.5 /* a vehicle waits this long for the last man who climbs onto it */ };
export const riding = {
  seats(c) { return (c.d.carry || 0) + (c.d.bay ? 0 : c.d.ride || 0); },
  // the place of the next man: 0 inside, else the first free one on the deck
  seat(c) { const top = new Set(); let n = 0; for (const id of c.cargo) { const u = this.ents.get(id); if (u?.ride) top.add(u.ride); else n++; } if (!c.d.open && (c.d.bay || n < (c.d.carry || 0))) return 0; /* in an open boat everybody has a place that is seen */ let k = 1; while (top.has(k)) k++; return k; },
  // over the side, not in front of the tracks
  hop(c, id, frac) { const u = this.ents.get(id), s = u?.ride & 1 ? 1 : -1, back = -c.d.r * .5; if (!this.putOut(c, id, frac)) return; const X = c.x + cos(c.hd) * s * (c.d.r + .9) + sin(c.hd) * back, Z = c.z - sin(c.hd) * s * (c.d.r + .9) + cos(c.hd) * back; if (this.passAt(X, Z, u)) { u.x = u.px = X; u.z = u.pz = Z; u.y = u.py = this.h(X, Z); this.hashMove(u); } this.ev('unboard', { e: c }); },
  riders(c) { return !!c.cargo && !c.d.open && c.cargo.some((i) => this.ents.get(i)?.ride); },
  // a vehicle with men on the deck: is it in a fight?
  tickRiders(c) {
    const id = c.cargo.find((i) => this.ents.get(i)?.ride); if (!id) return; const hit = c.lastHit > this.time - 1; if (!hit && !c.tgt) return; if ((c.hopT = (c.hopT || 0) - DT) > 0) return; c.hopT = RIDE.hop; this.hop(c, id, hit ? RIDE.hurt : 1);
  },
};
