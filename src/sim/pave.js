// Concrete, and how planes find their way over it. A hangar opens onto a runway or onto concrete that leads to one, and planes stay on the pavement
// as long as there is any. They follow a line with rounded corners (rail), nose along it. Methods of World.
import { hyp, atan2, sin, cos } from './dm.js';
import { CELL, DT, PAVE, END } from './data.js';
import { N, HALF } from './map.js';
import { angDiff, turnTo, cellOf, cellPos } from './world.js';
import { FACE } from './works.js';
import { astar } from './path.js';

const at = (v) => v * CELL - HALF, OUT = 13, ASIDE = 4.4; // how far in front of its stand a plane leaves the hangar, how far it rolls past before it is pushed back in
const dot = (x, z, a) => x * a[0] + z * a[1];

export const paving = {
  paved(x, z) { return this.block[cellOf(z) * N + cellOf(x)] === PAVE; },
  // planes keep to the corners where four paved squares meet: a lane has to be two squares wide
  lane(i) { const b = this.block; return i % N > 0 && i > N && b[i] === PAVE && b[i - 1] === PAVE && b[i - N] === PAVE && b[i - N - 1] === PAVE; },
  laneNear(x, z) { const X = Math.round((x + HALF) / CELL), Z = Math.round((z + HALF) / CELL); let k = -1, bd = 1e9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = (Z + j) * N + X + i; if (!this.lane(q)) continue; const d = hyp(at(X + i) - x, at(Z + j) - z); if (d < bd) { bd = d; k = q; } } return k; },
  // pavement under the whole breadth of a plane, all the way
  smooth(a, b) { const d = hyp(b.x - a.x, b.z - a.z), n = Math.ceil(d); for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / (n || 1), z = a.z + (b.z - a.z) * i / (n || 1); for (const [p, q] of [[2.4, 2.4], [2.4, -2.4], [-2.4, 2.4], [-2.4, -2.4]]) if (!this.paved(x + p, z + q)) return false; } return true; },
  // may a hangar stand here? Two rows of squares in front of its doors must be paved and joined to a runway of the same player
  apron(pid, cx, cz, d, face) {
    const [fx, fz] = FACE[face & 3], n = Math.max(d.w, d.h); for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const x = fx ? fx > 0 ? cx + d.w + q : cx - 1 - q : cx + i, z = fz ? fz > 0 ? cz + d.h + q : cz - 1 - q : cz + i; if (x < 1 || z < 1 || x > N - 2 || z > N - 2 || this.block[z * N + x] !== PAVE) return false; }
    const s = fx ? (cz + (n >> 1)) * N + (fx > 0 ? cx + d.w + 1 : cx - 1) : (fz > 0 ? cz + d.h + 1 : cz - 1) * N + cx + (n >> 1), Q = [s], seen = new Set(Q);
    for (let i = 0; i < Q.length && i < 3000; i++) { const k = Q[i], b = this.ents.get(this.owner[k]); if (b?.d.strip && b.p === pid) return true; for (const o of [k + 1, k - 1, k + N, k - N]) if (!seen.has(o) && this.lane(o)) { seen.add(o); Q.push(o); } } return false;
  },
  // from a to the middle line of a runway, over pavement only: the corners of the way, the last one on that line. null if no pavement leads there
  wayTo(a, r) {
    const A = FACE[r.face || 0], C = [-A[1], A[0]], x = a.x - r.x, z = a.z - r.z, s = dot(x, z, A), on = (q) => Math.abs(dot(q.x - r.x, q.z - r.z, C)) < 1.5 && Math.abs(dot(q.x - r.x, q.z - r.z, A)) < END; if (on(a)) return [{ x: r.x + A[0] * s, z: r.z + A[1] * s }];
    const v = this.laneNear(a.x, a.z), g = Math.max(-5, Math.min(5, Math.round(s / CELL))) * CELL; if (v < 0) return null; const p = astar(N, v % N, v / N | 0, Math.round((r.x + A[0] * g + HALF) / CELL), Math.round((r.z + A[1] * g + HALF) / CELL), (i) => this.lane(i) ? 1 : 0, 6000); if (!p || p.partial) return null;
    const l = []; for (const i of p) { const q = { x: at(i % N), z: at(i / N | 0) }; l.push(q); if (on(q)) break; } return this.pull(a, l);
  },
  // a string pulled tight along these points
  pull(a, l) { const out = []; let i = 0; while (i < l.length) { let j = Math.min(l.length - 1, i + 14); while (j > i && !this.smooth(a, l[j])) j--; out.push(l[j]); a = l[j]; i = j + 1; } return out; },
  // the line itself: [x, z, metres from its start], corners rounded. m of a point: at most so much is cut off it
  rail(P) {
    const l = P.filter((p, i) => !i || hyp(p.x - P[i - 1].x, p.z - P[i - 1].z) > .4), R = []; const add = (x, z) => { const q = R[R.length - 1]; R.push([x, z, q ? q[2] + hyp(x - q[0], z - q[1]) : 0]); };
    l.forEach((p, i) => {
      const a = l[i - 1], b = l[i + 1]; if (!a || !b) return add(p.x, p.z); const d = hyp(p.x - a.x, p.z - a.z), e = hyp(b.x - p.x, b.z - p.z), ux = (p.x - a.x) / d, uz = (p.z - a.z) / d, vx = (b.x - p.x) / e, vz = (b.z - p.z) / e, c = ux * vx + uz * vz; if (c > .998 || c < -.7) return add(p.x, p.z);
      const t = Math.min(6.5 * Math.min(1, 1.3 * (1 - c)), d * .48, e * .48, p.m || 99); for (let k = 0; k <= 7; k++) { const q = k / 7, A = (1 - q) * (1 - q), B = 2 * q * (1 - q), C = q * q; add(A * (p.x - ux * t) + B * p.x + C * (p.x + vx * t), A * (p.z - uz * t) + B * p.z + C * (p.z + vz * t)); }
    }); return R;
  },
  // the place s metres along a line; beyond its ends it goes straight on
  onRail(R, s) { let i = 1; while (i < R.length - 1 && R[i][2] < s) i++; const a = R[i - 1], b = R[i] || a, L = b[2] - a[2] || 1, k = (s - a[2]) / L; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k }; },
  // rolls along its line, at most v fast and only up to `end`; back: pushed, tail first. The nose is a few metres ahead of the wheels, so it swings into a corner
  // early and comes out of it late. True when it has come to the end and looks the right way
  ride(u, v, end = 1e9, back = 0) {
    const R = u.rail, L = R[R.length - 1][2]; end = Math.min(end, L); const p = this.onRail(R, u.s + 2.2), q = this.onRail(R, u.s - 2.2), n = this.onRail(R, u.s + 8), want = atan2(p.x - q.x, p.z - q.z) + (back ? Math.PI : 0), off = Math.abs(angDiff(u.hd, want));
    if (!back) { const bend = Math.abs(angDiff(want, atan2(n.x - p.x, n.z - p.z))); if (u.s + 3 < L) v *= 1 - .55 * Math.min(1, bend / 1.1); } if (off > .4) v *= Math.max(0, 1 - (off - .4) * 2.2); v = Math.min(v, Math.sqrt(6 * Math.max(0, end - u.s)) + .25);
    if (!back && !(u.push > this.time)) { let wait = false; this.near(u.x, u.z, 13, (o) => { if (o !== u && o.d.role && !(o.alt > 2) && o.p === u.p && (o.ph === 'taxi' || o.ph === 'in') && Math.abs(angDiff(atan2(o.x - u.x, o.z - u.z), u.hd)) < .8) wait = true; }); if (wait) { v = 0; if ((u.held = (u.held || 0) + DT) > 4) { u.held = 0; u.push = this.time + 4; } } else u.held = 0; } // two that face each other must get past in the end
    u.hd = turnTo(u.hd, want, 1.25 * DT); u.spd += Math.max(-7 * DT, Math.min(3.4 * DT, v - u.spd)); if (u.spd < 0) u.spd = 0; u.s = Math.min(end, u.s + u.spd * DT); const g = this.onRail(R, u.s); u.x = g.x; u.z = g.z; this.tarmac(u); u.moving = u.spd > .3 || off > .05; this.hashMove(u); return end - u.s < .06 && (end < L || off < .04);
  },
  // Out of the hangar and onto a runway, to the side on which more of it lies ahead. u.hold: so far it may roll while the runway is taken. False if there is none
  depart(u, b) {
    const S = this.stand(b, u.bay, OUT), l = this.runways(u.p).map((r) => ({ r, d: hyp(r.x - b.x, r.z - b.z) + (r.busy > this.time ? 25 : 0) })).sort((p, q) => p.d - q.d || p.r.id - q.r.id); if (!l.length) return false; let r = null, W = null; for (const q of l) if (W = this.wayTo(S, q.r)) { r = q.r; break; }
    if (!r) { r = l[0].r; const A = FACE[r.face || 0], s = Math.max(-14, Math.min(14, dot(S.x - r.x, S.z - r.z, A))), e = { x: r.x + A[0] * s, z: r.z + A[1] * s }; W = this.cross(S, e); } // the concrete is gone: over the grass
    const E = W[W.length - 1], F = this.frame(r, dot(E.x - r.x, E.z - r.z, FACE[r.face || 0]) > .5 ? 2 : 0); u.rw = r.id; u.back = dot(F.ax, F.az, FACE[r.face || 0]) < 0 ? 2 : 0; u.rail = this.rail([this.stand(b, u.bay), { ...S, m: 3.5 }, ...W, { x: E.x + F.ax * 7, z: E.z + F.az * 7 }]); u.s = 0; u.spd = 0;
    u.hold = 1e9; for (const [x, z, s] of u.rail) if (this.owner[cellOf(z) * N + cellOf(x)] === r.id) { u.hold = Math.max(0, s - 7); break; } if (u.hold < OUT) u.hold = 0; return true;
  },
  // where along runway r the way to hangar b leaves it, in metres from its middle. Kept for a while: a plane on its approach asks all the time
  exit(r, b) { if (!b.ex || b.ex.r !== r.id || b.ex.t < this.time) { const A = FACE[r.face || 0], W = this.wayTo(this.stand(b, 0, OUT), r), e = W ? W[W.length - 1] : b; b.ex = { r: r.id, t: this.time + 6, s: dot(e.x - r.x, e.z - r.z, A) }; } return b.ex.s; },
  // Home from where it stands: past its own doors, then backwards in. r: the runway it has just landed on, or none
  arrive(u, b, r) {
    const S = this.stand(b, u.bay, OUT), D = this.stand(b, u.bay), f = FACE[b.face || 0], c = [f[1], -f[0]], P = [{ x: u.x, z: u.z }], R = []; let W = r && this.wayTo(S, r); /* it cannot stop in time: past the exit, turn round, and back */ const past = (F, need) => { const on = (u.x - F.x) * F.ax + (u.z - F.z) * F.az, d = Math.max(6, Math.min(need, 2 * END - on)), q = { x: u.x + F.ax * d, z: u.z + F.az * d }; R.push(P[0], q); P[0] = q; }, stop = u.spd * u.spd / 8 + 4;
    if (W) { W.reverse(); const F = this.glide(r, b), e = (W[0].x - u.x) * F.ax + (W[0].z - u.z) * F.az; if (e < (u.spd * u.spd - 81) / 9 + 4) past(F, stop); P.push(...W); }
    else { const v = this.laneNear(u.x, u.z), w = this.laneNear(S.x, S.z), p = v >= 0 && w >= 0 && astar(N, v % N, v / N | 0, w % N, w / N | 0, (i) => this.lane(i) ? 1 : 0, 8000); W = p && !p.partial ? this.pull(P[0], p.map((i) => ({ x: at(i % N), z: at(i / N | 0) }))) : null; if (W) P.push(...W.slice(0, -1)); else { if (r) past(this.glide(r, b), stop); P.push(...this.cross(P[P.length - 1], S).slice(0, -1)); } }
    const q = P[P.length - 1], s = dot(S.x - q.x, S.z - q.z, c), k = s < -2 || s <= 2 && !this.paved(S.x + c[0] * ASIDE, S.z + c[1] * ASIDE) ? -1 : 1; P.push(S); const Q = { x: S.x + c[0] * k * ASIDE, z: S.z + c[1] * k * ASIDE }; if (this.passable(cellOf(Q.z) * N + cellOf(Q.x), false)) P.push(Q);
    u.rail = this.rail(P); u.s = 0; u.next = null; u.leave = 0; if (r) for (const [x, z, s] of u.rail) if (this.owner[cellOf(z) * N + cellOf(x)] === r.id) u.leave = s + 5; const e = P[P.length - 1]; u.dockRail = this.rail(e === S ? [S, D] : [e, { ...S, m: 4.5 }, D]); if (R.length) { u.next = u.rail; u.rail = this.rail(R); }
  },
  // soldiers and vehicles that stand about on the pavement make room for a plane that comes along
  makeWay(u) { for (const o of this.units) if (!o.d.alt && !o.inside && o.order.t === 'idle' && !this.enemy(o.p, u.p) && Math.abs(o.x - u.x) < 34 && Math.abs(o.z - u.z) < 34 && this.paved(o.x, o.z)) { const X = cellOf(o.x), Z = cellOf(o.z); let to = null, bd = 1e9; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const x = X + i, z = Z + j, k = z * N + x, d = i * i + j * j; if (d < bd && x > 0 && z > 0 && x < N - 1 && z < N - 1 && this.block[k] !== PAVE && this.passable(k, false)) { bd = d; to = { x: cellPos(x), z: cellPos(z) }; } } if (to) this.setOrder(o, { t: 'move', x: to.x, z: to.z }); } },
};
