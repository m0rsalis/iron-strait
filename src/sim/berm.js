// Tanks dig in a little, and so do carriers with a cannon, tank destroyers and anti-air tanks (d.berm): on the same key as the soldiers one pushes itself a shallow scrape, with a bank of earth in front of it. It costs nothing but the time.
// It is much less than a tank position that is paid for: only what comes from the front loses some of its force, and there is no longer reach. Whoever comes round the side
// finds the side. To an enemy there it turns on the spot and has no bank in front of it until it has turned back, but it stays in its pit: it used to give the pit up for that and then drove off after him.
// Only an order that leads elsewhere takes it out. Methods of World.
//   this.berms: id of the tank -> { id, x, z, a: which way it looks, k: how far it is pushed up (0.5, 1) }.   u.berm: 1 as soon as it is any use
import { atan2 } from './dm.js';
import { DT, BERM } from './data.js';
import { angDiff, turnTo } from './world.js';
import { FLANK } from './facing.js';
const hyp = (x, z) => Math.sqrt(x * x + z * z);
const R = Math.sqrt(.5), SIN = [0, R, 1, R, 0, -R, -1, -R];
export const berm = {
  bermIn(pid, us, give) {
    const p = this.players[pid], l = us.filter((u) => u.d.berm && !u.inside && !u.pit && !u.berm); if (!l.length) return; const at = this.units.filter((u) => u.order.t === 'berm' && !l.includes(u)).map((u) => u.order);
    let x = 0, z = 0; for (const u of l) { x += u.x; z += u.z; } x /= l.length; z /= l.length; let foe = null, fd = 100; for (const e of this.units) if (this.enemy(pid, e.p) && !(e.alt > 3) && this.visible(pid, e)) { const d = hyp(e.x - x, e.z - z); if (d < fd) { fd = d; foe = e; } }
    const a0 = foe ? atan2(foe.x - x, foe.z - z) : atan2(x - p.start.x, z - p.start.z);
    for (const u of l) {
      const free = (X, Z) => this.soft(X, Z) && !at.some((o) => hyp(o.x - X, o.z - Z) < BERM.gap) && ![...this.berms.values()].some((o) => o.id !== u.id && hyp(o.x - X, o.z - Z) < BERM.gap); let b = null; const a = u.front ?? a0;
      /* where the whole hull has room; if there is no such place, where its middle has */ for (const tidy of [true, false]) for (let r = 0; r < 5 && !b; r++) for (let i = 0; i < (r ? 8 : 1); i++) { const X = u.x + SIN[(i + u.id) & 7] * r * 2.5, Z = u.z + SIN[(i + u.id + 2) & 7] * r * 2.5; if (free(X, Z) && (!tidy || this.hullFits(u, X, Z, a))) { b = [X, Z]; break; } }
      if (b) { const o = { t: 'berm', x: b[0], z: b[1], a, n: 0 }; at.push(o); give(u, o); }
    }
  },
  tickBerm(u, o) {
    if (!o.at) { if (hyp(u.x - o.x, u.z - o.z) > 1.6) { if (!u.path && !u.wantPath) { if ((o.tries = (o.tries || 0) + 1) > 4 || u.nopath > 2) { u.nopath = 0; o.at = 1; } else this.requestPath(u, o.x, o.z); } return; } o.at = 1; }
    if (!this.soft(u.x, u.z)) return this.nextOrder(u); u.path = null; u.wantPath = false; if (u.moving || u.spd > .3) return; if (Math.abs(angDiff(u.hd, o.a)) > .04) { u.hd = turnTo(u.hd, o.a, u.d.turn * FLANK.turn * DT); return; }
    o.n += DT; if (o.n % 1.1 < DT) this.ev('berm', { e: u, x: u.x, z: u.z, a: o.a }); const h = this.berms.get(u.id);
    if (o.n >= BERM.time * .5 && !h) this.berms.set(u.id, { id: u.id, x: u.x, z: u.z, a: o.a, k: .5 });
    if (o.n >= BERM.time && h) { h.k = 1; this.setOrder(u, { t: 'idle' }); u.berm = 1; u.hold = -u.id; u.fox = 1; u.hx = u.x; u.hz = u.z; }
  },
  // is the bank of earth between this tank and whoever shoots at it
  banked(t, src) { const h = this.berms.get(t.id); return !h || !src || src.x === undefined || Math.abs(angDiff(h.a, atan2(src.x - h.x, src.z - h.z))) < FLANK.sideAt; },
  // Told to attack somebody within reach it does so from its pit, and the order ends when he gets away: an order to shoot is not one to follow him. Somebody out of reach is worth leaving it for. True while it stays
  fromPit(u, t, o) { const d = this.distTo(u, t), w = this.weaponVs(u, t), in_ = !!w && d <= this.against(u, t) && d >= w.min && this.visible(u.p, t); if (!(o.stay ??= in_ ? 1 : 0)) return false; if (!in_) { this.nextOrder(u); return true; } u.tgt = t.id; u.path = null; this.tickWeapons(u, t, true); return true; },
  // looked at every tick: whoever has left it has it no longer. One that is still digging has to keep looking the same way
  tickBerms() { for (const h of [...this.berms.values()]) { const u = this.ents.get(h.id); if (u && !u.dead && !u.inside && (u.berm || u.order.t === 'berm') && hyp(u.x - h.x, u.z - h.z) < BERM.off && (u.berm || Math.abs(angDiff(u.hd, h.a)) < BERM.turn)) continue; this.berms.delete(h.id); if (u?.berm) { u.berm = 0; if (u.hold === -u.id) u.hold = u.fox = 0; } } },
};
