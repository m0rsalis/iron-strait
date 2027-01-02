// Strongpoints: a few places between the bases that soldiers take by standing on them. Whoever holds one is paid for it, so an army that stays at home falls behind.
// Methods of World, kept in a file of their own.
import { hyp } from './dm.js';
import { N, HALF } from './map.js';
import { DT } from './data.js';
import { KINDS, kindsOf } from './kinds.js';
// r: how near counts; take: seconds one squad needs to raise its flag, and as long again to pull down somebody else's; pay: supplies a second for each; base: no nearer to a base than that, and `wide` for the next point; pile: nor to a supply dump
export const POINT = { r: 13, take: 9, fast: 2, pay: 9, base: 92, wide: 66, pile: 24, edge: 26 };
// how many a map gets: three for up to four players, so that one place more or less decides and nobody has to be everywhere; with more players it goes by the size in squares
export const pointsOf = (n, seats = 4) => (seats <= 4 || n <= 128 ? 3 : n <= 160 ? 5 : 7);
export const HOLD = 900; // a side that holds everything needs so many seconds to win by it; with half of it twice as long
// The places: the middle of the map first, then pairs that lie opposite each other, so that nobody has a shorter way. Every pair goes where there is most room to all that is there already
export function sites(w) {
  const m = w.map, cell = (v) => Math.floor((v + HALF) / 4), at = (c) => c * 4 + 2 - HALF, S = m.starts, out = [], land = new Int8Array(N * N), q = [];
  for (const c of [w.freeNear(S[0].x + 14, S[0].z + 14, 'rifle')]) { const k = cell(c.z) * N + cell(c.x); land[k] = 1; q.push(k); } while (q.length) { const k = q.pop(); for (const d of [1, -1, N, -N]) if (!land[k + d] && k + d > N && k + d < N * N - N && w.passable(k + d, false)) { land[k + d] = 1; q.push(k + d); } }
  if (S.some((s) => { const c = w.freeNear(s.x + 14, s.z + 14, 'rifle'); return !land[cell(c.z) * N + cell(c.x)]; })) return out; // islands: nobody can walk there
  // room to stand and to fight: firm, even ground without woods, houses or water all around
  const open = (x, z) => { const cx = cell(x), cz = cell(z); if (Math.max(Math.abs(x), Math.abs(z)) > HALF - POINT.edge) return 0; let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = (cz + j) * N + cx + i; if (land[k] && !w.owner[k]) n++; else if (Math.abs(i) < 2 && Math.abs(j) < 2) return 0; } const h = w.h(x, z); for (const [i, j] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) if (Math.abs(w.h(x + i, z + j) - h) > 1.4) return 0; return n / 25; };
  const far = (x, z) => S.every((s) => hyp(s.x - x, s.z - z) > POINT.base) && m.nodes.every((n) => hyp(n.x - x, n.z - z) > POINT.pile), room = (x, z) => Math.min(...S.map((s) => hyp(s.x - x, s.z - z) * .8), ...out.map((p) => hyp(p.x - x, p.z - z)), hyp(x, z) * 2 || 1e3);
  let b = null, bs = 1e9; const seek = (isle) => { for (let z = -44; z <= 44; z += 4) for (let x = -44; x <= 44; x += 4) { const X = at(cell(x)), Z = at(cell(z)), o = open(X, Z), d = hyp(X, Z) - o * 12; if (o > .7 && far(X, Z) && d < bs) { bs = d; b = { x: X, z: Z, ...(isle && { isle: 1 }) }; } } }; seek();
  const most = pointsOf(N, S.length); // no room in the middle that anybody can walk to, and there are to be three: then an island there, if there is one. It is as far for everybody, and whoever wants it needs boats or helicopters
  if (!b && most === 3) { const was = land.slice(); for (let k = 0; k < N * N; k++) land[k] = w.passable(k, false) ? 1 : 0; seek(1); land.set(was); } if (b) out.push(b);
  while (out.length + 2 <= most) {
    b = null; bs = 0; for (let j = 6; j < N - 6; j += 2) for (let i = 6; i < N - 6; i += 2) { const x = at(i), z = at(j); if (x + z * .001 < 0 || !far(x, z)) continue; const d = Math.min(room(x, z), room(-x, -z)); if (d < POINT.wide || hyp(x, z) * 2 < POINT.wide) continue; const o = Math.min(open(x, z), open(-x, -z)); if (o < .7) continue; const road = m.roadCell?.[j * N + i] ? 6 : 0, s = Math.min(d, 150) + o * 14 + road; if (s > bs) { bs = s; b = { x, z }; } }
    if (!b) break; out.push(b, { x: -b.x, z: -b.z });
  }
  return out;
}
export const ground = {
  // p: the player who holds it, -1 nobody; up: how far the flag of side `by` is up, 0 to 1; hot: two sides are there at once
  layPoints() {
    this.points = !this.cfg.hold /* annihilation: only the enemy counts */ || this.map.starts.length < 2 || this.alone ? [] : sites(this).map((s, i, l) => ({ id: i, kind: kindsOf(this.cfg.map?.id, l.length)[i], ...(s.isle && { isle: 1 }), x: s.x, z: s.z, y: this.h(s.x, s.z), p: -1, by: -1, up: 0, hot: false })); this.score = {}; for (const p of this.players) this.score[p.team] = 0;
    for (const o of this.points) { const cx = Math.floor((o.x + HALF) / 4), cz = Math.floor((o.z + HALF) / 4); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) this.nobuild[(cz + j) * N + cx + i] = 1; }
  },
  tickPoints() {
    const T = DT * 5; for (const o of this.points) {
      const men = new Map(), arms = new Set(), who = new Map(); this.near(o.x, o.z, POINT.r, (u) => { if (u.dead || u.inside || u.d.alt || u.p < 0 || !u.d.w.length || !this.players[u.p].alive) return; const t = this.players[u.p].team; arms.add(t); if (u.d.cls === 'inf') { men.set(t, (men.get(t) || 0) + 1 / (u.d.squad || 1)); /* in squads: those of the two sides differ in size */ who.set(u.p, (who.get(u.p) || 0) + 1); } });
      const own = o.p < 0 ? -1 : this.players[o.p].team; o.hot = arms.size > 1; if (o.p >= 0 && !this.players[o.p].alive) { this.ev('point', { i: o.id, p: -1, was: o.p, x: o.x, z: o.z }); o.p = -1; o.by = -1; o.up = 0; } if (o.hot) continue;
      const t = men.size === 1 ? [...men.keys()][0] : -1; if (t < 0) { if (own < 0) { o.up = Math.max(0, o.up - T / POINT.take); if (!o.up) o.by = -1; } else o.up = Math.min(1, o.up + T / POINT.take); continue; }
      const v = T / POINT.take * Math.min(POINT.fast, Math.max(.34, men.get(t))); if (t === own) { o.up = Math.min(1, o.up + v); continue; }
      if (o.by >= 0 && o.by !== t) { o.up -= v; if (o.up <= 0) { o.up = 0; o.by = t; if (o.p >= 0) { this.ev('point', { i: o.id, p: -1, was: o.p, x: o.x, z: o.z }); o.p = -1; } } continue; }
      o.by = t; o.up += v; if (o.up >= 1) { o.up = 1; let b = -1, n = 0; for (const [p, k] of who) if (this.players[p].team === t && k > n) { n = k; b = p; } o.p = b; this.ev('point', { i: o.id, p: b, was: -1, x: o.x, z: o.z }); }
    }
    for (const o of this.points) this.tickKind(o, T);
    if (this.points.length) for (const o of this.points) if (o.p >= 0) { const p = this.players[o.p]; this.earn(p, (KINDS[o.kind]?.pay ?? POINT.pay) * T); this.score[p.team] += T / this.points.length; }
    if (this.points.length && !this.over) for (const t in this.score) if (this.score[t] >= HOLD) { this.over = { team: +t, t: this.time, held: 1 }; this.ev('over', { team: +t, held: 1 }); break; }
  },
};
