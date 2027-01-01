// What flies and is shot at in the air: flares that lead missiles astray, ballistic missiles, and whoever brings those down.
// Methods of World, kept in a file of their own.
import { sin, cos, hyp } from './dm.js';
import { DT, WEAPONS, FLARE, BM } from './data.js';
const len3 = (x, y, z) => hyp(hyp(x, z), y);
// A ballistic missile climbs straight up, is out of sight for a while and comes down steeply. Where it is t seconds after its launch; null while it is too high to be seen or hit
export function bmAt(m, t) {
  if (t < BM.up) return [m.ox, m.oy + t * t * 9, m.oz]; const k = (m.T - t) / BM.down; if (k > 1) return null; return [m.x + k * 45, m.y + k * 165, m.z - k * 45];
}
export const sky = {
  // A missile is close to aircraft t. It throws a flare if it has one left, and the missile follows it: one flare, one missile. So the first ones always miss and those that come after them always hit.
  // Luck had no place here, one battery took down three planes in a row and let the next three pass. Only a fighter's missile may see through it.
  lure(q, t) {
    q.seen = 1; if (!(t.flares > 0) || !(t.alt > 3)) return; t.flares--; if (!(t.flareT > this.time)) { t.flareT = this.time + FLARE.burn; this.ev('flares', { e: t });
      if (!t.d.role && !t.moving) { const l = hyp(t.x - q.src.x, t.z - q.src.z) || 1, s = this.rnd() < .5 ? 1 : -1; t.dashT = this.time + FLARE.dash; t.dashX = (t.z - q.src.z) / l * s; t.dashZ = -(t.x - q.src.x) / l * s; } }
    if (this.rnd() < FLARE.fool * (q.w.sharp || 1) /* a fighter's missile is harder to fool */) { q.tid = 0; q.x = t.x; q.z = t.z; q.y = t.y - 1; }
  },
  // at home the crew fills the dispensers again
  refill(u) { if (!u.d.flares || u.flares >= u.d.flares) return true; u.flareW = (u.flareW || 0) + DT; if (u.flareW >= FLARE.refill) { u.flareW = 0; u.flares++; } return false; },
  // e: who fires it. big: the one from the missile site
  launch(e, pid, wid, x, z, big) {
    const d = hyp(x - e.x, z - e.z), m = { id: this.nextId++, wid, p: pid, src: e, big: big ? 1 : 0, hp: big ? 2 : 1, ox: e.x, oy: e.y + (big ? 6 : 4), oz: e.z, x, y: Math.max(0, this.h(x, z)), z, t: 0, T: big ? 11 : BM.up + BM.down + d / 60, by: [] }; this.bms.push(m); this.bmBy |= 1 << pid; this.ev('launch', { e, x, z, m }); return m;
  },
  tickBms() {
    for (const m of this.bms.slice()) {
      m.t += DT; const left = m.T - m.t; /* whoever fired the big one watches it come down and sees what it did */ if (m.big && !m.eye && left < 1.6) { m.eye = 1; this.players[m.p].reveals.push({ x: m.x, z: m.z, r: 38, until: this.time + 20 }); } if (left <= 0) { this.bms.splice(this.bms.indexOf(m), 1); const w = WEAPONS[m.wid]; if (m.big) this.blast(m.x, m.z, 26, 1500, 'demo', m.p, 'missile'); else this.blast(m.x, m.z, w.splash, w.dmg, w.wh, m.p, m.wid, m.src); continue; }
      if (left < BM.down * .8 && this.tick % 3 === 0) this.shootAt(m);
    }
  },
  // Launchers made for it, and against the small ones anything else with guided missiles or fast guns. Each fires once at each missile. How soon it
  // can take on the next one (`bmT`) has nothing to do with its guns: a battery has several missiles ready, and shooting at aircraft does not blind it
  shootAt(m) {
    const go = (e, wid, R, fool, n = 1) => { if (m.by.includes(e.id) || e.bmT > this.time) return; const w = WEAPONS[wid]; if (hyp(e.x - m.x, e.z - m.z) > R) return;
      let T = .6, p = null; for (let i = 0; i < 4; i++) { p = bmAt(m, m.t + T); if (!p || m.t + T > m.T - .12) return; T = Math.max(.15, len3(p[0] - e.x, p[1] - e.y - 3, p[2] - e.z) / (w.p === 'missile' ? w.speed : 400)); } if (m.t + T > m.T - .12) return;
      m.by.push(e.id); e.bmT = this.time + (BM.again[wid] ?? w.cd); for (let i = 0; i < n; i++) { const ok = this.rnd() < fool, off = ok ? 0 : 5, a = this.rnd() * 6.28, o = { e, w: wid, x: p[0] + cos(a) * off, y: p[1], z: p[2] + sin(a) * off, id: 0, up: 1 }; this.ev('fire', o); this.projs.push({ w, wid, x: o.x, y: o.y, z: o.z, tid: 0, bm: m.id, ok, src: e, p: e.p, dmg: 0, t: 0, T: T + i * .12, ev: o }); } };
    for (const b of this.blds) if (this.enemy(b.p, m.p) && b.build >= 1) { const s = b.d.shield; if (s) { if (this.powered(this.players[b.p])) go(b, s, WEAPONS[s].range, WEAPONS[s].hit, 2); } else if (!m.big) for (const k of b.d.wp) if (BM.luck[k] && !(b.d.pow < 0 && !this.powered(this.players[b.p]))) { go(b, k, WEAPONS[k].range * .9, BM.luck[k], BM.shots[k]); break; } }
    if (!m.big) for (const u of this.units) if (!u.inside && this.enemy(u.p, m.p)) for (const k of u.d.w) if (BM.luck[k]) { go(u, k, WEAPONS[k].range * .9, BM.luck[k], BM.shots[k]); break; }
  },
  // an interceptor has arrived
  meet(q) {
    const m = this.bms.find((o) => o.id === q.bm); if (!m && q.ok) return; if (q.w.p === 'missile') this.ev('hit', { x: q.x, y: q.y, z: q.z, w: q.wid, id: 0 }); if (!m || !q.ok) return;
    if (--m.hp <= 0) { this.bms.splice(this.bms.indexOf(m), 1); this.ev('downed', { m, x: q.x, y: q.y, z: q.z, p: q.p }); }
  },
  // A missile truck drives until its target is in range, sets up, fires one missile and folds up again before it can move. Returns true while it must not move
  tickTel(u) {
    const o = u.order, w = WEAPONS[u.d.w[0]]; if (u.cd[0] > 0) u.cd[0] -= DT; const go = o.t === 'shell', d = go ? hyp(o.x - u.x, o.z - u.z) : 0, R = this.range(u, w), here = go && d <= R && d >= w.min;
    if (here) { u.path = null; u.wantPath = false; if (u.spd < .3) { u.up = Math.min(1, (u.up || 0) + DT / u.d.setup); if (u.up >= 1 && u.cd[0] <= 0) { u.cd[0] = w.cd * (.96 + this.rnd() * .08); const a = this.rnd() * 6.28, r = Math.sqrt(this.rnd()) * w.spread * (u.d.sure || 1); this.launch(u, u.p, u.d.w[0], o.x + cos(a) * r, o.z + sin(a) * r); u.firedT = this.time; this.nextOrder(u); } } return !!u.up; }
    if (u.up > 0) { if (u.firedT + 1.5 > this.time) return true; u.up = Math.max(0, u.up - DT / (u.d.setup * .6)); return true; }
    if (go && !u.path && !u.wantPath) { if ((o.tries = (o.tries || 0) + 1) > 12 || u.nopath > 2) { u.nopath = 0; this.nextOrder(u); } else if (d < w.min) { const l = d || 1, c = this.freeNear(o.x + (u.x - o.x) / l * w.min * 1.15, o.z + (u.z - o.z) / l * w.min * 1.15, u.type); this.requestPath(u, c.x, c.z); } else { const k = R * .9 / d, c = this.freeNear(o.x + (u.x - o.x) * k, o.z + (u.z - o.z) * k, u.type); this.requestPath(u, c.x, c.z); } } return false;
  },
};
