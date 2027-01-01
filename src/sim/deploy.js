// Artillery does not shoot off its wheels. It stops, puts its spades and jacks down, raises the tube, and only then fires; before it can drive on it has
// to pack all of that up again. Methods of World, kept in a file of their own.
// d.dep: [seconds to set up, seconds to pack up]. u.dep: 0 ready to drive, 1 ready to fire. u.depW: which way it is going, 1 or 0. u.depT: seconds it has been waiting for whatever comes next
import { hyp, sin, cos } from './dm.js';
import { DT, WEAPONS, away } from './data.js';
import { turnTo, angDiff } from './world.js';

// wait: left alone for so long it sets up by itself; halt: on an attack-move it stops when an enemy is in reach, and sets up if he is still there after so long: a column that rolls over him does not
// stop for it; stay: on an attack-move it packs up so long after the last target; lost: so long it waits for the target of an order to come back into reach; follow: how far whoever it guards may
// go before it comes along; hurt: what direct fire does to a vehicle with its crew and its ammunition outside; off: metres the mark on the enemy's map may be wrong; heard: seconds the mark lasts
export const DEP = { wait: 5, halt: 8, stay: 10, lost: 5, follow: 30, hurt: 1.25, off: 9, heard: 10 };

export const emplacing = {
  // is it set up or about to be? What the button and the key go by
  setUp(u) { return !!(u.depW || u.order.t === 'set'); },
  reachOf(u, t) { const w = this.weaponVs(u, t), d = w && this.distTo(u, t); return !!w && d >= w.min && d <= this.range(u, w) * (u.dep > 0 ? 1 : .98); },
  // 1: set up here, or stay so. 0: pack up. -1: stop and wait. null: nothing to do with guns, it drives
  wish(u, scan) {
    const o = u.order, up = u.dep > 0, lone = !u.path && !u.wantPath, long = (t) => (u.depT += DT) >= t;
    switch (o.t) {
      case 'set': return this.askew(u) ? 0 : 1;
      case 'idle': if (u.depT < 0) return 0; /* packed up by hand: it waits for the order to go */ if (!lone) { u.depT = 0; return 0; } /* it wants to get away from a fire */ if (u.depW) return 1; return u.spd < .3 && long(DEP.wait) && !this.askew(u) && (this.hullFits(u) || long(DEP.wait + 5)) /* first it rolls clear of the wall */ ? 1 : 0;
      case 'fire': { const w = this.ground(u), d = hyp(o.x - u.x, o.z - u.z); return w && d >= w.min && d <= this.range(u, w) * (up ? 1 : .98) ? 1 : 0; }
      case 'attack': { const t = this.ents.get(o.id); if (!t || away(t) || !this.enemy(u.p, t.p) || !this.weaponVs(u, t)) return up ? (this.nextOrder(u), u.depW) : 0; if (this.visible(u.p, t) && this.reachOf(u, t)) { u.depT = 0; return 1; } return u.depW && !long(DEP.lost) ? 1 : 0; }
      case 'amove': { if (scan) u.tgt = this.acquire(u, this.far(u)); const t = u.tgt && this.ents.get(u.tgt); if (t && this.visible(u.p, t) && this.armFor(u, t, this.distTo(u, t))?.soft) return u.depW ? 1 : -1; /* somebody is right in front of them: they stop and use their rifles */ if (t && this.visible(u.p, t) && this.reachOf(u, t)) { if (u.depW) { u.depT = 0; return 1; } return long(DEP.halt) ? 1 : -1; } u.tgt = 0; if (u.depW) return long(DEP.stay) ? 0 : 1; u.depT = 0; return 0; }
      case 'guard': { const g = o.id && this.ents.get(o.id), x = g ? g.x : o.x, z = g ? g.z : o.z, d = hyp(u.x - x, u.z - z); if (d > (u.depW || lone ? DEP.follow : 9) && !(g === u)) { u.depT = 0; if (!up && scan && lone) this.requestPath(u, x + (this.rnd() - .5) * 8, z + (this.rnd() - .5) * 8); return 0; } if (u.depW) return 1; if (!lone && d > 9) return 0; u.path = null; return long(DEP.wait) ? 1 : -1; }
    }
    return 0;
  },
  // told which way to look, and not yet turned that way: it does that first (front in facing.js), with the spades down it no longer can
  askew(u) { return !u.dep && u.front != null && u.d.cls === 'veh' && Math.abs(angDiff(u.hd, u.front)) > .06; },
  far(u) { let r = 0; for (const k of u.d.w) r = Math.max(r, this.range(u, WEAPONS[k])); return r; },
  // true while it stands on its spades or is about to: then nothing else moves it
  tickDep(u, scan) {
    if (u.pit && !this.ents.has(u.pit)) u.pit = 0; const want = this.wish(u, scan), o = u.order; if (!u.dep) { u.depW = 0; if (!want) return false; } if (want) { u.path = null; u.wantPath = false; }
    const t = u.tgt ? this.ents.get(u.tgt) : null; if (!u.dep && (want < 0 || u.spd > .3)) { this.tickWeapons(u, t && this.visible(u.p, t) ? t : null); if (!u.pit) this.moveUnit2(u, 0, 0, 0); return true; }
    u.spd = u.yaw = 0; u.moving = false; if (!want && u.burst) { this.tickWeapons(u, null); return true; } // what is on its way out of the tubes goes out first
    const [a, b] = u.d.dep, was = u.dep, w0 = u.depW; u.depW = want; u.dep = want ? Math.min(1, was + DT / a) : Math.max(0, was - DT / b); if (u.depW !== w0) this.ev('rig', { e: u, on: want });
    if (u.dep < 1) { this.tickWeapons(u, null); if (u.d.turret && !want) u.tur = turnTo(u.tur, u.hd, u.d.turret * DT); return u.dep > 0; }
    if (was < 1) { const q = this.rnd() * 6.28, r = Math.sqrt(this.rnd()) * DEP.off; u.offX = cos(q) * r; u.offZ = sin(q) * r; this.ev('rigged', { e: u }); } // the same error for as long as it stays here, or the enemy would only have to take the middle of several
    if (o.t === 'set') this.nextOrder(u); else if (o.t === 'fire') { u.tgt = 0; this.tickAimed(u, o); u.path = null; u.wantPath = false; }
    else if (o.t === 'attack') { const q = this.ents.get(o.id), ok = this.visible(u.p, q) && this.reachOf(u, q); u.tgt = ok ? q.id : 0; this.tickWeapons(u, ok ? q : null, true); }
    else { if (scan && !u.burst) u.tgt = this.acquire(u, this.far(u)); const q = u.tgt ? this.ents.get(u.tgt) : null; this.tickWeapons(u, q && this.visible(u.p, q) ? q : null, true); }
    return true;
  },
  // Every barrage is heard. Whoever is at war with the gun gets a mark on his map, through fog and all, near the place where it stands
  heard(e) { if (e.ping?.at > this.time - 3) return; const x = e.x + (e.offX || 0), z = e.z + (e.offZ || 0); e.ping = { x, z, at: this.time }; this.ev('heard', { e, x, z }); },
  // the marks a player has on his map now
  pings(pid) { return this.units.filter((u) => u.ping && this.time - u.ping.at < DEP.heard && this.enemy(pid, u.p)).map((u) => ({ id: u.id, type: u.type, ...u.ping })); },
};
