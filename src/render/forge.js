// Tools for vehicles that are built by hand. From up here a vehicle is a hundred pixels long and is read by its flat plates, by the dark joints between them and
// by what stands on them. Thin things are drawn about a third thicker than they are, or they would be lost between two pixels.
import { Vector3 as V3 } from 'three';
import { lib } from './models.js';
const { M, rgb, stad, wheel } = lib;
export const tone = (r, g, b, o = {}) => ({ ...M.white, c: rgb(r, g, b), r: .8, ...o });
export const GUN = tone(.022, .022, .022, { r: .7 }), JACKET = tone(.040, .046, .032), DISH = tone(.098, .108, .078), PIT = tone(.010, .010, .010), IRON = tone(.115, .105, .095, { r: .6 }), RUBBER = tone(.020, .019, .018, { r: 1 });
// a block with a floor plan of its own: half of the plan, from front to back, once below and once on top
export function block(k, lo, hi, y0, y1, m, e = 0) {
  const ring = (h, y) => [...h.map(([x, z]) => new V3(x, y, z)), ...[...h].reverse().map(([x, z]) => new V3(-x, y, z))], a = ring(lo, y0), b = ring(hi, y1), n = a.length;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.quad(a[i], a[j], b[j], b[i], m, e); }
}
// a pressed sheet: rows = [z, y] from back to front, cols = [x, drop, back] from the inside out: how far the sheet hangs down there and stands back. s: which side, low: it ends there
export const shell = (k, rows, cols, s, m, e = 0, low = -9) => { const P = (r, c) => new V3(s * c[0], Math.max(low, r[1] - c[1]), r[0] - c[2]); for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < cols.length; i++) { const q = [P(rows[j], cols[i]), P(rows[j + 1], cols[i]), P(rows[j + 1], cols[i + 1]), P(rows[j], cols[i + 1])]; if (s < 0) q.reverse(); k.quad(...q, m, j === rows.length - 2 || i === cols.length - 2 ? e : 0); } };
export const roof = (k, h, y, m) => { for (let i = 0; i + 1 < h.length; i++) { const [a, b] = [h[i], h[i + 1]]; k.quad(new V3(a[0], y, a[1]), new V3(b[0], y, b[1]), new V3(-b[0], y, b[1]), new V3(-a[0], y, a[1]), m); } };
export const both = (fn) => { for (const s of [-1, 1]) fn(s); };
// tracks with their wheels where the real ones are: n wheels of radius r between z = a in front and z = b behind, clear of the wheel in front and the toothed one at the back
export const run = (k, gauge, len, h, w, n, r, a, b) => both((s) => { const x = s * gauge / 2; k.prism(stad(len, h, .36, .36, .02), w, x, M.track, { tread: 1, b: .03 }); k.prism(stad(len - .22, h - .2, .3, .3, .12), w + .06, x, M.dark, { b: .02 });
  for (let i = 0; i < n; i++) { const z = a + (b - a) * i / (n - 1); wheel(k, x + s * .05, r + .06, z, r, w + .1); k.cyl(r * .82, r * .82, w + .13, x + s * .05, r + .06, z, 'x', M.dark, 14); k.cyl(r * .74, r * .60, w + .16, x + s * .05, r + .06, z, 'x', M.camo, 14); k.cyl(r * .22, r * .22, w + .20, x + s * .05, r + .06, z, 'x', M.dark, 8); }
  wheel(k, x + s * .04, h - .36, len / 2 - .38, .26, w + .08); wheel(k, x + s * .04, h - .36, -len / 2 + .38, .29, w + .08); k.cyl(.33, .33, .06, x + s * (w / 2 - .02), h - .36, -len / 2 + .38, 'x', IRON, 12); });
