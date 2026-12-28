// How the computer leads its army as a whole: which way an attack goes, that it goes in together, where paratroopers are of use, and when all is lost.
// Methods of AI, kept in a file of their own.
import { hyp } from './dm.js';
import { BUILDINGS } from './data.js';
import { N, HALF } from './map.js';
import { cellOf } from './world.js';
import { val } from './ai.js';
const WAY = { from: 150, at: .6, side: .42, most: 96, wide: 48, near: 34, wait: 28, gap: 30 }; // shortest attack that gets a way of its own; how far along it the army forms up; how far out the ways to the left and right lead, as a share of the distance and at most; how near the way a loss counts; how close to the place is there; how long those in front wait; how far apart they may be
const DROP = { near: 30, late: 14 }, SOFT = { silo: 34, fuel: 30, howpit: 26, depot: 24, tech: 22, power: 16, radar: 16, oil: 14, hospital: 10 };
const LOST = { from: 480, share: .15, most: 4500, near: 150, wait: 25, long: { from: 660, share: .22, most: 9000, quiet: 240, wait: 100 } }; // not before; so much of the enemy's army is left, and no more than that; how close he has to be; seconds without hope. long: the same without anybody at the gates, when he has been there within `quiet` seconds and it has lasted
const worth = (u) => val(u) / (u.d.squad || 1), fights = (u) => u.d.w.length && !u.guest && !u.d.harv;
export const general = {
  // where its own vehicles and soldiers have died, kept for some minutes
  graves() {
    const w = this.w, T = w.time, was = this.was ||= new Map(), G = this.dead_ ||= []; for (const [id, q] of was) if (!w.ents.has(id)) { G.push(q); was.delete(id); } while (G.length && T - G[0].t > 420) G.shift(); for (const u of this.mine) if (fights(u) && !u.d.alt) was.set(u.id, { x: u.x, z: u.z, v: worth(u), t: T }); return G;
  },
  // Straight ahead, round the left or round the right: the way on which least has been lost lately, and where fewest guns are known. Returns where to form up before the attack itself
  way(x, z, t) {
    const w = this.w, L = hyp(t.x - x, t.z - z); if (this.lv < 1 || L < WAY.from || this.isle) return null; const dx = (t.x - x) / L, dz = (t.z - z) / L, out = Math.min(WAY.most, L * WAY.side), guns = this.known().filter((k) => BUILDINGS[k.type].wp.length), G = this.graves(), land = w.wide && this.landOf({ x, z }); let best = null, bs = 1e9;
    for (const s of [0, -1, 1]) {
      const X = x + dx * L * WAY.at - dz * out * s, Z = z + dz * L * WAY.at + dx * out * s; if (Math.max(Math.abs(X), Math.abs(Z)) > HALF - 16) continue; const c = w.freeNear(X, Z, 'tank', 22, false); if (!w.passable(cellOf(c.z) * N + cellOf(c.x), false) || hyp(c.x - X, c.z - Z) > 40 || land && this.landOf(c) !== land) continue;
      const off = (o) => Math.min(...[[x, z, c.x, c.z], [c.x, c.z, t.x, t.z]].map(([a, b, p, q]) => { const l = (p - a) ** 2 + (q - b) ** 2 || 1, k = Math.max(0, Math.min(.9, ((o.x - a) * (p - a) + (o.z - b) * (q - b)) / l)); return hyp(o.x - a - (p - a) * k, o.z - b - (q - b) * k); }));
      let v = w.rnd() * 2500 + (hyp(c.x - x, c.z - z) + hyp(t.x - c.x, t.z - c.z) - L) * 14; for (const g of G) if (off(g) < WAY.wide) v += g.v * (1 - (w.time - g.t) / 420); for (const g of guns) if (off(g) < WAY.wide) v += BUILDINGS[g.type].cost * .8; if (v < bs) { bs = v; best = { x: c.x, z: c.z, side: s }; }
    } return best;
  },
  // On its way to the place where it forms up, and there until it is together. True: the attack itself has to wait
  gather(s, men, wide, foes) {
    if (!s.via) return false; const T = this.w.time, d = hyp(s.x - s.via.x, s.z - s.via.z); if (foes.length || T - s.born > 150) { s.via = null; s.ord = -99; return false; }
    if (d > WAY.near) { if (T - (s.viaT ?? -99) > 9) { s.viaT = T; this.cmd(men.filter((u) => !u.tgt), { t: 'amove', x: s.via.x, z: s.via.z }); } return true; }
    s.there ??= T; if (wide < WAY.gap || T - s.there > WAY.wait) { s.via = null; s.ord = -99; return false; } if (T - (s.viaT ?? -99) > 9) { s.viaT = T; this.cmd(men.filter((u) => hyp(u.x - s.via.x, u.z - s.via.z) > 16), { t: 'amove', x: s.via.x, z: s.via.z }); } return true;
  },
  // Paratroopers: something soft that nobody guards, or beside an attack of its own that needs men. Nothing of the kind known: they stay on the airfield
  drop() {
    const w = this.w, p = this.p; if (!p.powers.para?.ok || p.powers.para.t > 0) return; const k = this.known(), guns = k.filter((b) => BUILDINGS[b.type].wp.length), foes = this.enemySeen().filter(fights), hot = this.squads.find((s) => s.kind === 'main' && s.state === 'go' && foes.filter((e) => hyp(e.x - s.x, e.z - s.z) < 50).length > 3); let to = null, bs = 6;
    for (const b of k) { if (!SOFT[b.type]) continue; const v = SOFT[b.type] - guns.reduce((a, g) => a + (hyp(g.x - b.x, g.z - b.z) < 52 ? 13 : 0), 0) - foes.reduce((a, e) => a + (hyp(e.x - b.x, e.z - b.z) < 48 ? 3 : 0), 0) + w.rnd() * 5; if (v > bs) { bs = v; to = { x: b.x, z: b.z, id: b.id }; } }
    if (hot && bs < 24) to = { x: hot.x, z: hot.z, join: 1 }; if (!to) return; const c = w.freeNear(to.x, to.z + (to.join ? 0 : 12), 'rifle', 14, false); if (w.usePower(p.id, 'para', c.x, c.z)) this.jump = { ...to, X: c.x, Z: c.z, t: w.time };
  },
  // those who have just come down are a troop of their own at once, or the next order would send them home on foot
  landed(pool) {
    const J = this.jump, T = this.w.time; if (!J) return pool; if (T - J.t > DROP.late) { this.jump = null; return pool; } const l = pool.filter((u) => u.d.cls === 'inf' && hyp(u.x - J.X, u.z - J.Z) < DROP.near); if (!l.length) return pool; let s = J.join ? this.squads.find((q) => q.kind === 'main' && hyp(q.x - J.X, q.z - J.Z) < 70) : J.s && this.squads.includes(J.s) ? J.s : null;
    if (!s) this.squads.push(s = J.s = this.mk([], 'drop', { x: J.x, z: J.z, id: J.id }, J.X, J.Z)); s.ids.push(...l.map((u) => u.id)); s.v0 += l.reduce((a, u) => a + worth(u), 0); s.ord = -99; return pool.filter((u) => !l.includes(u));
  },
  // Beaten: next to nothing left against an army at the gates, and nothing coming that could change it
  beaten() {
    const w = this.w, p = this.p, T = w.time; if (T < LOST.from || w.alone) return false; const sum = (f) => w.units.reduce((a, u) => a + (fights(u) && f(u) ? worth(u) : 0), 0), mine = sum((u) => u.p === p.id), home = this.blds.find((b) => b.type === 'hq') || this.blds.find((b) => b.d.prod) || p.start; let foe = 0; for (const e of this.enemies()) foe = Math.max(foe, sum((u) => u.p === e.id));
    const near = sum((u) => w.enemy(p.id, u.p) && hyp(u.x - home.x, u.z - home.z) < LOST.near), no = mine < LOST.most && mine < foe * LOST.share && near > mine * 2 && (p.credits < 6000 || !p.count.factory && !p.count.barracks), L = LOST.long, thin = T > L.from && mine < L.most && mine < foe * L.share && !!this.threat && T - this.threat.t < L.quiet;
    if (!no) this.lostT = 0; else this.lostT ||= T; if (!thin) this.thinT = 0; else this.thinT ||= T; return no && T - this.lostT > LOST.wait || thin && T - this.thinT > L.wait;
  },
  // a side gives up together: as long as one of them can still fight, or a person plays on it, the others hold out
  yielding() { const w = this.w, l = w.players.filter((q) => q.alive && q.team === this.p.team); this.gone = this.beaten(); if (l.every((q) => q.ai?.gone)) for (const q of l) { q.gave = 1; w.later(.5, 'yield', q.id); } },
};
