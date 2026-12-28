// The machine gun on the roof of a tank, with a man of its own. It looks for its own targets and turns by itself, whatever the turret is doing: the cannon can be busy with a tank on the left
// while the gunner keeps soldiers down on the right. d.top names the weapon. u.top is where it points (by the compass), u.tt whom it is after. Methods of World.
import { DT, WARHEAD, WEAPONS } from './data.js';
import { atan2 } from './dm.js';
import { angDiff, armorOf, turnTo } from './world.js';
export const TOPTURN = 3.4; // radians in a second
export const topgun = {
  // whom the gunner picks: soldiers first, then what his bullets can hurt at all; the closer the better, and he does not change his mind for little
  spot(u, w, R) {
    let best = 0, bs = -1e9; this.near(u.x, u.z, R, (t, q) => {
      if (!this.enemy(u.p, t.p) || t.inside > 0 || t.alt > 1.5 && !w.a) return; const m = WARHEAD[w.wh][armorOf(t)]; if (m < .2 || !this.visible(u.p, t)) return;
      const s = m * 40 - Math.sqrt(q) * .7 + (t.id === u.tt ? 7 : 0); if (s > bs && this.sees(u, t)) { bs = s; best = t.id; }
    }); return best;
  },
  tickTop(u) {
    const w = WEAPONS[u.d.top], R = this.range(u, w); let t = u.tt ? this.ents.get(u.tt) : null; if (u.tcd > 0) u.tcd -= DT; if (t && (t.inside > 0 || !this.enemy(u.p, t.p) || !this.visible(u.p, t) || this.distTo(u, t) > R + 1)) { t = null; u.tt = 0; u.tb = 0; }
    if ((u.tth -= DT) <= 0) { u.tth = .4 + this.rnd() * .12; if (!u.tb) { u.tt = this.spot(u, w, R); t = u.tt ? this.ents.get(u.tt) : null; } }
    if (!t) { u.top = turnTo(u.top, u.tur, 1.3 * DT); return; } const want = atan2(t.x - u.x, t.z - u.z); u.top = turnTo(u.top, want, TOPTURN * DT);
    if (u.tb) { if ((u.tbt -= DT) <= 0) { this.fire(u, u.d.top, t); u.tb--; u.tbt = w.gap; } return; }
    if (u.tcd > 0 || Math.abs(angDiff(u.top, want)) > .12 || this.riders(u)) return; u.tcd = w.cd * (.92 + this.rnd() * .16); u.tb = w.burst - 1; u.tbt = w.gap; this.fire(u, u.d.top, t);
  },
};
