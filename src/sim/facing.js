// Which way a vehicle stands. Armour is thick in front and thin behind, so whoever stands still turns his front to the one who can hurt him most.
// Methods of World, kept in a file of their own.
import { atan2, sq } from './dm.js';
import { DT, WEAPONS, WARHEAD } from './data.js';
import { angDiff, turnTo, flying } from './world.js';

// how much more a shot does from the side and from behind; from where on it counts as that; how far a vehicle looks round for guns, and how far off
// an ordered direction the danger has to be before it turns away from it
export const FLANK = { side: 1.15, rear: 1.6, sideAt: 1.05, rearAt: 2.1, see: 72, keep: 1.05, turn: .55 };
// what goes through armour. A building keeps its weapons in wp: its w is how wide it is
const bites = (d) => (d.wp || d.w).reduce((m, k) => Math.max(m, WARHEAD[WEAPONS[k].wh].heavy || 0), 0) >= .6;
export const facing = {
  // a shot from src, level: what it does to this hull. Shells that fall from above find the roof, whichever way it stands
  flank(t, src) {
    if (t.kind !== 'u' || t.d.cls !== 'veh' || t.pit || !src || src.x === undefined) return 1; const a = Math.abs(angDiff(t.hd, atan2(src.x - t.x, src.z - t.z))); if (a < FLANK.sideAt) return 1; if (a < FLANK.rearAt) return FLANK.side; t.behind = this.time; return FLANK.rear;
  },
  // the one to show the front to: the nearest it can see that gets through armour, else whom it shoots at, else who has just hit it
  danger(u) {
    let b = null, bd = 1e9; this.near(u.x, u.z, FLANK.see, (e, d) => { if (d < bd && this.enemy(u.p, e.p) && !flying(e) && !e.inside && bites(e.d) && this.visible(u.p, e)) { b = e; bd = d; } });
    for (const e of this.blds) if (this.enemy(u.p, e.p) && (e.d.wp.length && bites(e.d) || e.inside.some((i) => { const m = this.ents.get(i); return m && bites(m.d); }))) { const d = sq(e.x - u.x) + sq(e.z - u.z); if (d < bd && d < FLANK.see * FLANK.see && this.visible(u.p, e)) { b = e; bd = d; } }
    if (b) return b; const t = this.ents.get(u.tgt); if (t && !flying(t)) return t; const s = this.time - (u.lastHit ?? -99) < 5 && this.ents.get(u.lastBy); return s && !flying(s) ? s : null;
  },
  // every tick for a vehicle that stands. Guns without a turret aim with the hull and are not touched while they do. Artillery with its spades in the ground (u.dep)
  // cannot turn at all, and what the player has told it goes before the danger: it is about to dig in that way
  front(u) { if (u.climbT > this.time) return; /* not while somebody climbs up */
    if (u.d.cls !== 'veh' || !u.d.turret || u.d.still && !u.d.dep || u.dep > 0 || u.moving || u.path || u.wantPath || u.pit) return; if ((this.tick + u.id) % 10 === 0) u.dng = this.danger(u)?.id || 0;
    const e = u.dng && !(u.d.dep && u.front != null) && this.ents.get(u.dng); let a = e ? atan2(e.x - u.x, e.z - u.z) : u.front; if (a === undefined || a === null) return; if (e && u.front != null && Math.abs(angDiff(u.front, a)) < FLANK.keep) a = u.front; // it was told to look that way, and that still covers it
    if (Math.abs(angDiff(u.hd, a)) > .05) u.hd = turnTo(u.hd, a, u.d.turn * FLANK.turn * DT);
  },
};
