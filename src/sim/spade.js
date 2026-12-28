// Soldiers dig in where they stand: every squad a line of trench across the side the enemy is on. It costs nothing but the time it takes, and
// what they dig is an ordinary trench (see works.js), only that nobody gets money for it. Methods of World.
import { atan2 } from './dm.js';
import { DT } from './data.js';
import { N } from './map.js';
import { cellOf, cellPos, DITCH } from './world.js';
const hyp = (x, z) => Math.sqrt(x * x + z * z);
export const SPADE = { time: 6, half: 2.5, most: 70 }; // seconds one man needs for his place, after how many the heap in front of him is some cover, squares one army can have dug this way
export const spade = {
  digIn(pid, us, give) {
    const p = this.players[pid], men = us.filter((u) => u.d.cls === 'inf' && !(u.alt > 0) && !this.dug(u)); if (!men.length) return; let room = SPADE.most - this.blds.reduce((n, b) => n + (b.fox && b.p === pid ? 1 : 0), 0);
    const by = new Map(), taken = new Set(); for (const u of men) { const k = u.sq || -u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); } for (const u of this.units) if (u.hold) taken.add(u.hold); else if (u.order.t === 'dig' && !men.includes(u)) taken.add(u.order.key);
    for (const g of by.values()) {
      let x = 0, z = 0; for (const u of g) { x += u.x; z += u.z; } x /= g.length; z /= g.length; let foe = null, fd = 90; for (const e of this.units) if (this.enemy(pid, e.p) && !(e.alt > 3) && this.visible(pid, e)) { const d = hyp(e.x - x, e.z - z); if (d < fd) { fd = d; foe = e; } }
      // towards whoever is in sight, or away from home
      const dx = foe ? foe.x - x : x - p.start.x, dz = foe ? foe.z - z : z - p.start.z, wide = Math.abs(dz) >= Math.abs(dx), n = Math.ceil(g.length / 2), cx = cellOf(x), cz = cellOf(z), sg = Math.sign(wide ? dz : dx) || 1; let best = null, bs = 0;
      const own = (k) => { const b = this.ents.get(this.owner[k]); return b?.type === 'trench' && b.p === pid && b.build >= 1; }, may = (k) => own(k) || !this.block[k] && !this.owner[k] && !this.map.roadCell[k], pair = (k) => [k * 2 + 1, k * 2 + 2].filter((q) => !taken.has(q)).length;
      for (let o = -2; o <= 2; o++) for (let s = -2; s <= 2; s++) { const l = []; let v = 0; for (let i = 0; i < n; i++) { const a = i - (n >> 1) + s, X = wide ? cx + a : cx + o * sg, Z = wide ? cz + o * sg : cz + a; if (X < 2 || Z < 2 || X > N - 3 || Z > N - 3) continue; const k = Z * N + X; if (!may(k)) continue; const q = pair(k); if (q) { l.push(k); v += q; } } v -= Math.abs(o) * .3 + Math.abs(s) * .2; if (v > bs) { bs = v; best = l; } }
      if (!best) continue; const S = []; for (const k of best) { if (!own(k) && room-- <= 0) break; for (const j of [0, 1]) { const key = k * 2 + j + 1, d = j ? -1 : 1; if (!taken.has(key)) S.push({ key, k, x: cellPos(k % N) + (wide ? d : 0), z: cellPos(k / N | 0) + (wide ? 0 : d) }); } }
      const side = (u) => wide ? u.x : u.z; S.sort((a, b) => side(a) - side(b)); g.sort((a, b) => side(a) - side(b) || a.id - b.id); g.forEach((u, i) => { const s = S[i]; if (!s) return; taken.add(s.key); give(u, { t: 'dig', ...s, n: 0, a: atan2(wide ? 0 : sg, wide ? sg : 0) }); });
    }
  },
  tickSpade(u, o) {
    const b = this.ents.get(this.owner[o.k]), done = b?.type === 'trench' && b.p === u.p && b.build >= 1; if (b && !done && b.type !== 'trench' || !b && this.block[o.k]) return this.nextOrder(u); // somebody has built on the spot
    if (hyp(u.x - o.x, u.z - o.z) > 1.7) { if (!u.path && !u.wantPath) { if ((o.tries = (o.tries || 0) + 1) > 6 || u.nopath > 2) { u.nopath = 0; return this.nextOrder(u); } this.requestPath(u, o.x, o.z); } return; }
    u.path = null; u.hd = o.a; const nx = u.x + (o.x - u.x) * .12, nz = u.z + (o.z - u.z) * .12; if (this.passAt(nx, nz, u)) { u.x = nx; u.z = nz; this.hashMove(u); } /* and shuffles onto his own yard of ground */ if (done) { const { key, x, z } = o; this.setOrder(u, { t: 'man', key, x, z }); u.fox = 1; return; }
    if (b) return; o.n += DT; if (o.n % .75 < DT) this.ev('spade', { x: u.x, z: u.z, a: o.a }); if (o.n >= SPADE.time) { const q = this.addBuilding('trench', u.p, o.k % N, o.k / N | 0); q.fox = 1; }
  },
  digs(u) { return u.order.t === 'dig' && u.order.n > SPADE.half; },
};
