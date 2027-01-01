// Who stands where in a formation. Only arithmetic, kept apart from the rules so that the picture can ask for it as well.
import { sin, cos } from './dm.js';
import { WEAPONS } from './data.js';

export const WIDE = 13, DEEP = 13; // from one vehicle to the next: a tank is drawn nine metres long and four and a half wide
// Half the length of a vehicle as it is drawn, metres. A driver keeps clear of the tail in front by this, not by the circle that stands for him in the rules: that one is
// small enough to slip between houses, and by it a column drove along with every bow inside the next stern
// (three numbers: one for each side, where they differ)
const LONG = { truck: [4.5, 4.2, 4.4], jeep: [3.1, 4.6, 2.6], apc: [3.2, 3.8, 4], ifv: [4.3, 4.3, 3.5], tank: [4.6, 4.3, 4.5], td: [3.1, 3.4, 3.4], heavy: [4.3, 4.3, 4.4], spaa: [4.8, 3.8, 3.4], arty: [4.6, 4.4, 4.2], mlrs: [4.2, 4.6, 5.3], scud: [3.9, 8.0, 4.4], fixer: [4.7, 4.3, 5], ambu: [2.9, 2.7, 4], mlay: [3.6, 5.3, 6], mcv: [5.1, 5.1, 3.5], arv: 4.7, tos: 4.3, dana: 5.6, ikv: 4.1, sav57: 3.9, nm116: 3.2, leo1: 4 };
export const NOSE = 1.8; // free ground between two vehicles in a column
const of = (army) => army > 7 ? 2 : army & 1; // which of the three
export const longOf = (type, side = 0) => { const l = LONG[type]; return l?.length ? l[of(side)] ?? l[0] : l ?? 4; };
// Ships are long and narrow, and no circle can stand for that: half the beam and half the length as they are drawn
const SHIP = { boat: [1.9, 8.5], lander: [3, 9], rhib: [1.6, 4.9], sweep: [2.1, 11], sub: [1.7, 10.3], frigate: [2.3, 15.1], cruiser: [3.7, 20.2] };
// and vehicles, half as wide and half as long as the hull is drawn, without the gun: one pair for each of the three sides where they differ
const CAR = { truck: [[1.5, 3.6], [1.5, 3.5], [1.4, 3.7]], jeep: [[1.4, 2.6], [1.4, 3.8], [1.2, 2.3]], apc: [[1.5, 2.7], [1.5, 3.1], [1.1, 3.4]], ifv: [[1.7, 3.5], [1.7, 3.5], [1.6, 3]], tank: [[2, 3.9], [1.8, 3.7], [1.9, 3.8]], td: [[1.5, 2.7], [1.2, 2.9], [1.5, 3]], heavy: [[1.9, 3.6], [1.9, 3.6], [1.8, 3.8]], spaa: [[1.7, 3.7], [1.6, 3.1], [1.5, 3]], arty: [[1.8, 3.1], [1.6, 3.6], [1.8, 3.6]], mlrs: [[1.6, 3.6], [1.5, 3.8], [1.4, 4.5]], scud: [[1.4, 3.3], [1.8, 5.9], [1.4, 3.7]], fixer: [[1.3, 3.9], [1.3, 3.9], [1.8, 4.2]], ambu: [[1.3, 2.8], [1.1, 2.3], [1.1, 3.4]], mlay: [[1.5, 3], [1.7, 3.7], [1.5, 5]], mcv: [[1.5, 4.3], [1.4, 4.3], [1.6, 3]], ikv: [1.6, 3.6], sav57: [1.8, 3.4], nm116: [1.5, 2.8], leo1: [1.8, 3.4], arv: [1.9, 4], tos: [1.8, 3.7], dana: [1.7, 4.6] };
// side: 0 or 1, or the number of an army (armyOf in data.js), whose lowest bit is the side; from 8 on it is a Nordic one
export const hullOf = (type, side = 0) => { const h = SHIP[type] || CAR[type] || [1.7, 3.7]; return h[0].length ? h[of(side)] ?? h[0] : h; };
export const BUMPER = .5; // free ground between two vehicles that stand or drive side by side
export const FARTHEST = 21, BERTH = 1.5; // the longest of them; free water between two hulls
// The water between two ships: [metres between the hulls, less than nothing if one is inside the other, and the way from b to a]. A hull is a line from bow to stern with a width.
export function between(a, b, [wa, la] = hullOf(a.type), [wb, lb] = hullOf(b.type)) {
  const ax = sin(a.hd), az = cos(a.hd), bx = sin(b.hd), bz = cos(b.hd), x = a.x - b.x, z = a.z - b.z, A = la - wa, B = lb - wb; let best = 1e9, X = 0, Z = 0;
  const cut = (v, m) => Math.max(-m, Math.min(m, v)), see = (dx, dz) => { const q = dx * dx + dz * dz; if (q < best) { best = q; X = dx; Z = dz; } };
  for (const e of [-1, 1]) { let px = x + ax * A * e, pz = z + az * A * e, t = cut(px * bx + pz * bz, B); see(px - bx * t, pz - bz * t); px = bx * B * e - x; pz = bz * B * e - z; t = cut(px * ax + pz * az, A); see(ax * t - px, az * t - pz); }
  const c = ax * bz - az * bx, across = Math.abs(c) > .02 && Math.abs((x * bz - z * bx) / c) < A && Math.abs((x * az - z * ax) / c) < B; let l = Math.sqrt(best); // the keels cross: out sideways, over the side where most of it is
  if (across || l < .05) { const first = a.id < b.id, nx = first ? az : bz, nz = first ? -ax : -bx, s = x * nx + z * nz || (first ? 1 : -1), e = s > 0 ? 1 : -1; return [-wa - wb, nx * e, nz * e]; } /* both reckon by the same hull, so one goes left and the other right */ return [l - wa - wb, X / l, Z / l];
}
// The same for two vehicles, which have corners: [metres between two boxes, and the way from b to a]. Of the four directions their sides look in, the one in which they are farthest
// apart is the shortest way out. A tank with round ends, as between() has it, reaches most of a metre into the flank of its neighbour with each corner
const EASE = .12; // corners are cut a little, as those of real hulls are
export function boxes(a, b, [wa, la] = hullOf(a.type), [wb, lb] = hullOf(b.type)) {
  if (a.id > b.id) { const r = boxes(b, a, [wb, lb], [wa, la]); return [r[0], -r[1], -r[2]]; } // both must come to the same answer
  const as = sin(a.hd), ac = cos(a.hd), bs = sin(b.hd), bc = cos(b.hd), x = a.x - b.x, z = a.z - b.z, c = Math.abs(as * bs + ac * bc), n = Math.abs(ac * bs - as * bc); let g = -1e9, X = 0, Z = 0;
  const see = (qx, qz, r) => { const d = x * qx + z * qz, l = Math.abs(d) - r; if (l > g + 1e-9) { g = l; const e = d < 0 ? -1 : 1; X = qx * e; Z = qz * e; } };
  see(ac, -as, wa + wb * c + lb * n - EASE); see(bc, -bs, wb + wa * c + la * n - EASE); see(as, ac, la + lb * c + wb * n - EASE); see(bs, bc, lb + la * c + wa * n - EASE); return [g, X, Z];
}
export const FILE = 6, FREE = 9.4, LANE = 5.6; // behind a line of vehicles; from one squad to the next where there are only squads; what one column of vehicles needs in a narrow place
// 0 armour, 1 light vehicles, 2 soldiers, 3 what belongs behind the others
export const rowOf = (d) => d.lays || d.aid || d.mend || d.deploy || d.setup || d.still && d.w.some((k) => WEAPONS[k].p === 'arc') || d.w.length && d.w.every((k) => k === 'flak' || k === 'manpad') ? 3 : d.cls === 'inf' ? 2 : d.crush ? 0 : 1;
const split = (l, most) => { const k = Math.ceil(l.length / most), r = []; for (let i = 0, a = 0; i < k; i++) { const n = Math.ceil((l.length - a) / (k - i)); r.push(l.slice(a, a + n)); a += n; } return r; };

