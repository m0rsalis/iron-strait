// How the computer treats strongpoints (ground.js): a squad for each, first those on its own side of the map. It stays there and digs in. What is guarded too well is left to a larger attack.
// Methods of AI, kept in a file of their own.
import { hyp } from './dm.js';
import { BUILDINGS } from './data.js';
import { val } from './ai.js';
const MOST = [1, 2, 4, 6], FIRST = [150, 90, 45, 30]; // parties at once, and seconds before the first one leaves, by level
const worth = (u) => val(u);
export const posts = {
  // Takes squads out of those who wait at home and sends them; returns who is left
  hold(pool) {
    const w = this.w, T = w.time, p = this.p, P = w.points; if (!P?.length || this.isle) return pool; const L = this.party ||= [], own = (o) => o.p >= 0 && !w.enemy(p.id, o.p);
    for (const s of L.slice()) { const us = s.ids.map((i) => w.ents.get(i)).filter((u) => u && !u.dead), o = P[s.at], drop = () => L.splice(L.indexOf(s), 1); s.ids = us.map((u) => u.id); if (us.length < 2) { (this.sore ||= {})[s.at] = T + [120, 90, 60, 40][this.lv]; drop(); continue; }
      const far = us.filter((u) => hyp(u.x - o.x, u.z - o.z) > 9 && !u.hole && u.order.t !== 'dig' && u.order.t !== 'refill'); if (far.length && T - (s.t ?? -99) > 8) { s.t = T; this.cmd(far, { t: far.some((u) => hyp(u.x - o.x, u.z - o.z) > 26) ? 'amove' : 'move', x: o.x, z: o.z }); }
      else if (!far.length && own(o) && !s.dug && this.lv >= 1 && us.every((u) => u.order.t === 'idle' && !u.tgt)) { s.dug = 1; this.cmd(us, { t: 'dig' }); } }
    const busy = new Set(L.flatMap((s) => s.ids)); pool = pool.filter((u) => !busy.has(u.id)); if (T < FIRST[this.lv] || L.length >= Math.min(MOST[this.lv], P.filter((o) => !o.isle).length) || T < (this.postT || 0) || this.threat && T - this.threat.t < 12) return pool; this.postT = T + [14, 8, 4, 3][this.lv];
    const free = new Map(); for (const u of pool) if (u.sq && u.d.cls === 'inf' && ['rifle', 'mgun', 'at'].includes(u.type) && !u.hold && !u.tgt && (u.order.t === 'idle' || u.fox)) { const l = free.get(u.sq); if (l) l.push(u); else free.set(u.sq, [u]); } if (!free.size) return pool;
    const guns = this.known().filter((b) => BUILDINGS[b.type].wp.length), foes = this.enemySeen().filter((u) => u.d.w.length && !u.d.alt), taken = (o) => L.some((s) => s.at === o.id) || w.players.some((q) => q !== p && q.team === p.team && (q.ai?.party?.some((s) => s.at === o.id) || q.level == null && o.p === q.id)); let to = null, bs = 1e9;
    for (const o of P) { if (o.isle /* nobody gets there on foot */ || taken(o) || this.sore?.[o.id] > T) continue; const d = hyp(o.x - p.start.x, o.z - p.start.z), risk = guns.reduce((a, g) => a + (hyp(g.x - o.x, g.z - o.z) < 48 ? 1 : 0), 0) + foes.reduce((a, u) => a + (hyp(u.x - o.x, u.z - o.z) < 45 ? worth(u) : 0), 0) / 900; if (this.lv >= 1 && risk > 1.6) continue; const s = d + risk * 60 - (own(o) ? -40 : 0) - (o.kind === 'fuel' ? 30 : o.kind ? 12 : 0) /* worth a longer way */ + w.rnd() * [80, 40, 15, 10][this.lv]; if (s < bs) { bs = s; to = o; } }
    if (!to) return pool; const at = (l) => hyp(l[0].x - to.x, l[0].z - to.z) - l.length * 8 - (l[0].type === 'mgun' ? 15 : 0) + (l[0].type === 'at' ? 25 : 0), l = [...free.values()].filter((l) => l.length >= Math.min(3, l[0].d.squad)).sort((a, b) => at(a) - at(b))[0]; if (!l) return pool;
    L.push({ at: to.id, ids: l.map((u) => u.id) }); return pool.filter((u) => !l.includes(u));
  },
  // An enemy who holds most of the ground is attacked there, not only at home.
  contest(x, z, kind) {
    const w = this.w, P = w.points; if (!P?.length || this.isle || this.lv < 1) return null; const his = P.filter((o) => !o.isle && o.p >= 0 && w.enemy(this.p.id, o.p)); if (!his.length || w.rnd() > (kind === 'main' ? (his.length * 2 > P.length ? .75 : .4) : .5)) return null;
    const o = his.sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z))[0]; return { x: o.x, z: o.z };
  },
};
