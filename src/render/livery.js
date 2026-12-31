// Whose vehicle it is, and whose army. The owner's colour is on pieces of the vehicle: lids, bins, side plates, a panel on the deck. The army is told by the
// badge its crews really painted on. Nothing here knows a model in particular: the surface is read as a picture of depth (see fit.js) and the pieces go where there is room.
import { Vector3 as V3 } from 'three';
import { Kit } from './kit.js';
import { lib } from './models.js'; import { NORDIC } from './coats.js';
import { UNITS } from '../sim/data.js';
import { Relief } from './fit.js'; import { LOAD, stow } from './stowage.js'; import { COAT, coat, crisp, cross, plated, regions, roofs, shade } from './coat.js';
const { M, rgb } = lib, pt = (r, g, b) => ({ ...M.white, c: rgb(r, g, b), r: .9 }), W = pt(.36, .35, .32), R = pt(.25, .024, .026), B = pt(.020, .038, .145), K = pt(.016, .016, .017), Y = pt(.38, .245, .026);
export const INKS = [W, R, B, K, Y].map((m) => [m.c.r, m.c.g, m.c.b]); // for the test

// ---- badges: flat shapes, one a hair above the other, r = half the size
// a flat triangle that faces up, whichever way round its corners are given
const flat = (k, y, a, b, c, m) => { if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; k.tri(...[a, b, c].map(([x, z]) => new V3(x, y, z)), m); };
// a shape without dents. Where a badge is cut into the skin of a vehicle it stays whole: every edge splits all it crosses, and a roundel of 54 wedges once made 40 000 triangles of a howitzer
const whole = (k, pts, y, m) => k.whole ? k.whole(pts, y, m) : pts.slice(2).forEach((p, i) => flat(k, y, pts[0], pts[i + 1], p, m));
const spikes = (k, pts, y, m) => { for (let i = 0; i < pts.length; i += 2) whole(k, [[0, 0], pts[(i + pts.length - 1) % pts.length], pts[i], pts[i + 1]], y, m); };
const arc = (r, a = 0, b = 6.2832, n = 18) => Array.from({ length: n }, (_, i) => { const t = a + (b - a) * i / (b - a > 6.28 ? n : n - 1); return [Math.sin(t) * r, Math.cos(t) * r]; });
const star = (r, q = .40) => Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5, s = i & 1 ? r * q : r; return [Math.sin(t) * s, Math.cos(t) * s]; }), sq = (w, d, x = 0, z = 0) => [[x - w, z - d], [x - w, z + d], [x + w, z + d], [x + w, z - d]];
const quad = whole;
const wedge = (k, r, a, y, m) => { whole(k, [[0, 0], ...arc(r, a, a + 2.0944, 8)], y, m); };
const BADGE = [
  (k, r) => spikes(k, star(r * 1.08), .012, W), // USA: the white star
  (k, r) => { spikes(k, star(r * 1.12), .012, W); spikes(k, star(r * .90), .024, R); }, // Soviet Union: red star with a white edge
  (k, r) => { whole(k, arc(r), .012, B); whole(k, arc(r * .66), .024, W); whole(k, arc(r * .34), .036, R); }, // Britain
  (k, r) => { whole(k, arc(r), .010, W); wedge(k, r * .93, -1.0472, .022, B); wedge(k, r * .93, 1.0472, .022, R); wedge(k, r * .93, 3.1416, .022, W); }, // Czechoslovakia: three fields
  (k, r) => { for (const [w, y, m] of [[.34, .012, W], [.22, .024, K]]) { quad(k, sq(r * (w === .34 ? 1.06 : 1), r * w), y, m); quad(k, sq(r * w, r * (w === .34 ? 1.06 : 1)), y + .004, m); } }, // West Germany: the cross
  (k, r) => { const d = r * 1.1; whole(k, [[0, d], [d, 0], [0, -d], [-d, 0]], .012, K); whole(k, [[0, d * .80], [d * .80, 0], [0, -d * .80], [-d * .80, 0]], .020, R); whole(k, [[0, d * .42], [d * .42, 0], [0, -d * .42], [-d * .42, 0]], .030, Y); }, // East Germany: the diamond
  (k, r) => { whole(k, arc(r), .012, R); whole(k, arc(r * .66), .024, W); whole(k, arc(r * .34), .036, B); }, // France
  (k, r) => { const h = r * .46; quad(k, sq(r * 1.02, r * 1.02), .010, K); for (const [x, z, m] of [[-1, 1, W], [1, 1, R], [-1, -1, R], [1, -1, W]]) quad(k, sq(h, h, x * h, z * h), .022, m); }]; // Poland: the checkers
