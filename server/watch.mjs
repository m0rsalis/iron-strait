// Watches a match and counts how everybody plays: what goes into the profile of a player. It only looks; the match does not depend on it.
const MIN = 1200, HOME = 70, worth = (e) => (e.d?.cost || 0) / (e.d?.squad || 1);
export class Watch {
  constructor(w) { this.l = w.players.map(() => ({ acts: 0, mins: 0, at: -1, end: 0, far: 0, near: 0, lost: 0, types: new Map() })); }
  // an order somebody has given. mins: in how many minutes there was one, so that waiting counts for nothing
  order(w, pid) { const p = this.l[pid], m = Math.floor(w.tick / MIN); if (!p || !w.players[pid].alive) return; p.acts++; if (m !== p.at) { p.at = m; p.mins++; } }
  // to be called before the events of the world are thrown away
  look(w) {
    for (const o of w.events) {
      if (o.t === 'unit') { const p = this.l[o.p], d = o.e.d; if (p && d.cost) p.types.set(o.e.type, (p.types.get(o.e.type) || 0) + d.cost); }
      else if (o.t === 'die') { const e = o.e, v = worth(e); if (this.l[e.p]) this.l[e.p].lost += v; if (this.l[o.by] && this.l[e.p] && w.enemy(o.by, e.p)) this.l[o.by][w.blds.some((b) => b.p === o.by && !b.d.dig && !b.d.minor && (b.x - e.x) ** 2 + (b.z - e.z) ** 2 < HOME * HOME) ? 'near' : 'far'] += v; }
    }
    for (const [i, p] of w.players.entries()) if (p.alive) this.l[i].end = w.tick;
  }
  // far, near: the worth of what a player has destroyed abroad and at home; kinds: of how many kinds the army was, a kind that was hardly built counting little
  sum(w) { return this.l.map((p, i) => { const all = [...p.types.values()].reduce((a, b) => a + b, 0), kinds = all ? Math.exp(-[...p.types.values()].reduce((a, v) => a + v / all * Math.log(v / all), 0)) : 0, n = (v) => Math.min(1e9, Math.max(0, Math.round(v) || 0)); return { len: n(p.end / 20), mins: p.mins, acts: p.acts, far: n(p.far), near: n(p.near), lost: n(p.lost), earned: n(w.players[i].stats.earned), kinds: Math.round(kinds * 10) / 10 }; }); }
}
