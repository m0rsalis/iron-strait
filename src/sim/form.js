// Groups move in formation. A group that is sent somewhere gets one way for all of it (one search instead of one for everybody), and every unit a place
// beside and behind the middle of that way: armour in front in a shallow wedge, soldiers in the gaps just behind it, light vehicles on the flanks and in the
// second line, guns, repair and anti-air at the back. Nobody waits for the others before setting off. Whoever is ahead of its place goes slower,
// whoever is behind hurries a little. Where the ground leaves no room the places draw together until one drives behind the other, and open again after it.
import { hyp, sq, atan2 } from './dm.js';
import { WEAPONS, PAVE } from './data.js';
import { N } from './map.js';
import { cellOf, turnTo, angDiff, DITCH, WIRE } from './world.js';

const STEP = 4;             // metres between two points of the way
const WIDE = 11, DEEP = 13; // from one vehicle to the next: a tank is drawn nine metres long and four and a half wide
const FILE = 6, LANE = 5.6; // squads among themselves; what one column of vehicles needs in a narrow place
const FOLD = .72;           // with less than this share of its width a group goes in columns
const LOST = 45;            // whoever is that far behind catches up alone, nobody waits for him
const EVERY = 4;            // ticks between two looks at a formation
// 0 armour, 1 light vehicles, 2 soldiers, 3 what belongs behind the others
const rowOf = (d) => d.lays || d.aid || d.mend || d.deploy || d.setup || d.still && d.w.some((k) => WEAPONS[k].p === 'arc') || d.w.length && d.w.every((k) => k === 'flak' || k === 'manpad') ? 3 : d.cls === 'inf' ? 2 : d.crush ? 0 : 1;
export const marches = (u) => (u.d.cls === 'inf' || u.d.cls === 'veh') && !u.d.harv;
const split = (l, most) => { const k = Math.ceil(l.length / most), r = []; for (let i = 0, a = 0; i < k; i++) { const n = Math.ceil((l.length - a) / (k - i)); r.push(l.slice(a, a + n)); a += n; } return r; };

// Places for a group. Each of G: { k: its row, f: how far ahead it is now, s: how far to the left or right }. Gives each l (to the side) and b (behind the point)
export function places(G) {
  const by = (k) => G.filter((g) => g.k === k).sort((p, q) => q.f - p.f || p.i - q.i), H = by(0), I = by(2), B = by(3); let L = by(1); const cars = G.reduce((n, g) => n + (g.car ? 1 : 0), 0);
  const rows = [], gaps = [], put = (l, b, w, n = l.length) => { l.sort((p, q) => p.s - q.s || p.i - q.i).forEach((g, i) => { g.l = (i - (n - 1) / 2) * w; g.b = b; }); };
  const cols = Math.max(Math.min(5, H.length || L.length), Math.min(6, Math.round(Math.sqrt(cars + I.length * .5) * 1.35)), 2); let b = 0;
  // every line stands in the gaps of the one before, so that its vehicles can get past those that are still in front of them
  let odd = 0; const step = (l) => { const s = rows.length && l.length % 2 === odd ? WIDE / 2 : 0; if (s) for (const g of l) g.l += s * side; if (s) side = -side; return s; }; let side = 1;
  const line = (l) => { put(l, b, WIDE); const s = step(l) * -side; odd = (l.length + (s ? 1 : 0)) % 2; for (let i = 0; i <= l.length; i++) gaps.push({ l: (i - l.length / 2) * WIDE + s, b: b + FILE + .5, r: rows.length }); rows.push(l); b += DEEP; };
  for (const l of split(H, cols)) line(l);
  // two light ones watch the flanks of the armour
  if (H.length && L.length > 1) { const n = rows[0].length, F = L.slice(0, 2).sort((p, q) => p.s - q.s || p.i - q.i); L = L.slice(2); F.forEach((g, i) => { g.l = (i ? 1 : -1) * (n + 1) / 2 * WIDE; g.b = 5; }); }
  for (const l of split(L, cols)) line(l);
  // soldiers: the gaps behind the first line, from the middle outwards, then those behind the next
  gaps.sort((p, q) => p.r - q.r || Math.abs(p.l) - Math.abs(q.l) || p.l - q.l); const at = gaps.slice(0, I.length), left = I.slice(at.length);
  for (let i = 0; i < at.length;) { let j = i; while (j < at.length && at[j].r === at[i].r) j++; const g = at.slice(i, j).sort((p, q) => p.l - q.l), l = I.slice(i, j).sort((p, q) => p.s - q.s || p.i - q.i); l.forEach((q, n) => { q.l = g[n].l; q.b = g[n].b; }); i = j; }
  if (at.length && gaps[at.length - 1].r === rows.length - 1) b += 1.5;
  for (const l of split(left, Math.max(3, cols))) { put(l, b, FILE + 1.5); b += FILE + 1.5; }
  for (const g of G) if (g.k < 3) g.b += Math.abs(g.l) * .2; // the point of the wedge
  if (rows.length || left.length) b += 1; for (const l of split(B, cols)) { if (l.some((g) => g.car)) { put(l, b, WIDE); step(l); odd = 1 - odd; } else put(l, b, FILE + 1.5); b += DEEP; }
  return G;
}

