// Taking a house from those who hold it. The squad gathers at the door and goes in together, then it is decided from room to room, and until then nobody shoots out of the windows. Methods of World.
import { DT, FORCE, HIDE, INDOORS, WARHEAD, COVER } from './data.js';
import { bite } from './bite.js';
export const STORM = { gather: 5 /* seconds they wait for one another at the door */, near: 10, beat: .5, hand: { rifle: 15, mgun: 13, spec: 40 }, other: 6 /* a launcher is of no use on a staircase */ };
export const storm = {
  hand(u) { return (STORM.hand[u.type] || STORM.other) * FORCE[u.rank] * (u.d.dmgMul || 1); },
  // what a group is worth inside a house: how long it lasts times how hard it hits
  melee(l) { let h = 0, d = 0; for (const u of l) { h += u.hp; d += this.hand(u); } return h * d; },
  // is this one of the houses that u could take by storm
  taking(u, b) { return !!(u.d.garrison && b.d.slots && b.p >= 0 && b.inside.length && this.enemy(u.p, b.p) && (!b.raid || !this.enemy(u.p, b.raid.p))); },
  // u stands at the door. true: he stays with it
  stormIn(u, b) {
    if (!this.taking(u, b)) return false; u.path = null; const o = u.order;
    if (!b.raid) { o.door = (o.door || 0) + DT; if (o.door < STORM.gather) for (const m of this.mates(u)) if (m !== u && !m.inside && m.order.t === 'enter' && m.order.id === b.id && this.distTo(m, b) > STORM.near) return true; b.raid = { p: u.p, ids: [], t: STORM.beat }; this.ev('storm', { e: b, p: u.p }); }
    this.hashDel(u); u.inside = b.id; u.x = b.x; u.z = b.z; u.tgt = 0; u.burst = null; b.raid.ids.push(u.id); this.setOrder(u, { t: 'idle' }); return true;
  },
  tickStorm(b) {
    const R = b.raid, at = (l) => l.map((i) => this.ents.get(i)).filter((u) => u && !u.dead); R.ids = R.ids.filter((i) => this.ents.has(i)); if (!b.inside.length) return this.stormed(b); if (!R.ids.length) { b.raid = null; this.ev('held', { e: b, p: R.p }); return; }
    if ((R.t -= DT) > 0) return; R.t += STORM.beat; const A = at(R.ids), D = at(b.inside), hurt = [];
    for (const [l, foes] of [[A, D], [D, A]]) for (const u of l) hurt.push([foes[Math.floor(this.rnd() * foes.length)], this.hand(u) * STORM.beat, u]);
    for (const [t, dmg, by] of hurt) { if (!t || t.dead) continue; t.hp -= dmg; t.lastHit = this.time; if (t.hp > 0) continue; const l = R.ids.includes(t.id) ? R.ids : b.inside; l.splice(l.indexOf(t.id), 1); this.kill(t, by); } this.ev('room', { e: b, n: hurt.length });
  },
  // Somebody shoots at a house with soldiers in it: they and the walls share what comes in, by what it is (INDOORS). Returns what the walls take.
  indoors(b, amt, wh, src, how) {
    const q = INDOORS[wh], raw = q && WARHEAD[wh].bldg ? amt / WARHEAD[wh].bldg : 0; if (!raw) return amt; const [n, wall] = q, l = b.inside.slice(), at = Math.floor(this.rnd() * l.length); let left = Math.min(n, l.length);
    for (let i = 0; i < l.length && left; i++, left--) { const u = this.ents.get(l[(at + i) % l.length]); if (!u) continue; u.hp -= raw * bite(src, wh, u) * (how === 'fire' ? 1 / COVER.house.fire : this.behind(u, COVER.house, how, wh)) * HIDE[u.rank]; u.lastHit = this.time; if (u.hp > 0) continue; b.inside.splice(b.inside.indexOf(u.id), 1); this.kill(u, src); }
    if (!b.inside.length && !b.raid) { b.p = -1; this.ev('owner', { e: b }); } return raw * wall;
  },
  // nobody is left to defend it, or they have run: it belongs to those who came in
  stormed(b) { const R = b.raid, was = b.p; b.raid = null; b.p = R.p; b.quiet = this.time; b.inside = R.ids.splice(0, b.d.slots); for (const id of R.ids) this.outside(b, id); this.ev('owner', { e: b }); this.ev('stormed', { e: b, p: b.p, was }); },
};