// a plate in a dark joint, base at y
export const tile = (k, w, h, d, x, y, z, m = M.camo) => { k.box(w + .06, .03, d + .06, x, y - .01, z, PIT, { b: 0 }); k.box(w, h, d, x, y, z, m, { b: Math.min(.03, h * .3) }); };
export const louvres = (k, w, d, x, y, z, n) => { k.box(w, .03, d, x, y, z, PIT, { b: 0 }); for (let i = 0; i < n; i++) k.box(w - .06, .05, d / n * .45, x, y + .01, z - d / 2 + (i + .5) * d / n, M.camo, { b: 0 }); };
// a ring of windows under a lid
export const cupola = (k, x, y, z, r = .38) => k.at(x, y, z, 0, () => { k.cyl(r + .05, r + .05, .04, 0, .02, 0, 'y', PIT, 18); k.cyl(r, r * .92, .20, 0, .12, 0, 'y', M.camo, 18); for (let i = 0; i < 7; i++) { const a = i * .5 - 1.5; k.at(Math.sin(a) * (r - .02), .09, Math.cos(a) * (r - .02), a, () => k.box(.13, .10, .06, 0, 0, 0, M.glass, { b: .01 })); } });
export const drum = (k, x, y, z, w, r = .29) => { k.cyl(r, r, w, x, y, z, 'x', M.camo, 14); both((s) => { k.cyl(r + .015, r + .015, .06, x + s * w * .25, y, z, 'x', M.dark, 14); }); };
// What the game needs of a finished vehicle: hull and turret as kits, the turret built around its own axis. S.MOVES: what moves on the turret by itself, each built around the point it turns about
// S.MORE: what the livery has to know of it. ({ spin: 'radar' | 'guns', pivot, kit, rest: how far guns look up at rest, mouth: their muzzle }). on: the number of the part it stands on.
export const made = (part, K, S, h) => () => ({ parts: [part([], K(S.hull)), part([], K((k) => k.at(...S.TUR, 0, () => S.turret(k))), 'tur', S.TUR), ...(S.MOVES || []).map(({ kit, ...o }) => ({ ...part([], K(kit)), ...o, on: 1 }))],
  muzzle: S.MUZZLE.map((v, i) => v - S.TUR[i]), mouth: S.MOVES?.find((o) => o.mouth)?.mouth, wear: S.wear, own: 1 /* it has its own lockers on the turret */, h, wreck: 1, ...S.MORE });
// A smooth body drawn from its cross sections: st = [z, half its width, lower edge, upper edge, how square it is (2 round, 4 nearly a box)] from front to back, rounded between them. The ends are closed, unless open says that nobody sees them. From where the game looks a metre is twelve pixels: more corners than these are never seen, and every one is paid for.
export const loft = (k, st, m, { x = 0, n = 18, step = .36, open = 0 } = {}) => {
  st = st.map((q) => [...q, 2].slice(0, 5)); // round where nothing is said
  if (st[0][0] < st[st.length - 1][0]) st.reverse(); // listed from the back, it would come out with its inside turned out
  const mid = (a, b, c, d, u) => { const l = (c - b), p = (l * (b - a) <= 0) ? 0 : (c - a) / 2, q = (l * (d - c) <= 0) ? 0 : (d - b) / 2, w = 3 * Math.abs(l), g = (v) => Math.max(-w, Math.min(w, v)); return (2 * u ** 3 - 3 * u * u + 1) * b + (u ** 3 - 2 * u * u + u) * g(p) + (3 * u * u - 2 * u ** 3) * c + (u ** 3 - u * u) * g(q); }, R = [];
  for (let i = 0; i + 1 < st.length; i++) { const at = (j) => st[Math.max(0, Math.min(st.length - 1, j))], c = Math.max(1, Math.ceil(Math.abs(st[i][0] - st[i + 1][0]) / step)); for (let j = 0; j < c; j++) R.push(st[i].map((_, q) => q ? mid(at(i - 1)[q], at(i)[q], at(i + 1)[q], at(i + 2)[q], j / c) : st[i][0] + (st[i + 1][0] - st[i][0]) * j / c)); } R.push(st[st.length - 1]);
  const P = R.map(([z, w, lo, hi, e = 2]) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), g = (v) => Math.sign(v) * Math.abs(v) ** (2 / e); return new V3(x + g(s) * w, (lo + hi) / 2 + g(c) * (hi - lo) / 2, z); }));
  const N = P.map((r, j) => r.map((_, i) => { const a = P[Math.min(P.length - 1, j + 1)][i].clone().sub(P[Math.max(0, j - 1)][i]), b = r[(i + 1) % n].clone().sub(r[(i + n - 1) % n]); return b.cross(a).normalize(); }));
  for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n; k.tri(P[j][i], P[j + 1][q], P[j + 1][i], m, 0, N[j][i], N[j + 1][q], N[j + 1][i]); k.tri(P[j][i], P[j][q], P[j + 1][q], m, 0, N[j][i], N[j][q], N[j + 1][q]); }
  if (!open) for (const [r, f] of [[P[0], 0], [P[P.length - 1], 1]]) { const c = r.reduce((a, q) => a.add(q), new V3()).multiplyScalar(1 / n); for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; f ? k.tri(c, a, b, m) : k.tri(c, b, a, m); } }
  return (z) => { for (let j = 0; j + 1 < R.length; j++) if (z <= R[j][0] && z >= R[j + 1][0]) { const u = (R[j][0] - z) / (R[j][0] - R[j + 1][0] || 1); return R[j].map((v, q) => v + (R[j + 1][q] - v) * u); } return null; }; // its cross section at z
};