let AS = null; export const badge = (k, army, r) => NORDIC && (AS ?? army) % 2 === 0 ? plain(k, AS ?? army, r) : (BADGE[army] || BADGE[army & 1])(k, r);
// a flag with a cross as flat shapes, for the prototypes of nordic.js
const plain = (k, a, r) => { const [f, c, i] = [[B, Y], [W, B], [R, W, B], [R, W]][a >> 1], h = r * .72; quad(k, sq(h, r), .010, f); quad(k, sq(r * .16, r), .018, c); quad(k, sq(h, r * .16, 0, r * .28), .019, c); if (i) { quad(k, sq(r * .07, r), .026, i); quad(k, sq(h, r * .07, 0, r * .28), .027, i); } };
// what the Nordic air forces paint on wings and fins: three crowns in a yellow ring, and the roundels of the other three. The crowns are dots: at playing distance nobody sees more
export const roundel = (k, a, r) => { [[[1, Y], [.86, B]], [[1, W], [.68, B], [.36, W]], [[1, R], [.70, W], [.44, B]], [[1, R], [.60, W]]][a >> 1].forEach(([s, m], i) => whole(k, arc(r * s), .010 + i * .010, m)); if (a < 2) for (const [x, z] of [[-.34, .22], [.34, .22], [0, -.36]]) whole(k, arc(r * .20, 0, 6.2832, 8).map(([u, v]) => [u + x * r, v + z * r]), .030, Y); };
// the same badge as triangles with their paint, lowest first: painted into a surface it follows every bend, and whatever stands there keeps standing
const decal = (army, r, u, v) => { const L = []; badge({ whole: (pts, y, m) => L.push({ y, m, ax: 1, s: 1, poly: pts.map(([x, z]) => [u + x, v + z]) }) }, army, r); return L.sort((a, b) => a.y - b.y); };

