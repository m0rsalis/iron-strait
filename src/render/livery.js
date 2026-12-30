// Whose vehicle it is, and whose army. The owner's colour is on pieces of the vehicle: lids, bins, side plates, a panel on the deck. The army is told by the
// badge its crews really painted on. Nothing here knows a model in particular: the surface is read as a picture of depth (see fit.js) and the pieces go where there is room.
import { Vector3 as V3 } from 'three';
import { Kit } from './kit.js';
import { lib } from './models.js';
import { UNITS } from '../sim/data.js';
import { Relief, paint } from './fit.js'; import { stow } from './stowage.js'; import { WHEELS, places } from './tyres.js';
const { M, rgb } = lib, pt = (r, g, b) => ({ ...M.white, c: rgb(r, g, b), r: .9 }), W = pt(.36, .35, .32), R = pt(.25, .024, .026), B = pt(.020, .038, .145), K = pt(.016, .016, .017), Y = pt(.38, .245, .026);
export const INKS = [W, R, B, K, Y].map((m) => [m.c.r, m.c.g, m.c.b]); // for the test

// ---- badges: flat shapes, one a hair above the other, r = half the size
// a flat triangle that faces up, whichever way round its corners are given
const flat = (k, y, a, b, c, m) => { if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; k.tri(...[a, b, c].map(([x, z]) => new V3(x, y, z)), m); };
const fan = (k, pts, y, m) => pts.forEach((p, i) => flat(k, y, [0, 0], p, pts[(i + 1) % pts.length], m));
const arc = (r, a = 0, b = 6.2832, n = 18) => Array.from({ length: n }, (_, i) => { const t = a + (b - a) * i / (b - a > 6.28 ? n : n - 1); return [Math.sin(t) * r, Math.cos(t) * r]; });
const star = (r, q = .40) => Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5, s = i & 1 ? r * q : r; return [Math.sin(t) * s, Math.cos(t) * s]; }), sq = (w, d, x = 0, z = 0) => [[x - w, z - d], [x - w, z + d], [x + w, z + d], [x + w, z - d]];
const quad = (k, [a, b, c, d], y, m) => { flat(k, y, a, b, c, m); flat(k, y, a, c, d, m); };
const wedge = (k, r, a, y, m) => { const p = arc(r, a, a + 2.0944, 8); for (let i = 0; i < 7; i++) flat(k, y, [0, 0], p[i], p[i + 1], m); };
const BADGE = [
  (k, r) => fan(k, star(r * 1.08), .012, W), // USA: the white star
  (k, r) => { fan(k, star(r * 1.12), .012, W); fan(k, star(r * .90), .024, R); }, // Soviet Union: red star with a white edge
  (k, r) => { fan(k, arc(r), .012, B); fan(k, arc(r * .66), .024, W); fan(k, arc(r * .34), .036, R); }, // Britain
  (k, r) => { fan(k, arc(r), .010, W); wedge(k, r * .93, -1.0472, .022, B); wedge(k, r * .93, 1.0472, .022, R); wedge(k, r * .93, 3.1416, .022, W); }, // Czechoslovakia: three fields
  (k, r) => { for (const [w, y, m] of [[.34, .012, W], [.22, .024, K]]) { quad(k, sq(r * (w === .34 ? 1.06 : 1), r * w), y, m); quad(k, sq(r * w, r * (w === .34 ? 1.06 : 1)), y + .004, m); } }, // West Germany: the cross
  (k, r) => { const d = r * 1.1; fan(k, [[0, d], [d, 0], [0, -d], [-d, 0]], .012, K); fan(k, [[0, d * .80], [d * .80, 0], [0, -d * .80], [-d * .80, 0]], .020, R); fan(k, [[0, d * .42], [d * .42, 0], [0, -d * .42], [-d * .42, 0]], .030, Y); }, // East Germany: the diamond
  (k, r) => { fan(k, arc(r), .012, R); fan(k, arc(r * .66), .024, W); fan(k, arc(r * .34), .036, B); }, // France
  (k, r) => { const h = r * .46; quad(k, sq(r * 1.02, r * 1.02), .010, K); for (const [x, z, m] of [[-1, 1, W], [1, 1, R], [-1, -1, R], [1, -1, W]]) quad(k, sq(h, h, x * h, z * h), .022, m); }]; // Poland: the checkers
export const badge = (k, army, r) => (BADGE[army] || BADGE[army & 1])(k, r);

