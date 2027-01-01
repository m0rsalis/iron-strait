// Fire at a place: guns, rockets and machine guns shoot where they are told, whether anybody can be seen there or not.
import { WEAPONS, DT } from './data.js';
import { N } from './map.js';
import { hyp, sq } from './dm.js';
import { cellOf } from './world.js';
export const aimed = {
  // the ground weapon that reaches furthest, or null
  ground(u) { let r = null; for (const k of u.d.w) { const w = WEAPONS[k]; if (w.g && !w.soft && w.p !== 'bal' && w.p !== 'torp' && (!r || w.range > r.range)) r = w; } return r; },
  // a place on the ground as something to shoot at
  mark(o) { return { x: o.x, z: o.z, y: this.h(o.x, o.z), id: 0, kind: 'g', d: {} }; },
  within(u, o) { const w = this.ground(u), d = hyp(o.x - u.x, o.z - u.z); return !!w && d <= this.range(u, w) && d >= w.min; },
  // drives until the place is in range and keeps firing at it; when another order waits behind this one, for eight seconds
  tickAimed(u, o) {
    const w = this.ground(u); if (!w) return this.nextOrder(u); const t = this.mark(o), d = hyp(o.x - u.x, o.z - u.z), R = this.range(u, w); o.on = d <= R && d >= w.min && this.tickWeapons(u, t, u.d.cls !== 'inf');
    if (o.on) { if (d < R * .97) u.path = null; if (u.queue.length && !u.path && !(u.dep < 1) && (o.time = (o.time || 0) + DT) > 8 && !u.burst) this.nextOrder(u); return; }
    if (d > R || d < w.min) this.tickWeapons(u, null); if (u.path || u.wantPath) return; if (u.nopath > 2 || (o.tries = (o.tries || 0) + 1) > 20) { u.nopath = 0; return this.nextOrder(u); }
    if (d < w.min) { const l = d || 1, c = this.freeNear(o.x + (u.x - o.x) / l * w.min * 1.4, o.z + (u.z - o.z) / l * w.min * 1.4, u.type); return this.requestPath(u, c.x, c.z); } this.requestPath(u, o.x, o.z);
  },
  // a bullet or a rocket without a blast that was sent to a place hits what stands there: a soldier or vehicle that is not a friend, or the building
  strikes(e, x, z, hurt) {
    let t = null, best = sq(2.4); this.near(x, z, 4, (q, d) => { if (q !== e && !q.inside && !q.dive && !(q.alt > 3) && this.enemy(e.p, q.p) && d < best + sq(q.r) * .5) { best = d; t = q; } }); t ||= this.ents.get(this.owner[cellOf(z) * N + cellOf(x)]); if (t && !t.dead) hurt(t);
  },
};
