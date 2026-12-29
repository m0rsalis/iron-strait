// Who stands where in a formation. Only arithmetic, kept apart from the rules so that the picture can ask for it as well.
import { sin, cos } from './dm.js';
import { WEAPONS } from './data.js';

export const WIDE = 11, DEEP = 13; // from one vehicle to the next: a tank is drawn nine metres long and four and a half wide
// Half the length of a vehicle as it is drawn, metres. A driver keeps clear of the tail in front by this, not by the circle that stands for him in the rules: that one is
// small enough to slip between houses, and by it a column drove along with every bow inside the next stern
const LONG = { truck: 4.2, jeep: [3.1, 4.6], apc: [3.2, 3.8], ifv: 4.3, tank: [4.6, 4.3], td: 3.4, heavy: 4.3, spaa: [4.4, 3.8], arty: [4.6, 5], mlrs: [4.2, 5.5], scud: [3.7, 6.9], fixer: 4.7, ambu: [3.3, 2.7], mlay: [4.1, 5.7], mcv: [4.5, 5.1], arv: 4.7, tos: 5.1, dana: 6.2 };
export const NOSE = 1.8; // free ground between two vehicles in a column
export const longOf = (type, side = 0) => { const l = LONG[type]; return l?.length ? l[side] : l ?? 4; };
export const FILE = 6, LANE = 5.6; // squads among themselves; what one column of vehicles needs in a narrow place
// 0 armour, 1 light vehicles, 2 soldiers, 3 what belongs behind the others
export const rowOf = (d) => d.lays || d.aid || d.mend || d.deploy || d.setup || d.still && d.w.some((k) => WEAPONS[k].p === 'arc') || d.w.length && d.w.every((k) => k === 'flak' || k === 'manpad') ? 3 : d.cls === 'inf' ? 2 : d.crush ? 0 : 1;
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

// Where a group would stand at a place, looking that way: [x, z, vehicle or soldiers]. Only for showing it before the order is given; the ground may move somebody a little
export function lineup(us, x, z, a) {
  const by = new Map(); for (const u of us) { const k = u.sq || -u.id, l = by.get(k); if (l) l.push(u); else by.set(k, [u]); } let i = 0; const G = places([...by.values()].map((m) => ({ i: i++, k: rowOf(m[0].d), car: m[0].d.cls !== 'inf', f: 0, s: 0 }))), L = G.map((q) => q.l), mid = (Math.max(...L) + Math.min(...L)) / 2, fx = sin(a), fz = cos(a);
  return G.length < 2 ? [[x, z, G[0].car ? 1 : 0]] : G.map((q) => [x + fz * (q.l - mid) - fx * q.b, z - fx * (q.l - mid) - fz * q.b, q.car ? 1 : 0]);
}