// ---- finding room
class Spots {
  constructor(geo, res = .06) { this.r = new Relief(geo, 1, 1, res); this.used = []; }
  // the even spot nearest to the wanted one; not under something taller close by, not where a piece lies already
  near(u, v, w, d, reach = .8, low = 0, tol = .05, slope = .4) { let best = null, bd = 1e9; const { r } = this; for (let b = v - reach; b <= v + reach; b += .08) for (let a = u - reach; a <= u + reach; a += .08) { const q = (a - u) ** 2 + (b - v) ** 2; if (q >= bd || q > reach * reach || this.over?.(a, b, w, d)) continue; if (this.used.some(([x, z, e, f]) => Math.abs(x - a) < (e + w) / 2 && Math.abs(z - b) < (f + d) / 2)) continue; const f = r.flat(a, b, w, d, tol); if (!f || f.d < low || Math.abs(f.du) + Math.abs(f.dv) > slope) continue; best = { u: a, v: b, f }; bd = q; } if (best) this.used.push([best.u, best.v, w, d]); return best; }
}
const lay = (k, s, fn, up = 0) => s && k.at(s.u, s.f.d + up, s.v, 0, fn, -Math.atan(s.f.dv), Math.atan(s.f.du)), T = M.team;
const lid = (k, r) => { k.cyl(r * 1.16, r * 1.16, .035, 0, .018, 0, 'y', M.dark, 14, 2); k.cyl(r, r * .94, .07, 0, .035, 0, 'y', T, 14, 2); k.box(r * .7, .05, .09, 0, .05, -r * .95, M.dark, { b: 0 }); k.box(r * .5, .04, .05, 0, .07, r * .35, M.dark, { b: 0 }); };
const plate = (k, w, d) => { k.box(w + .12, .03, d + .12, 0, 0, 0, M.dark, { b: 0 }); k.box(w, .045, d, 0, 0, 0, T, { b: 0 }); for (const x of [-1, 1]) k.box(.05, .035, d * .5, x * w * .36, .04, 0, M.dark, { b: 0 }); };
// a bin on the wall of a turret or a cab, s = side
const bin = (k, g, s, z, l, h, t, y0, y1, on = []) => { // on: its wheels, which stay clear
  const r = new Relief(g, 0, s, .06, y0, y1); let b = null; for (let v = y1 - h / 2; v >= y0 + h / 2 && !b; v -= .1) for (const e of [0, -.2, .2, -.4, .4]) { const u = z + e, o = r.top(u, v, l, h); if (o < -1e8 || on.some(([, Z, , , q]) => Math.hypot(Math.max(0, Math.abs(u - Z) - l / 2), Math.max(0, Math.abs(v - q.r) - h / 2)) < q.r + .03)) continue; let n = 0; for (const x of [-.45, -.25, 0, .25, .45]) for (const q of [-.4, 0, .4]) if (r.at(u + x * l, v + q * h) > o - .22) n++; if (n > 11) { b = [u, v, o]; break; } /* a wall behind nearly all of it, or it would hang in the air */ } if (!b) return false; const [u, v, o] = b; k.box(t, h, l, s * (o + t / 2 - .06), v - h / 2, u, T, { b: 0 }); for (const e of [-.3, .3]) k.box(t + .02, h * .9, .045, s * (o + t / 2 - .06), v - h / 2 + .02, u + e * l, M.dark, { b: 0 }); return true; };
// plates over the wheels: pick = which of them, counted from the front, wear the colour
const sides = (k, g, n, pick, y, h) => { let c = 0; for (const s of [-1, 1]) { const r = new Relief(g, 0, s, .06, .3, 1.7), L = r.u1 - r.u0 - .5, w = L / n; let out = 0; for (let u = -1.6; u < 1.6; u += .2) out = Math.max(out, r.top(u, y - h / 2, .2, h)); for (const i of pick) { const u = r.u1 - .25 - (i + .5) * w; if (r.top(u, y - h / 2, w, h) < out - .5) continue; c++; k.box(.055, h, w - .05, s * (out + .02), y - h, u, T, { b: 0 }); for (const e of [-.32, .32]) k.box(.03, .08, .08, s * (out + .05), y - .16, u + e * w, M.dark, { b: 0 }); } } return c; };

// what runs on tyres has no plates over them: it gets flat lockers on its walls, in the widest gaps between the axles
const lockers = (k, g, on) => { const z = on.filter((q) => q[2] > 0).map((q) => q[1]).sort((a, b) => b - a), gaps = z.slice(1).map((q, i) => [z[i] - q, (z[i] + q) / 2]).sort((a, b) => b[0] - a[0]).slice(0, 2); let c = 0; for (const s of [-1, 1]) for (const [w, m] of gaps) for (const l of [1.3, 1.0, .75]) if (bin(k, g, s, m, l, .42, .09, .7, 1.9, on)) { c++; break; } return c; };