// ---- finding room
class Spots {
  constructor(geo, res = .06) { this.r = new Relief(geo, 1, 1, res); this.used = []; }
  // the even spot nearest to the wanted one; not under something taller close by, not where a piece lies already
  near(u, v, w, d, reach = .8, low = 0, tol = .05, slope = .4) { let best = null, bd = 1e9; const { r } = this; for (let b = v - reach; b <= v + reach; b += .08) for (let a = u - reach; a <= u + reach; a += .08) { const q = (a - u) ** 2 + (b - v) ** 2; if (q >= bd || q > reach * reach || this.over?.(a, b, w, d)) continue; if (this.used.some(([x, z, e, f]) => Math.abs(x - a) < (e + w) / 2 && Math.abs(z - b) < (f + d) / 2)) continue; const f = this.dense ? r.rest(a, b, w, d, tol * .6, .10) : r.flat(a, b, w, d, tol); if (!f || f.d < low || Math.abs(f.du) + Math.abs(f.dv) > slope) continue; best = { u: a, v: b, f }; bd = q; } if (best) this.used.push([best.u, best.v, w, d]); return best; }
}
// what each type wears. hull and turret are the two parts of the model; numbers are metres in the model's own axes, z forward
const heavy = new Set(['tank', 'heavy', 'ifv', 'spaa', 'arty', 'dana', 'tos', 'arv', 'apc', 'td', 'mlrs', 'scud', 'mlay']);
export const placed = {}; // what found its place on which vehicle, for the test
export function livery(type, army, m, as = null) { AS = as; try { return dressed(type, army, m); } finally { AS = null; } }
function dressed(type, army, m) {
  const hull = m.parts.find((p) => !p.spin && !p.load), tur = m.parts.find((p) => p.spin === 'tur' && p.geo.index); if (!hull?.geo.index) return; const kh = new Kit(), kt = new Kit(), h = new Spots(hull.geo), keep = m.keep && h.used.push(...m.keep) /* places that stay free: [x, z, width, depth] */, t = tur && new Spots(tur.geo), pv = tur?.pivot || [0, 0, 0], L0 = h.r.v0, L1 = h.r.v1, len = L1 - L0, P = placed[type + army] = { badge: 0 };
  const list = UNITS[type]?.cls !== 'ship' && m.coat || !m.north && (COAT[type + army] || COAT[type + (army & 1)]);
  if (list) { hull.geo = crisp(hull.geo); if (tur) tur.geo = crisp(tur.geo); // on wheels or tracks: paint on its own parts (coat.js), and the badge painted where there is an even place left
    if (m.plain && tur) { const c = tur.geo.attributes.aCol, w = tur.geo.attributes.aMat; for (let i = 0; i < c.count; i++) if (Math.round(w.getW(i)) === 9 && c.getX(i) <= 1) c.setX(i, 0); } /* tubes come from the factory in one green, whatever the crew paints on the hull */
    const lh = [...(m.ring ? [shade(pv[0], pv[2], m.ring)] : []), ...regions(list, 0).map((q) => type === 'cas' || type === 'scud' && q.ax && !(army & 1) ? { ...q, any: 1 } : q) /* the one aeroplane left that is a scan with a skin of its own, and the canvas roof over the cab of the Lance */], lt = tur ? regions(list, 1, pv) : [], hold = (S, l) => { for (const { ax, poly, m } of l) if (ax && !m) { const x = poly.map((q) => q[0]), z = poly.map((q) => q[1]), [a, b, c, d] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]; S.used.push([(a + b) / 2, (c + d) / 2, b - a + .06, d - c + .06]); } }; h.dense = true; if (t) t.dense = true; hold(h, lh); if (t) hold(t, lt); for (const [, x, z, w, d, up, yaw] of LOAD[type + army] || LOAD[type + (army & 1)] || []) (up ? t : h)?.used.push([x - (up ? pv[0] : 0), z - (up ? pv[2] : 0), yaw ? d : w, yaw ? w : d]); // no badge under the luggage
    const lids = [t && [t, pv], ...m.parts.filter((p) => (p.spin === 'lift' || p.spin === 'work') && p.geo.index).map((p) => [new Spots(p.geo), p.pivot])].filter(Boolean); /* the turret and its gun lie over it when they look ahead; so do a missile, a crane and racks of mines */ if (lids.length) h.over = (x, z, w, d) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (lids.some(([l, q]) => l.r.at(x + a * w * .45 - q[0], z + b * d * .45 - q[2]) > -1e8)) return true; };
    const spot = (S, l, u, v, reach, low, slope = .75) => { for (const w of [1.1, .92, .76, .60]) { const s = S.near(u, v, w, w, reach, low, .10, slope); if (s) { l.push(...decal(army, w * .43, s.u, s.v)); P.badge++; return true; } } }, room = t && !m.arms && t.r.v1 - t.r.v0 > 1.4;
    if (m.cross) lh.push(...cross(0, ...m.cross)); if (m.top) lh.push(...cross(1, 0, ...m.top)); /* and the one on the roof: painted, it cannot sink into it */
    const [on, cu, cv] = m.crest || []; /* where a vehicle built by hand has room for its badge */ if (UNITS[type].role) P.badge = 2; /* an aeroplane has them on its wings already */ else on && (on === 'tur' ? spot(t, lt, cu, cv - pv[2], .6, .8) : spot(h, lh, cu, cv, .5, .8)) || spot(h, lh, 0, L1 - 1.5, 1.5, .6) || room && spot(t, lt, 0, t.r.v0 + .7, 1.5, .8) || spot(h, lh, 0, L0 + len * .4, 2.6, .8); 
    if (heavy.has(type) && !m.north) stow(type, army, kh, h, kt, t, tur, m.own || m.arms); let up = 0, side = 0; for (const [p, l] of [[hull, lh], [tur, lt]]) if (p && l.length) { const [g, [a, b]] = coat(p.geo, l); p.geo = g; up += a; side += b; } P.up = +up.toFixed(2); P.side = +side.toFixed(2);
  } else if (m.tips) { P.badge = 2; return; // an aeroplane wears it in its skin, see planes.js
  } else if (UNITS[type]?.open) { P.badge = 1; P.side = kh.p.length; return; /* an open boat has bands on its collar, the badge on its console and patches of its own (real.js): covers on the deck would lie under the boots of the men */
  } else if (UNITS[type]?.cls === 'ship') { // ships: the roofs of the gun houses and of some deckhouses, and the badge on the foredeck
    h.dense = true; const wide = h.r.u1 - h.r.u0, l = roofs(h.r, .5, len * wide * .07, len * wide * .05).filter(({ q }) => !m.parts.some((p) => p.spin === 'tur' && p.pivot && q.a < 1.5 && Math.hypot((q.x0 + q.x1) / 2 - p.pivot[0], (q.z0 + q.z1) / 2 - p.pivot[2]) < .5)) /* not the ring a gun stands on */, lead = []; for (const { q } of l) h.used.push([(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, q.x1 - q.x0, q.z1 - q.z0]); for (const p of m.parts) { if (!p.spin || p.load || !p.geo.index || p.spin === 'radar') continue; const q = new Relief(p.geo, 1, 1, .06), g = p.spin === 'tur' && m.coat ? regions(m.coat, 1, p.pivot) : roofs(q, 0, 60, 1e9, .12).slice(0, 1); if (!g.length) continue; const [n, [a]] = coat(p.geo, g); p.geo = n; P.up = (P.up || 0) + a; }
    for (const [v, reach] of [[.82, .10], [.70, .10], [.40, .36]]) { for (const w of [1.9, 1.5, 1.2, .9]) { const s = h.near(0, L0 + len * v, w, w, len * reach, .2, .10, .3); if (s) { lead.push(...decal(army, w * .43, s.u, s.v)); P.badge++; break; } } if (P.badge) break; }
    const [g, [a]] = coat(hull.geo, [...l, ...regions(m.coat || [], 0), ...lead]); hull.geo = type === 'sub' ? g : plated(g); P.up = +((P.up || 0) + a).toFixed(2); return;
  } else return;
  return [[hull, kh], [tur, kt]];
}
