// How the computer uses its artillery: as a battery. It follows an attack at a distance, digs in where it reaches the enemy, stays there while the others go in, and packs up when they have
// moved on or when somebody gets too close. Methods of AI, kept in a file of their own.
import { hyp } from './dm.js';
import { BUILDINGS, WEAPONS } from './data.js';
import { val } from './ai.js';
const GUN = { back: 26, slack: 15, near: 30, least: 900, quiet: 9 }; // metres behind the front, how far from there is all right, how near an enemy may come, what has to be in reach before it is worth digging in, seconds without a target
const armed = (e) => e.d.w.length && !e.d.alt && e.d.cls !== 'ship';
export const gunner = {
  // a gun at home that reaches the place already need not drive there
  covers(u, t) { return !!u.d.dep && hyp(u.x - t.x, u.z - t.z) < this.w.far(u); },
  battery(s, guns) {
    if (!guns.length) return; const w = this.w, T = w.time, seen = this.enemySeen(), known = this.known(), L = hyp(s.t.x - s.x, s.t.z - s.z) || 1, dx = (s.t.x - s.x) / L, dz = (s.t.z - s.z) / L;
    guns.forEach((u, i) => {
      const min = WEAPONS[u.d.w[0]].min, up = w.setUp(u), R = w.far(u) * (up ? 1 : .9), at = (o) => { const d = hyp(o.x - u.x, o.z - u.z); return d > min && d < R; }, o = u.order;
      // too close: away from here, if nobody stands by it who is stronger
      const close = seen.filter((e) => armed(e) && hyp(e.x - u.x, e.z - u.z) < GUN.near); if (close.length) { const own = this.mine.filter((q) => armed(q) && !q.d.dep && hyp(q.x - u.x, q.z - u.z) < GUN.near); if (close.reduce((a, e) => a + val(e), 0) > own.reduce((a, e) => a + val(e), 0)) { if (o.t !== 'move') this.cmd([u], { t: 'move', x: this.p.start.x, z: this.p.start.z }); return; } }
      const foes = seen.filter((e) => !e.d.alt && at(e)), stone = known.filter(at), work = foes.reduce((a, e) => a + val(e), 0) + stone.reduce((a, k) => a + BUILDINGS[k.type].cost, 0); if (work > (up ? 0 : GUN.least) || !up) u.workT = T;
      if (up) {
        if (T - (u.workT ??= T) > GUN.quiet && this.behind(s, u, i, L, dx, dz)) return this.follow(s, u, i, L, dx, dz);
        if (o.t === 'fire' && !stone.some((k) => k.x === o.x && k.z === o.z)) this.cmd([u], { t: 'deploy', on: true }); // that one is gone
        // what it cannot see now but knows to be there: guns first, then whatever is nearest to the goal
        else if (o.t === 'idle' && !u.tgt && u.dep === 1 && stone.length) { const k = stone.map((k) => [(BUILDINGS[k.type].wp.length ? 0 : 60) + hyp(k.x - s.t.x, k.z - s.t.z), k]).sort((a, b) => a[0] - b[0] || a[1].x - b[1].x)[0][1]; this.cmd([u], { t: 'fire', x: k.x, z: k.z }); } return;
      }
      if (work > GUN.least) return this.cmd([u], { t: 'deploy', on: true }); this.follow(s, u, i, L, dx, dz);
    });
  },
  // its place behind the front: at a distance, but close enough to reach the goal once the front is there. L: metres from the front to the goal
  behind(s, u, i, L, dx, dz) { const R = this.w.far(u), k = (i % 4 - 1.5) * 8, back = Math.min(GUN.back, R * .3) /* what reaches less far keeps closer */ + (i >> 2) * 9, room = R * .9 - L, b = room > 0 ? Math.min(back, Math.max(6, room)) : back, x = s.x - dx * b - dz * k, z = s.z - dz * b + dx * k; return hyp(u.x - x, u.z - z) < (room > 0 ? 6 : GUN.slack) ? null : { x, z }; },
  follow(s, u, i, L, dx, dz) { const at = this.behind(s, u, i, L, dx, dz), o = u.order; if (!at || o.t === 'move' && hyp(o.x - at.x, o.z - at.z) < 8) return; const c = this.w.freeNear(at.x, at.z, u.type, 14, false); this.cmd([u], { t: 'move', x: c.x, z: c.z }); },
  // guns that have nothing else to do answer those of the enemy whose shots they hear, one barrage at a time
  answer(mine) {
    if (!this.p.count.radar) return; const w = this.w, l = mine.filter((u) => u.dep === 1 && u.order.t === 'idle' && !u.tgt && !(u.cd[0] > 0)); if (!l.length) return; const P = w.pings(this.p.id);
    for (const u of l) { const d = (p) => hyp(p.x - u.x, p.z - u.z), t = P.filter((p) => d(p) > WEAPONS[u.d.w[0]].min && d(p) < w.far(u) && !w.units.some((q) => !w.enemy(q.p, u.p) && hyp(q.x - p.x, q.z - p.z) < 14)).sort((a, b) => d(a) - d(b) || a.id - b.id)[0]; if (t) { this.cmd([u], { t: 'fire', x: t.x, z: t.z }); this.cmd([u], { t: 'deploy', on: true, queue: true }); } }
  },
};