// How the men of one squad stand among themselves, as soldiers are taught to: so far apart that one shell or one burst does not get all of them. [to the side, back], the first man at the point.
// On its own a squad goes as two wedges of four, the second a little behind and open to the other side. Among other squads there is no room for that: three, two and three, each in the gaps of the row ahead
const WEDGE = [[0, 0], [-3.7, 2.9], [3.6, 3.3], [7.1, 6.3], [-.6, 8.8], [3.2, 11.9], [-4.2, 11.6], [-7.6, 14.6]], BLOCK = [[.3, 0], [-3.1, .7], [3.2, .9], [-1.5, 3.3], [1.8, 3.6], [-3.3, 5.9], [.2, 6.4], [3.4, 5.8]];
export const ranks = (n, alone) => { const l = alone ? WEDGE : BLOCK, r = l.slice(0, n).map((q) => q.slice()); for (let i = l.length; i < n; i++) r.push([(i % 3 - 1) * 3.4, (alone ? 17.6 : 10.8) + ((i - l.length) / 3 | 0) * 3.3]); return r; };
export const DEPTH = 15, HALT = .05; // how far back the last of them is at most; how far a man at the side looks outwards when they stop, radians for each metre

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
  for (const l of split(left, Math.max(3, cols))) { put(l, b, FREE); b += FREE; }
  for (const g of G) if (g.k < 3) g.b += Math.abs(g.l) * .2; // the point of the wedge
  if (rows.length || left.length) b += 1; for (const l of split(B, cols)) { if (l.some((g) => g.car)) { put(l, b, WIDE); step(l); odd = 1 - odd; } else put(l, b, FREE); b += DEEP; }
  return G;
}

// Where a group would stand at a place, looking that way: [x, z, vehicle or soldiers]. Only for showing it before the order is given; the ground may move somebody a little
export function lineup(us, x, z, a) {
  const by = new Map(); for (const u of us) { const k = u.sq || -u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); } let i = 0; const G = places([...by.values()].map((m) => ({ i: i++, k: rowOf(m[0].d), car: m[0].d.cls !== 'inf', f: 0, s: 0 }))), L = G.map((q) => q.l), mid = (Math.max(...L) + Math.min(...L)) / 2, fx = sin(a), fz = cos(a);
  return G.length < 2 ? [[x, z, G[0].car ? 1 : 0]] : G.map((q) => [x + fz * (q.l - mid) - fx * q.b, z - fx * (q.l - mid) - fz * q.b, q.car ? 1 : 0]);
}
