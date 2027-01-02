// Which way a vehicle stands. Armour is thick in front and thin behind, so whoever stands still turns his front to the one who can hurt him most.
// Methods of World, kept in a file of their own.
import { atan2, hyp, sq } from './dm.js';
import { DT, WEAPONS, WARHEAD } from './data.js';
import { angDiff, turnTo, flying } from './world.js';

// how much more a shot does from the side and from behind; from where on it counts as that; how far a vehicle looks round for guns, and how far off
// an ordered direction the danger has to be before it turns away from it
export const FLANK = { side: 1.45, rear: 2.6, sideAt: 1.05, rearAt: 2.1, see: 72, keep: 1.05, turn: .45 };
// driving backwards: how fast, at most this far on when nobody can hit it, how much further than his gun reaches the danger counts, and how much more once it is on its way
// The speed is measured: at .62 a tank stayed in range so long that it took more damage than one that turned and ran, at .82 it takes a third less
export const BACK = { speed: .82, near: 26, room: 3, more: 11 };
// How fast a hull comes round, radians a second. Tracks turn it on the spot. Wheels have to roll for that: standing they only creep round, as if working the wheel to and fro,
// and the faster they go the quicker, on a circle no tighter than round. Nobody is quicker than d.turn
export const STEER = { wheel: { still: .62, round: 4.6 }, track: { still: 1.25, round: 4.2 } };
export const helm = (d, v) => { const s = STEER[d.loc]; return s ? Math.min(d.turn, s.still + Math.abs(v) / s.round) : d.turn; };
// The pace at which a circle through a point is still possible. q: the radius of that circle
export const pace = (d, q) => { const s = STEER[d.loc]; return Math.min(d.turn * q, !s || q >= s.round ? 1e9 : q * s.still / (1 - q / s.round)); };
// what goes through armour. A building keeps its weapons in wp: its w is how wide it is
const bites = (d) => (d.wp || d.w).reduce((m, k) => Math.max(m, WARHEAD[WEAPONS[k].wh].heavy || 0), 0) >= .6;
const reach = (d) => (d.wp || d.w).reduce((m, k) => Math.max(m, (WARHEAD[WEAPONS[k].wh].heavy || 0) >= .6 ? WEAPONS[k].range : 0), 0);
// How a driver steers. ease: what share of a new push from a neighbour it turns aside for at once, 20 times a second: taken as it came, two hulls side by side pushed each other off and were drawn back in turn, five degrees to and fro ten times a second.
// firm: how fast a hull comes round for every radian it is off, grow: and how fast it takes up that speed and loses it, in shares of its best a second. It used to wait until it was two degrees off and then jump
export const DRIVE = { ease: .2, firm: 4, grow: 3.4 };
export const facing = {
  // the push of the neighbours, smoothed. What it steers to pass somebody who comes towards it is not: that has to count at once
  calm(u, sx, sz) { const e = u.ease ||= [0, 0], k = DRIVE.ease; e[0] += (sx - e[0]) * k; e[1] += (sz - e[1]) * k; },
  // turns the hull towards a. u.yaw: how fast it is turning, to the left if less than nothing
  swing(u, a) {
    const w = angDiff(u.hd, a), most = helm(u.d, u.spd), to = Math.max(-most, Math.min(most, w * DRIVE.firm)), g = most * DRIVE.grow * DT, y = u.yaw || 0; u.yaw = y + Math.max(-g, Math.min(g, to - y)); if (Math.abs(u.yaw) > most) u.yaw = u.yaw < 0 ? -most : most;
    const s = u.yaw * DT; u.hd = s * w > 0 ? turnTo(u.hd, a, Math.abs(s)) : u.hd + s; if (Math.abs(w) < .002) u.yaw = 0;
  },
  // a shot from src, level: what it does to this hull. Shells that fall from above find the roof, whichever way it stands
  flank(t, src) {
    if (t.kind !== 'u' || t.d.cls !== 'veh' || t.pit || !src || src.x === undefined) return 1; const a = Math.abs(angDiff(t.hd, atan2(src.x - t.x, src.z - t.z))); if (a < FLANK.sideAt) return t.d.front || 1; if (a < FLANK.rearAt) return FLANK.side; t.behind = this.time; return FLANK.rear;
  },
  // the one to show the front to: the nearest it can see that gets through armour, else whom it shoots at, else who has just hit it
  danger(u) {
    let b = null, bd = 1e9; this.near(u.x, u.z, FLANK.see, (e, d) => { if (d < bd && this.enemy(u.p, e.p) && !flying(e) && !e.inside && bites(e.d) && this.visible(u.p, e)) { b = e; bd = d; } });
    for (const e of this.blds) if (this.enemy(u.p, e.p) && (e.d.wp.length && bites(e.d) || e.inside.some((i) => { const m = this.ents.get(i); return m && bites(m.d); }))) { const d = sq(e.x - u.x) + sq(e.z - u.z); if (d < bd && d < FLANK.see * FLANK.see && this.visible(u.p, e)) { b = e; bd = d; } }
    if (b) return b; const t = this.ents.get(u.tgt); if (t && !flying(t)) return t; const s = this.time - (u.lastHit ?? -99) < 5 && this.ents.get(u.lastBy); return s && !flying(s) ? s : null;
  },
  // gx, gz: the way it is about to drive. True when it should do so backwards: it has its front to somebody who can hurt it, is told to go away from him, and he could still
  // reach it, or it is not far. Once it is out of his reach it turns round and drives on as usual. An order to attack on the way is no order to fall back
  backs(u, gx, gz) {
    if (u.d.cls !== 'veh' || !(u.d.turret || u.d.hull) || !u.d.w.length || u.order.t !== 'move' || this.camp || u.fails > 1) return false; if ((this.tick + u.id) % 10 === 0 || !u.order.seen) { u.order.seen = 1; /* a new order is judged at once */ u.dng = this.danger(u)?.id || 0; }
    const e = u.dng && this.ents.get(u.dng); if (!e) return false; const x = e.x - u.x, z = e.z - u.z, a = atan2(x, z), way = Math.abs(angDiff(a, atan2(gx, gz))); if (u.bk ? way < 1.45 : way < 1.85 || Math.abs(angDiff(u.hd, a)) > FLANK.sideAt) return false;
    return hyp(x, z) < reach(e.d) + BACK.room + (u.bk ? BACK.more : 0) || hyp(u.gx - u.x, u.gz - u.z) < BACK.near;
  },
  // A big ship has guns fore and aft. While it lies still and shoots at something with them, it turns its side to it, the nearer one, so that all of them bear
  broadside(u) {
    if (u.moving || u.path || u.wantPath) return; const t = this.ents.get(u.tgt); if (!t || flying(t) || t.dive) return; const a = atan2(t.x - u.x, t.z - u.z), off = angDiff(a, u.hd), to = a + (off < 0 ? -1.35 : 1.35); if (Math.abs(angDiff(u.hd, to)) > .12) u.hd = turnTo(u.hd, to, u.d.broad * DT);
  },
  // every tick for a vehicle that stands. Guns without a turret aim with the hull and are not touched while they do. Artillery with its spades in the ground (u.dep)
  // cannot turn at all, and what the player has told it goes before the danger: it is about to dig in that way
  front(u) { if (u.d.broad) return this.broadside(u); if (u.climbT > this.time) return; /* not while somebody climbs up */
    if (u.d.cls !== 'veh' || !(u.d.turret || u.d.hull && !u.tgt) || u.d.still && !u.d.dep || u.dep > 0 || u.moving || u.path || u.wantPath || u.pit || u.order.t === 'berm') return; if ((this.tick + u.id) % 10 === 0) u.dng = this.danger(u)?.id || 0;
    const e = u.dng && !(u.d.dep && u.front != null) && this.ents.get(u.dng); let a = e ? atan2(e.x - u.x, e.z - u.z) : u.front; if (u.berm) { /* the front stays behind the bank of earth as long as that covers the way the danger comes from, and goes back there afterwards */ const h = this.berms.get(u.id); if (h && (!e || Math.abs(angDiff(h.a, a)) < FLANK.sideAt)) a = h.a; } if (a === undefined || a === null) return; if (e && u.front != null && Math.abs(angDiff(u.front, a)) < FLANK.keep) a = u.front; // it was told to look that way, and that still covers it
    if (Math.abs(angDiff(u.hd, a)) > .05) u.hd = turnTo(u.hd, a, Math.min(u.d.turn * FLANK.turn, helm(u.d, 0)) * DT);
  },
};