// what each type wears. hull and turret are the two parts of the model; numbers are metres in the model's own axes, z forward
const heavy = new Set(['tank', 'heavy', 'ifv', 'spaa', 'arty', 'dana', 'tos', 'arv', 'apc', 'td', 'mlrs', 'scud', 'mlay']);
export const placed = {}; // what found its place on which vehicle, for the test
export function livery(type, army, m) {
  const hull = m.parts.find((p) => !p.spin && !p.load), tur = m.parts.find((p) => p.spin === 'tur' && p.geo.index); if (!hull?.geo.index) return; const kh = new Kit(), kt = new Kit(), h = new Spots(hull.geo), keep = m.keep && h.used.push(...m.keep) /* places that stay free: [x, z, width, depth] */, t = tur && new Spots(tur.geo), pv = tur?.pivot || [0, 0, 0], L0 = h.r.v0, L1 = h.r.v1, len = L1 - L0, tyres = places(WHEELS[type] ? type : type + (army & 1)), P = placed[type + army] = { lid: 0, plate: 0, bin: 0, side: 0, badge: 0 };
  const lids = (k, S, u, v, reach, low) => { for (const e of [u, -u]) for (const r of [.36, .30, .24]) { const s = S.near(e, v, r * 2.05, r * 2.05, reach, low, .05 + (.36 - r) * .3); if (s) { lay(k, s, () => lid(k, r)); P.lid++; break; } } };
  const panel = (k, S, u, v, reach, low, W = 1.6, tol = .05, slope = .6) => { for (const [w, d] of [[W, .8], [W * .8, .66], [W * .64, .5], [W * .45, .42]]) { const s = S.near(u, v, w, d, reach, low, tol, slope); if (s) { lay(k, s, () => plate(k, w, d), tol * .5); P.plate++; return true; } } };
  const mark = (k, S, u, v, reach, low, tol = .05, slope = .75) => { for (const w of [1.1, .92, .76, .60]) { const s = S.near(u, v, w, w, reach, low, tol + (1.1 - w) * .06, slope); if (s) { lay(k, s, () => badge(k, army, w * .41), .02 + tol + (1.1 - w) * .06); /* above whatever unevenness was let pass */ P.badge++; return true; } } };
  if (heavy.has(type)) {
    const big = type === 'tank' || type === 'heavy', y = big ? 1.22 : 1.34, roomy = t && !m.arms && t.r.v1 - t.r.v0 > 1.4; if (t) h.over = (x, z, w, d) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (t.r.at(x + a * w * .45 - pv[0], z + b * d * .45 - pv[2]) > -1e8) return true; }; /* the turret and its gun lie over it when they look ahead */ P.side = m.wear ? m.wear(kh, T) /* a vehicle built by hand says itself which of its plates wear the colour */ : tyres.length ? lockers(kh, hull.geo, tyres) : sides(kh, hull.geo, big ? 7 : 6, big ? [0, 1, 5] : [0, 4], y, .52);
    if (roomy) { // the turret: its lids, its bins
      const zb = t.r.v0, zf = Math.min(t.r.v1, 1.6), zm = (zb + zf) / 2, top = t.r.top(0, zm, 1.4, 1.2); if (m.tubes) P.lid = 2; /* bare tubes: what wears the colour is the frame around them */ else lids(kt, t, .5, zm - .1, .9, top - .85); P.bin = m.bins || 0; for (const s of [-1, 1]) if (type !== 'tos' && !m.bins && !m.tubes) P.bin += bin(kt, tur.geo, s, zb + (zf - zb) * .32, big ? 1.05 : .8, .36, .26, Math.max(top - 1.0, .9), top - .05) ? 1 : 0;
      if (P.lid + P.bin < 3 && !m.tubes) panel(kt, t, 0, zb + .5, 1.6, top - 1.0, 1.1, .07);
    } else lids(kh, h, .5, m.arms || .3 /* what turns is a launcher: nobody sits in it, the crew's hatches are on the hull this far forward */, 1.4, 1.2); if (m.arms && t.r.u1 - t.r.u0 > 1.8) panel(kt, t, 0, (t.r.v0 + t.r.v1) / 2, 1.4, 1, 1.6, .09);
    panel(kh, h, 0, L0 + .95, 1.3, .7); if (P.plate < 2 && P.lid + P.bin < 3) panel(kh, h, 0, L0 + len * .5, 2.2, .9, 1.2, .07);
    const [on, cu, cv] = m.crest || []; /* where a vehicle built by hand has room for its badge */ on && (on === 'tur' ? mark(kt, t, cu, cv - pv[2], .6, .8) : mark(kh, h, cu, cv, .5, .8)) || mark(kh, h, 0, L1 - 1.5, 1.5, .6, .06) || roomy && mark(kt, t, 0, t.r.v0 + .7, 1.5, .8) || mark(kh, h, 0, L0 + len * .4, 2.6, .8, .08); stow(type, army, kh, h, kt, t, tur, m.own || m.arms);
  } else if (['jeep', 'truck', 'mcv'].includes(type)) { // cars: bonnet or cab roof, doors
    const w = type === 'jeep' ? 1.0 : 1.4; panel(kh, h, 0, L1 - (type === 'jeep' ? .9 : 1.1), 1.2, .7, w, .07); if (type === 'mcv') panel(kh, h, 0, L0 + 1.4, 2.0, 1.4, 1.6, .07); mark(kh, h, 0, L0 + len * .35, 2.0, .7, .07); for (const s of [-1, 1]) P.bin += bin(kh, hull.geo, s, L0 + len * (type === 'jeep' ? .3 : .55), .9, .42, .10, .7, 1.6, tyres) ? 1 : 0;
  } else if (type === 'fixer' || type === 'ambu') { // lorry and ambulance: bonnet, cab roof, doors and lockers; the red cross stays free
    const amb = type === 'ambu'; panel(kh, h, 0, L1 - (amb ? .75 : 1.0), .9, .6, amb ? 1.1 : 1.4, .08, .8); panel(kh, h, 0, amb ? L0 + .45 : L1 - 2.6, amb ? .5 : 1.0, amb ? 1.6 : 1.5, 1.4, .08); if (!amb) panel(kh, h, 0, L0 + .8, 1.4, .8, 1.4, .09, .9); mark(kh, h, 0, L1 - (amb ? 1.6 : 2.0), 1.2, .8, .09, .8) || mark(kh, h, 0, L0 + len * .4, 2.4, .8, .10, .9); for (const s of [-1, 1]) P.bin += bin(kh, hull.geo, s, L1 - (amb ? 1.9 : 2.2), .8, .40, .08, .7, 1.5, tyres) ? 1 : 0;
  } else if (m.tips) { P.badge = 2; return;
  } else if (UNITS[type]?.alt) { // aircraft: the tips of the wings and of the tailplane, or a ring around the boom and the lid over the engines
    const r = h.r, B = r.u1, hel = !UNITS[type].role; let tail = 0; for (let v = L0; v < L0 + len * .12; v += .06) for (let u = tail; u < B; u += .06) if (r.at(u, v) > -1e8) tail = u; paint(kh, hull.geo, .12, (u, v) => hel ? (v > L0 + len * .19 && v < L0 + len * .245 && Math.abs(u) < 1.0 ? T : null) : Math.abs(u) > B * (B > 5 ? .80 : .74) || (v < L0 + len * .16 && Math.abs(u) > tail * .52) ? T : null, .4, hel ? .2 : .4); P.side = kh.p.length; if (hel) panel(kh, h, 0, L1 - len * .36, 2.2, 1.2, 1.1, .11, .8); if (hel) mark(kh, h, 0, L0 + len * .42, 2.0, 1.2, .09, .7); else P.badge = 2;
  } else if (UNITS[type]?.open) { P.badge = 1; P.side = kh.p.length; return; /* an open boat has bands on its collar, the badge on its console and patches of its own (real.js): covers on the deck would lie under the boots of the men */
  } else if (UNITS[type]?.cls === 'ship') { // ships: the roofs of the gun houses, covers along the middle line and beside it, and the badge on the foredeck
    const w = h.r.u1 - h.r.u0, out = [[hull, kh]], W = Math.min(2.6, w * .42); for (const p of m.parts) { if (!p.spin || !p.geo.index) continue; const q = new Spots(p.geo), k = new Kit(), a = q.r.u1 - q.r.u0, b = Math.min(q.r.v1, 1.4) - q.r.v0; if (a < .9 || b < .9) continue; if (panel(k, q, 0, q.r.v0 + b * .4, b * .5, q.r.top(0, q.r.v0 + b * .5, a, b) * .55, a * .8, .10, 1)) out.push([p, k]); }
    for (const e of [.16, .34, .48, .62, .74]) panel(kh, h, 0, L0 + len * e, len * .08, .5, W, .07); for (const e of [-1, 1]) for (const f of [.26, .56]) panel(kh, h, e * w * .28, L0 + len * f, len * .10, .5, W * .6, .07); mark(kh, h, 0, L0 + len * .80, len * .12, .4, .08); return out;
  } else return;
  return [[hull, kh], [tur, kt]];
}