export const forming = {
  // Orders for a group. False if these do not make a formation: a single unit or squad, or no way there; then command() sends them as it always did
  formUp(pid, us, o, give) {
    const by = new Map(); for (const u of us) { const k = u.sq || -u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); } if (by.size < 2) return false;
    // told the same again: they are on their way already
    const f0 = us[0].order.f, was = !o.queue && f0 && this.forms.get(f0); if (was && was.t === o.t && sq(was.x - o.x) + sq(was.z - o.z) < 4 && us.every((u) => u.order.f === f0 && !u.queue.length)) return true;
    const from = (u) => { if (!o.queue || u.order.t === 'idle') return u; for (let i = u.queue.length - 1; i >= -1; i--) { const q = i < 0 ? u.order : u.queue[i]; if (q.x !== undefined) return q; } return u; };
    const mid = (k) => { const l = us.map((u) => from(u)[k]).sort((a, b) => a - b); return l[l.length >> 1]; }, mx = mid('x'), mz = mid('z'), cars = us.filter((u) => u.d.cls === 'veh'), foot = !cars.length;
    let lead = null, bd = 1e9; for (const u of foot ? us : cars) { const p = from(u), d = sq(p.x - mx) + sq(p.z - mz); if (d < bd) { bd = d; lead = u; } }
    const a = from(lead), g = { id: 0, d: lead.d, p: pid, x: a.x, z: a.z, gx: o.x, gz: o.z, wide: Math.min(2.4, .4 + (foot ? 0 : cars.length * .15)) }; this.solvePath(g); if (!g.path?.length || g.walled) return false; const e = g.path[g.path.length - 1]; if (sq(e.x - g.gx) + sq(e.z - g.gz) > 4) return false;
    const F = { id: ++this.formN, p: pid, t: o.t, x: o.x, z: o.z, foot, mem: [], at: [], V: 0 }, pts = [{ x: a.x, z: a.z }, ...g.path], cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); const L = F.L = cum[cum.length - 1];
    // which way it goes at first: over the first twenty metres, or the way they look if it is only a step
    let hx = o.x - mx, hz = o.z - mz; if (L > 6) { const s = Math.min(20, L); let i = 1; while (i < pts.length - 1 && cum[i] < s) i++; const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); hx = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k - a.x; hz = pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k - a.z; } { const h = hyp(hx, hz); if (h > .01) { hx /= h; hz /= h; } else { hx = 0; hz = 1; } }
    let i = 0; const G = [...by.values()].map((m) => { let x = 0, z = 0; for (const u of m) { const p = from(u); x += p.x; z += p.z; } x = x / m.length - a.x; z = z / m.length - a.z; return { m, i: i++, k: rowOf(m[0].d), car: m[0].d.cls === 'veh', f: x * hx + z * hz, s: x * hz - z * hx }; }); places(G);
    const wide = Math.max(...G.map((q) => q.l)) - Math.min(...G.map((q) => q.l)), shift = (Math.max(...G.map((q) => q.l)) + Math.min(...G.map((q) => q.l))) / 2; for (const q of G) q.l -= shift; F.wide = wide; this.survey(F, pts, cum, hx, hz, Math.max(...G.map((q) => q.b)) + 12);
    // everybody's place at the end, from the front to the back. Where it is narrow they stand further apart in depth instead
    const own = this.nodes.map((n) => ({ x: n.x, z: n.z, car: true })) /* nobody parks in the supply crates */, cells = new Set(); G.sort((p, q) => p.b - q.b || p.i - q.i);
    for (const q of G) {
      let P; for (let n = 0; n < 60; n++, q.b += 2) { P = this.placeAt(F, L - q.b, q.l, 0); if (!own.some((w) => sq(w.x - P.x) + sq(w.z - P.z) < (q.car && w.car ? 64 : q.car || w.car ? 27 : 30))) break; } own.push({ x: P.x, z: P.z, car: q.car }); F.at.push([P.x, P.z, q.car ? 1 : 0]);
      // the men of a squad keep loose ranks inside its place: nobody stands exactly in line
      const n = q.m.length, c = Math.min(n, 3), side = (u) => { const p = from(u); return p.x * hz - p.z * hx; }; if (n > 1) q.m.sort((x, y) => side(x) - side(y) || x.id - y.id);
      q.m.forEach((u, k) => { const h = k / c | 0, w = Math.min(c, n - h * c), dl = n > 1 ? (k % c - (w - 1) / 2) * 2.1 + (u.id * 7 % 11 - 5) * .09 : 0, db = n > 1 ? h * 2.1 + (u.id * 5 % 9 - 4) * .13 : 0; let s = this.placeAt(F, L - q.b - db, q.l, dl);
        for (let f = .75; f >= 0 && !this.passAt(s.x, s.z, u); f -= .25) s = this.placeAt(F, L - q.b - db, q.l * f, dl * f); if (!this.passAt(s.x, s.z, u)) { const c = this.freeNear(s.x, s.z, u.type, 10, false); s = { ...s, x: c.x, z: c.z }; } while (cells.has((s.x | 0) + ',' + (s.z | 0))) s.x += 2; cells.add((s.x | 0) + ',' + (s.z | 0));
        F.mem.push({ id: u.id, l: q.l, e: dl, b: q.b + db, k: F.M }); give(u, { t: u.d.w.length ? o.t : 'move', x: s.x, z: s.z, cap: 0, f: F.id, a: s.a }); });
    }
    this.forms.set(F.id, F); return true;
  },
  // Can the group's vehicles (or soldiers, if it has nothing else) stand on this square without being held up
  roomy(k, foot, bad) { const b = this.block[k]; return !(bad?.has(k)) && (foot ? this.passable(k, true) && b !== WIRE : !b || b === PAVE); },
  // what a square costs a group: more where something solid stands within six squares of it, the more vehicles there are, so that it goes round a village and down the middle of a clearing
  roomier(cost, foot, q) { const bl = this.block, shut = (k) => { const b = bl[k]; return b && b !== PAVE && !(foot && b === 2) ? 1 : 0; }, end = N * N, at = (k) => k < 0 || k >= end ? 0 : shut(k); return (k, from) => { const c = cost(k, from); return c && c * (1 + q * (.3 * (at(k - 3) + at(k + 3) + at(k - 3 * N) + at(k + 3 * N)) + .2 * (at(k - 6) + at(k + 6) + at(k - 6 * N) + at(k + 6 * N)) + .15 * (at(k - 1) + at(k + 1) + at(k - N) + at(k + N)))); }; },
  // The way, point by point: where it runs, which way it looks, how much room there is and where its middle lies
  survey(F, pts, cum, hx, hz, back) {
    const n = Math.max(2, Math.ceil(F.L / STEP) + 1), M = F.M = Math.ceil(back / STEP), T = M + n, d = F.L / (n - 1); F.step = d || STEP; const [X, Z, A, B, C, W] = [0, 0, 0, 0, 0, 0].map(() => new Float64Array(T)), near = new Uint8Array(T); const bad = this.mined({ d: { cls: F.foot ? 'inf' : 'veh' }, p: F.p }), ok = (x, z) => Math.abs(x) < this.map.HALF - 3 && Math.abs(z) < this.map.HALF - 3 && this.roomy(cellOf(z) * N + cellOf(x), F.foot, bad);
    for (let i = 0, j = 1; i < n; i++) { const s = i * d; while (j < pts.length - 1 && cum[j] < s) j++; const t = Math.min(1, (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1)); X[M + i] = pts[j - 1].x + (pts[j].x - pts[j - 1].x) * t; Z[M + i] = pts[j - 1].z + (pts[j].z - pts[j - 1].z) * t; }
    // corners are cut round, as far as the ground allows
    for (let r = 0; r < 14; r++) { let px = X[M], pz = Z[M]; for (let i = M + 1; i < T - 1; i++) { const x = (px + X[i] * 2 + X[i + 1]) / 4, z = (pz + Z[i] * 2 + Z[i + 1]) / 4; px = X[i]; pz = Z[i]; if (ok(x, z)) { X[i] = x; Z[i] = z; } } }
    for (let i = M; i < T; i++) { const p = Math.max(M, i - 3), q = Math.min(T - 1, i + 3), x = X[q] - X[p], z = Z[q] - Z[p], l = hyp(x, z); A[i] = l > .1 ? x / l : hx; B[i] = l > .1 ? z / l : hz; }
    for (let i = 0; i < 3 && M + i < T; i++) { const x = A[M + i] * i + hx * (3 - i), z = B[M + i] * i + hz * (3 - i), l = hyp(x, z) || 1; A[M + i] = x / l; B[M + i] = z / l; } // the first step of a way may well go to the side
    for (let i = M - 1; i >= 0; i--) { A[i] = A[M]; B[i] = B[M]; X[i] = X[i + 1] - A[M] * F.step; Z[i] = Z[i + 1] - B[M] * F.step; }
    const far = F.wide / 2 + 14, edge = F.foot ? .8 : 1.6, room = (i, s) => { let l = 0; while (l < far && ok(X[i] + B[i] * s * (l + 2), Z[i] - A[i] * s * (l + 2))) l += 2; return l; };
    const lo = new Float64Array(T), hi = new Float64Array(T); for (let i = 0; i < T; i++) { if (!ok(X[i], Z[i])) continue; const l = room(i, -1), r = room(i, 1), e = Math.min(edge, (l + r) / 2); lo[i] = -l + e; hi[i] = r - e; if (lo[i] > hi[i]) lo[i] = hi[i] = (lo[i] + hi[i]) / 2; W[i] = Math.min(F.wide, hi[i] - lo[i]); }
    // it draws together before a narrow place, not in it, and does not open at once behind it
    for (let i = 1; i < T; i++) W[i] = Math.min(W[i], W[i - 1] + F.step * .9); for (let i = T - 2; i >= 0; i--) W[i] = Math.min(W[i], W[i + 1] + F.step * .9);
    const inside = (i) => { C[i] = Math.max(lo[i] + W[i] / 2, Math.min(hi[i] - W[i] / 2, C[i])); }; for (let i = 0; i < T; i++) inside(i); for (let r = 0; r < 6; r++) { let p = C[0]; for (let i = 1; i < T - 1; i++) { const c = (p + C[i] * 2 + C[i + 1]) / 4; p = C[i]; C[i] = c; inside(i); } }
    for (let i = 0; i < T; i++) if (W[i] < Math.min(F.wide * FOLD - .01, LANE * 2)) for (let j = Math.max(0, i - 8); j <= Math.min(T - 1, i + 3); j++) near[j] = 1;
    F.X = X; F.Z = Z; F.A = A; F.B = B; F.C = C; F.W = W; F.near = near;
  },
  // which column somebody with this place to the side drives in where there is little room; -1: there is enough
  laneAt(F, i, l) { const w = F.W[i]; if (w >= F.wide * FOLD - .01) return -1; const m = 1 + Math.floor(w / LANE); return Math.max(0, Math.min(m - 1, Math.floor((l / (F.wide || 1) + .5) * m))); },
  sideAt(F, i, l, e) { const w = F.W[i], j = this.laneAt(F, i, l); if (j < 0) return F.C[i] + (F.wide ? l * w / F.wide : 0) + e; const m = 1 + Math.floor(w / LANE), h = w / 2 + 1; return F.C[i] + Math.max(-h, Math.min(h, (m > 1 ? (j / (m - 1) - .5) * w : 0) + e)); },
  // the place at s metres along the way, l to the side, with e inside a squad
  placeAt(F, s, l, e) { const T = F.X.length, q = Math.max(0, Math.min(T - 1, s / F.step + F.M)), i = Math.min(T - 2, Math.floor(q)), t = q - i, c = this.sideAt(F, i, l, e) * (1 - t) + this.sideAt(F, i + 1, l, e) * t, a = F.A[i] * (1 - t) + F.A[i + 1] * t, b = F.B[i] * (1 - t) + F.B[i + 1] * t; return { x: F.X[i] * (1 - t) + F.X[i + 1] * t + b * c, z: F.Z[i] * (1 - t) + F.Z[i + 1] * t - a * c, a: atan2(a, b) }; },

  tickForms() { for (const F of this.forms.values()) if (!F.seen || (this.tick + F.id) % EVERY === 0) { F.seen = 1; this.tickForm(F); } },
  tickForm(F) {
    const T = F.X.length, on = [], q = [], van = [], told = new Set(); F.mem = F.mem.filter((m) => { const u = this.ents.get(m.id); return u && u.p === F.p && !u.inside && (u.order.f === F.id || u.queue.some((o) => o.f === F.id)); }); if (!F.mem.length) return this.forms.delete(F.id); if (!F.mem.some((m) => this.ents.get(m.id).order.f === F.id)) return;
    for (const m of F.mem) {
      const u = this.ents.get(m.id), al = (k) => (u.x - F.X[k]) * F.A[k] + (u.z - F.Z[k]) * F.B[k]; let k = m.k; while (k < T - 1 && al(k + 1) >= 0) k++; if (k === m.k) while (k > 0 && al(k) < 0) k--; m.k = k;
      m.p = (k - F.M) * F.step + al(k); if (!u.sq || !told.has(u.sq)) { told.add(u.sq); q.push(m.p + m.b); if (m.b < DEEP + 8) van.push(m.p + m.b); } /* a squad has one voice, not eight */ if (u.order.f === F.id) on.push([m, u]);
    }
    // where the formation is: the one in the middle decides, the lines in front before all others, and the lost do not count
    q.sort((a, b) => a - b); const lim = q[q.length >> 1] - LOST; let a = 0; while (q[a] < lim) a++; const v = van.sort((a, b) => a - b).filter((x) => x >= lim), R = Math.min(q[a + Math.floor((q.length - a) / 2)], v.length ? v[v.length >> 1] + 3 : 1e9); let V = 99; for (const m of F.mem) if (m.p + m.b >= lim) { const d = this.ents.get(m.id).d; V = Math.min(V, d.cls === 'inf' ? d.speed * 1.08 : d.speed); } F.V = V;
    for (const [m, u] of on) {
      const o = u.order, inf = u.d.cls === 'inf', lag = R - m.p - m.b; o.cap = V * (F.near[m.k] && lag > (inf ? -12 : -30) ? 2 : Math.max(this.laneAt(F, m.k, m.l) < 0 ? .35 : 1, Math.min(1.25, 1 + lag * .07))); // in a narrow place nobody is held back: the others could not get past, and the sooner the first are through, the less they wait
      const X = u.x - F.X[m.k], Z = u.z - F.Z[m.k], off = Math.abs(X * F.B[m.k] - Z * F.A[m.k] - this.sideAt(F, m.k, m.l, m.e)), s = m.p + (inf ? 6 : 10) + Math.min(24, off * .8);
      if (s >= F.L - m.b) { o.f = 0; o.cap = V; o.go = 1; u.path = null; u.wantPath = false; if (this.straight(u, o.x, o.z)) { u.path = [{ x: o.x, z: o.z }]; u.pi = 0; u.gx = o.x; u.gz = o.z; u.linger = 0; } else this.requestPath(u, o.x, o.z); continue; }
      const P = this.placeAt(F, s, m.l, m.e), Q = this.placeAt(F, Math.min(F.L - m.b, s + 6), m.l, m.e); o.ax = P.x; o.az = P.z; o.bx = Q.x; o.bz = Q.z; o.n = 1;
    }
  },
  // nothing solid in the way from where it is to that place
  straight(u, x, z) { const foot = u.d.loc === 'foot', dx = x - u.x, dz = z - u.z, d = hyp(dx, dz), n = Math.ceil(d / 2), w = foot ? .5 : 1.4, nx = d ? -dz / d * w : 0, nz = d ? dx / d * w : 0; for (let i = 1; i <= n; i++) for (let s = -1; s <= 1; s += 2) { const k = cellOf(u.z + dz * i / n + nz * s) * N + cellOf(u.x + dx * i / n + nx * s); if (!this.passable(k, foot) || !foot && (this.block[k] === DITCH || this.block[k] === WIRE)) return false; } return true; },
  // One unit on its way in a formation. True: it is being led. Who has been thrown off, by a fight or by cover, finds back round whatever stands between
  march(u, o) {
    const F = this.forms.get(o.f); if (!F) { o.f = 0; o.cap = 0; return false; } if (o.ax === undefined) return true; if (u.nopath > 2) { u.nopath = 0; o.f = 0; o.cap = 0; return false; } // no way to it: then to its own place as well as it can
    // a way that was looked for on behalf of something else, a chase or a tree to hide behind, no longer counts
    const mine = o.dx !== undefined && sq(u.gx - o.dx) + sq(u.gz - o.dz) < 200, to = () => { o.led = 0; o.dx = o.ax; o.dz = o.az; u.path = null; this.requestPath(u, o.ax, o.az); return true; }; if (u.wantPath) return mine || to(); if (u.path && !mine) u.path = null; if (u.path && !o.n) return true;
    const by = u.path && !o.led; if (by && (this.tick + u.id) % 3) return true; o.n = 0; if (!this.straight(u, o.ax, o.az)) return !!by || to();
    u.path = [{ x: o.ax, z: o.az }, { x: o.bx, z: o.bz }]; u.pi = 0; u.gx = o.dx = o.ax; u.gz = o.dz = o.az; o.led = 1; return true;
  },
  // the last thing a vehicle does in its place: it turns to where the group was going
  faces(u, o) { if (o.a === undefined || u.queue.length || u.d.cls !== 'veh' && u.d.cls !== 'inf' || Math.abs(angDiff(u.hd, o.a)) < .06 || (o.turn = (o.turn || 0) + 1) > 60) return false; u.hd = turnTo(u.hd, o.a, u.d.turn * .7 / 20); return true; },
};
