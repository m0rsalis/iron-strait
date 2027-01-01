// The vehicles, ships and aircraft of the Nordic countries (army 8 Sweden, 10 Finland, 12 Norway, 14 Denmark). Their buildings are in real.js like everybody else's.
// The models come from tools/models: scans and drawings by others (CREDITS.md), and what is written by hand in tools/models/nordic. Here they are put together, and get what the scans lack.
// x to its left, y up, z forward, in metres.
import { Vector3 as V3 } from 'three';
import { lib } from './models.js';
import { grad } from './launchers.js';
import { feel } from './feel.js';
import { MARKS } from './nordicmarks.js';
import { badge, roundel } from './livery.js';
import { both, cupola, tone, GUN, PIT, IRON, RUBBER } from './forge.js';
const { M, hatch, antenna } = lib, C = M.camo;
const pt = (r, g, b) => tone(r, g, b, { r: .9 }), W = pt(.36, .35, .32), R = pt(.27, .022, .026), B = pt(.022, .058, .19), Y = pt(.42, .29, .025), K = pt(.016, .016, .017), GREYD = tone(.085, .094, .102);
// ---- the round badge on wings, one for each air force. On the ground they wear their flag (livery.js)
const NAT = (a) => (a - 8) >> 1; // 0 Sweden, 1 Finland, 2 Norway, 3 Denmark
// ---- small tools
const bar = (k, a, b, r, m) => { const A = new V3(...a), D = new V3(...b).sub(A), L = D.length(); k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(D.x, D.z), () => k.cyl(r, r, L, 0, 0, 0, 'z', m, 7), -Math.asin(D.y / L)); };
const mgun = (k, x, y, z, ry = 0) => k.at(x, y, z, ry, () => { k.box(.10, .14, .52, 0, 0, 0, GUN, { b: .02 }); k.cyl(.028, .022, .62, 0, .05, .56, 'z', GUN, 8); k.cyl(.040, .040, .16, 0, .05, .36, 'z', GUN, 8); k.box(.05, .10, .10, 0, -.02, -.30, GUN, { b: .02 }); k.box(.15, .18, .20, .14, -.02, .02, M.olive, { b: .02 }); k.cyl(.03, .04, .22, 0, -.17, .02, 'y', M.dark, 8); });
// a gun barrel of true thickness from z0 to z1: [where, how long, how thick] of the fume extractor and of the sleeve near the mount; at the end a lip or a brake, and the dark bore
const barrel = (k, y, z0, z1, r, { bore, root, brake, m = C } = {}) => { const L = z1 - z0; k.cyl(r * 1.12, r, L, 0, y, (z0 + z1) / 2, 'z', m, 18); if (root) k.cyl(r * 1.75, r * 1.35, root, 0, y, z0 + root / 2, 'z', m, 18);
  if (bore) { const [at, l, t] = bore; k.cyl(t, t, l, 0, y, at, 'z', m, 18); for (const s of [-1, 1]) k.cyl(s > 0 ? t : r * 1.15, s > 0 ? r * 1.15 : t, .10, 0, y, at + s * (l / 2 + .05), 'z', m, 18); }
  if (brake) { k.cyl(r * 1.5, r * 1.5, .34, 0, y, z1 - .02, 'z', m, 18); for (const s of [-1, 1]) k.box(.03, r * 1.5, .14, s * r * 1.50, y - r * .75, z1 + .02, PIT, { b: 0 }); } else k.cyl(r * 1.18, r * 1.18, .12, 0, y, z1 - .05, 'z', m, 18); k.cyl(r * .62, r * .62, .02, 0, y, z1 + (brake ? .15 : .012), 'z', PIT, 14); };
const smoke = (k, x, y, z, n, dir) => both((s) => { for (let i = 0; i < n; i++) k.at(s * (x - i * .02), y + (i % 2) * .13, z - (i >> 1) * .15, s * dir, () => { k.cyl(.048, .048, .24, 0, 0, 0, 'z', C, 10); k.cyl(.038, .038, .01, 0, 0, .125, 'z', PIT, 10); }, -.35); });
const rolls = (k, w, r, x, y, z, n = 2) => { for (let i = 0; i < n; i++) { const q = r * (1 - i * .12); k.cyl(q, q, w * (1 - i * .12), x, y + i * r * 1.1, z - (i % 2) * r * .5, 'x', i % 2 ? M.canvasT : M.canvas, 12); for (const s of [-.3, .3]) k.cyl(q * 1.05, q * 1.05, .035, x + s * w, y + i * r * 1.1, z - (i % 2) * r * .5, 'x', M.dark, 12); } };
const basket = (k, w, h, d, x, y, z) => { for (const q of [0, h / 2, h]) { k.box(w, .025, .025, x, y + q, z - d, M.dark, { b: 0 }); both((s) => k.box(.025, .025, d, x + s * w / 2, y + q, z - d / 2, M.dark, { b: 0 })); } for (let i = 0; i <= 4; i++) k.box(.025, h, .025, x + (i / 4 - .5) * w, y, z - d, M.dark, { b: 0 }); k.box(w, .02, d, x, y, z - d / 2, M.dark, { b: 0 }); };

// ---- where the owner's colour, the flag and the aerials go. On what is made by hand the exporter wrote it down; on the scans it was read off drawings. The lists are those of coat.js
const laid = (l, at = [0, 0, 0], tur = 0) => { const o = { coat: [], air: [] }; for (const [t, ...v] of l || []) { if (t === 'own') { const [w, d, x, , z, rx] = v, h = d * Math.cos(rx) / 2; o.coat.push(['t', x + at[0] - w / 2, z + at[2] - h, x + at[0] + w / 2, z + at[2] + h, ...(tur ? [1] : [])]); } else if (t === 'side') { const [h, d, , y, z] = v; o.coat.push(['s', z + at[2] - d / 2, y + at[1] - h / 2, z + at[2] + d / 2, y + at[1] + h / 2, ...(tur ? [1] : [])]); } else if (t === 'flag') o.crest = [tur ? 'tur' : 'hull', v[1] + at[0], v[3] + at[2]]; else o.air.push([v[0] + at[0], v[1] + at[1], v[2] + at[2], v[3]]); } return o; };
const SCANS = {
  strv103: { coat: [['c', -.56, -.95, .40], ['t', .24, -1.18, .94, -.48], ['t', .52, -3.10, 1.22, -2.10], ['t', -1.22, -3.10, -.52, -2.10], ['s', -2.7, 1.12, -1.5, 1.42]], crest: ['hull', .75, 1.55], air: [[1.42, 1.98, -2.6, 2.0], [-1.42, 1.98, -2.6, 1.7]] },
  strv104: { coat: [['c', -.50, -.20, .40, 1], ['t', -.50, -1.24, .72, -.74, 1], ['t', -.95, -3.2, .95, -2.35], ['t', 1.05, 1.75, 1.66, 2.75], ['t', -1.66, 1.75, -1.05, 2.75], ['s', .9, .72, 2.3, 1.22], ['s', -2.2, .72, -1.1, 1.22]], crest: ['tur', .35, .75], air: [] },
  nm116a: { coat: [['t', -.83, -1.96, -.09, -1.56], ['t', .09, -1.96, .83, -1.56], ['t', 1.13, -.91, 1.47, .01], ['t', -1.47, -.91, -1.13, .01], ['c', .40, -.28, .30, 1], ['t', -.50, -1.53, .50, -1.27, 1], ['c', -.62, 1.06, .31]], crest: ['hull', 0, 1.90], air: [] },
  leo1a3: { coat: [['t', .07, -3.23, .97, -2.21], ['t', -.97, -3.23, -.07, -2.21], ['t', .11, -1.63, .73, -1.13, 1], ['t', -.73, -1.63, -.11, -1.13, 1], ['c', -.50, -.10, .30, 1], ['s', .51, .74, 1.40, 1.10], ['s', -2.28, .74, -1.39, 1.10]], crest: ['hull', .55, 1.98], air: [] },
  tgb11: { coat: [['t', -.72, -.92, .72, -.12], ['s', -.42, .74, .40, 1.16]], crest: ['hull', 0, -1.45], air: [[-.72, 2.2, -1.95, 2.0]] },
  // built by hand, with marks of their own that are too small to be told from above
  sba111: { coat: [['t', -1.05, 2.74, 1.05, 3.34]] }, carrier: { coat: [['t', -.70, .95, .70, 1.50]] }, bgbv: { coat: [['t', .30, 1.50, 1.40, 2.10]] },
  bv206: { coat: [['t', -.62, 2.02, .62, 2.52], ['t', -.62, -1.72, .62, -1.02], ['s', -2.35, .80, -1.35, 1.22]], crest: ['hull', 0, .85] },
  bo105: { coat: [['t', -.60, -1.35, .60, -.45], ['s', -1.35, .95, -.35, 1.75], ['s', -4.05, 1.80, -3.05, 2.20], ['t', -.22, -4.05, .22, -3.05]], air: [] },
};
const marks = (n, p = 'hull', at, tur) => { const q = laid(MARKS[n]?.[p], at, tur), s = tur || p !== 'hull' ? {} : SCANS[n] || {}; const [dx, , dz] = at || [0, 0, 0], go = ([k, ...v]) => k === 's' ? [k, v[0] + dz, v[1], v[2] + dz, ...v.slice(3)] : k === 't' ? [k, v[0] + dx, v[1] + dz, v[2] + dx, v[3] + dz, ...v.slice(4)] : [k, v[0] + dx, v[1] + dz, ...v.slice(2)]; return { coat: [...q.coat, ...(s.coat || []).map(go)], crest: s.crest || q.crest, air: [...q.air, ...(s.air || [])] }; };
const both2 = (a, b) => ({ coat: [...a.coat, ...b.coat], crest: b.crest || a.crest });
const wires = (k, l) => { for (const [x, y, z, h] of l) { k.cyl(.035, .045, .14, x, y + .07, z, 'y', M.dark, 8); antenna(k, x, y + .1, z, h); } };

// ---- what the scans lack. The Strv 103 came without the front half of its gun: it lies fixed on the slope, and the whole tank aims
const FIT = {
  leo1a3: (k) => wires(k, [[.72, 2.38, -1.80, 2.0], [-.72, 2.38, -1.80, 1.8]]),
  strv103: (k) => { barrel(k, 1.72, 3.62, 5.55, .078, { bore: [4.35, .52, .125] }); },
  strv104: (k) => { barrel(k, 1.95, 2.05, 6.35, .078, { bore: [4.55, .50, .132], root: .55 }); basket(k, 1.75, .30, .50, 0, 1.92, -1.58); rolls(k, 1.45, .15, 0, 2.08, -1.80); smoke(k, 1.30, 2.12, 1.02, 6, .55); // Lyran and smoke, the basket of the crew
    k.box(.34, .22, .30, .55, 2.47, .35, C, { b: .03 }); k.box(.26, .12, .02, .55, 2.53, .51, M.glass, { b: 0 }); wires(k, [[.85, 2.40, -1.05, 2.0], [-.85, 2.40, -1.05, 1.7]]); },
  nm116a: (k) => wires(k, [[.50, 2.28, -.75, 1.9], [-.50, 2.28, -.75, 1.9]]),
};
// the staff carrier: a tent rolled on its side, masts on their racks, the generator
const staff = (k) => { both((s) => { k.box(.46, .34, .86, s * .78, 1.96, -2.12, C, { b: .04 }); k.box(.40, .02, .80, s * .78, 2.30, -2.12, M.dark, { b: 0 }); wires(k, [[s * .95, 2.3, -2.55, 3.0], [s * .98, 1.75, .25, 2.4]]); }); k.cyl(.055, .045, 2.7, -.20, 3.28, -2.2, 'y', M.steel, 10); k.box(1.1, .035, .035, -.20, 4.30, -2.2, M.steel, { b: 0 }); k.box(.035, .035, 1.1, -.20, 4.48, -2.2, M.steel, { b: 0 }); for (const q of [-.5, .5]) { k.box(.03, .30, .03, -.20 + q, 4.15, -2.2, M.steel, { b: 0 }); k.box(.03, .30, .03, -.20, 4.33, -2.2 + q, M.steel, { b: 0 }); } both((s) => bar(k, [s * .75 - .2, 2.02, -2.0], [-.2, 3.3, -2.2], .012, M.dark));
  for (const y of [1.50, 1.74]) k.cyl(.12, .12, 1.8, -1.40, y, -1.25, 'z', M.canvasT, 12); for (const z of [-.7, -1.8]) k.box(.05, .60, .05, -1.40, 1.34, z, M.dark, { b: 0 }); k.at(0, 1.97, -.95, 0, () => k.box(1.5, .14, .7, 0, 0, 0, M.canvasT, { b: .05 })); };
const cargo = (k) => { for (let i = 0; i < 3; i++) both((s) => { k.box(1.0, .72, 1.1, s * .55, 1.24, .02 - i * 1.28, i === 1 ? M.olive : M.crate, { b: .03 }); for (const q of [-.34, .34]) k.box(1.02, .74, .05, s * .55, 1.235, .02 - i * 1.28 + q, M.dark, { b: 0 }); }); k.box(1.9, .5, 1.2, 0, 1.96, -.62, M.canvasT, { b: .14 }); };

// ---- the aeroplanes. wing, fin: where the round badge lies, as in planes.js
const PLANES = {
  fighter: { n: 'draken', wing: [2.3, -4.0, .46], fin: [2.55, -5.6, .30], gear: [[0, .55, 4.6, .24], [1.55, .85, -1.4, .34]], h: 4.2, muzzle: [0, 1.0, 5], jets: [[0, 1.25, -7.4]] },
  bomber: { n: 'viggen', wing: [2.35, -3.6, .55], fin: [3.9, -5.6, .36], gear: [[0, 1.0, 4.6, .28], [2.0, 1.3, -2.2, .42]], h: 5.4, muzzle: [0, 1.0, 0], jets: [[0, 1.95, -7.6]] },
  cas: { n: 'sk60', wing: [2.7, -.55, .40], fin: [2.2, -4.4, .26], gear: [[0, .8, 3.4, .22], [1.0, .8, -.5, .30]], h: 3.2, muzzle: [0, 1.2, 4], jets: [[.74, 1.22, -2.2], [-.74, 1.22, -2.2]] },
};
const legs = ([[, y, z, r], [x, h, q, r2]]) => (k) => { const tyre = (X, Z, r, w) => { k.cyl(r, r, w, X, r, Z, 'x', RUBBER, 18); k.cyl(r * .55, r * .55, w + .02, X, r, Z, 'x', M.steel, 12); }; both((s) => { tyre(s * .10, z, r, .12); tyre(s * x, q, r2, .20); bar(k, [s * x, r2, q], [s * x * .86, r2 + h, q], .06, M.steel); bar(k, [s * x, r2 + .1, q], [s * x * .86, r2 + h * .8, q + .5], .03, M.steel); }); k.cyl(.05, .05, y, 0, r + y / 2, z, 'y', M.steel, 8); };
const BOHUB = [0, 2.92, .15], BOTAIL = [.28, 2.72, -4.95], HK1 = [0, 4.25, 4.68], HK2 = [.07, 5.40, -5.17];

// ---- the ships, a size smaller than they are modelled (real.js). guns: [model, z, looks aft]; sits: how high its ring lies, where the deck does not say so
const SHIPS = {
  boat: { of: [{ n: 'spica' }, { n: 'rbs15n', at: [.95, 1.02, -7.35], L: 2 }, { n: 'rbs15n', at: [-.95, 1.02, -7.35], L: 2 }], guns: [[{ n: 'spica', p: 'gun' }, 2.12, 0, 1.76]], h: 6.5, hull: [2.3, 9], coat: [['t', -.85, -2.75, .85, -1.85], ['t', -.95, -5.35, .95, -4.05], ['t', -.62, 1.35, .62, 2.55, 1]], mz: { ssm: [[1.0, 1.7, -6.2], [-1.0, 1.7, -6.2], [1.3, 1.7, -6.2], [-1.3, 1.7, -6.2]] }, staff: [0, 1.05, -8.75, 1.8] },
  sweep: { of: [{ n: 'sweepn', L: 2 }], guns: [[{ n: 'sweepgn', L: 2 }, 5.9]], h: 7.5, hull: [2.7, 9.8], staff: [0, 1.75, -9.5, 2.2] },
  frigate: { of: [{ n: 'frigaten', L: 2 }], guns: [[{ n: 'frigategn', L: 2 }, 8.9], [{ n: 'frigategn', L: 2 }, -9.9, 1]], h: 9.5, hull: [2.7, 13.5], mz: { samN: [[0, 3.6, -5.6]], asroc: [[0, 4.0, 6.4]] }, staff: [0, 1.9, -13.1, 2.6] },
  cruiser: { of: [{ n: 'cruisern', L: 2 }], guns: [[{ n: 'cruisergn', L: 2 }, 11.6], [{ n: 'cruiserkn', L: 2 }, -12.0, 1]], h: 11, hull: [3.3, 17.5], mz: { samN: [[0, 4.2, -8.6]], bofors: [[2.2, 4.6, 1], [-2.2, 4.6, 1]] }, staff: [0, 2.0, -17.0, 3.2] },
  lander: { of: [{ n: 'landern', L: 2 }], guns: [], h: 5, hull: [2.4, 7.2], coat: [-.75, -.35, .05, .45].flatMap((x) => [['t', x, -4.6, x + .40, -4.0], ['t', x, -4.0, x + .40, -3.4]]).concat([-1, 1].map((s) => ['t', Math.min(s * 1.25, s * 1.95), -1.6, Math.max(s * 1.25, s * 1.95), .8])), mz: { mg: [[1.5, 3.2, -4], [-1.5, 3.2, -4]] }, staff: [0, 1.5, -7.0, 1.6] },
  sub: { of: [{ n: 'nacken' }], guns: [], h: 3, hull: [1.55, 11], coat: [['t', -.5, -4.6, .5, -3.8], ['t', -.5, -3.8, .5, -3.0], ['t', -.5, -3.0, .5, -2.2]], mz: { torp: [[.6, .2, 11], [-.6, .2, 11]] }, scope: 1.8 /* where the periscope stands, in the tower */ },
};
// ---- what the game asks for. h: what real.js lends us
export function nordicTable(h) {
  const { part, K, rotor, tail, shrink, man, fuse, base, marksOf } = h;
  // where a gun ends: the foremost points of the part that carries it
  const tip = (p) => { const q = p.geo.attributes.position.array, n = p.geo.index ? p.geo.userData.draw[0][1] : q.length / 3, I = p.geo.index?.array; let z = -1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) z = Math.max(z, q[(I ? I[i] : i) * 3 + 2]); for (let i = 0; i < n; i++) { const v = (I ? I[i] : i) * 3; if (q[v + 2] < z - .1) continue; x0 = Math.min(x0, q[v]); x1 = Math.max(x1, q[v]); y0 = Math.min(y0, q[v + 1]); y1 = Math.max(y1, q[v + 1]); } return [(x0 + x1) / 2, (y0 + y1) / 2, z + .1]; };
  // on tracks: hull and turret. of: [model, part of the hull, model of the turret, its part, where it turns]
  const tracked = ([n, p, tn, tp, pv], h0, { on, up, ...more } = {}) => () => { const a = marks(n, p), b = marks(tn, tp, undefined, 1), t = part([{ n: tn, p: tp }], K((k) => { wires(k, b.air); (FIT[tn] || (() => {}))(k); up?.(k); }), 'tur', pv); return { parts: [part([{ n, p }], K((k) => { wires(k, a.air); on?.(k); })), t], muzzle: tip(t), h: h0, wreck: 1, ...both2(a, b), ...more }; };
  const plain = (pieces, muzzle, h0, { on, load, ...more } = {}) => () => { const l = pieces.map((q) => marks(q.n, q.p, q.at)), kit = K((k) => { l.forEach((m) => wires(k, m.air)); pieces.forEach((q) => FIT[q.n]?.(k)); on?.(k); }); return { parts: [part(pieces, kit), ...(load ? [{ ...part([], K(load)), load: 1 }] : [])], muzzle, h: h0, wreck: 1, coat: l.flatMap((m) => m.coat), crest: l.find((m) => m.crest)?.crest, ...more }; };
  const flown = (t) => (a) => { const { n, wing, fin, gear, ...o } = PLANES[t], skin = [{ n }], F = feel(fuse(skin, null)); return { parts: [part(skin, K((k) => { for (const s of [-1, 1]) { const [x, z, r] = wing, y = (e) => F.top(s * (x + e), z) ?? 2; k.at(s * x, y(0) + .012, z, 0, () => roundel(k, a, r), 0, Math.atan2(y(.3) - y(-.3), .6) * s); const [fy, fz, fr] = fin, fx = F.side(s, fy, fz); if (fx !== undefined) k.at(fx + s * .012, fy, fz, 0, () => roundel(k, a, fr), 0, -s * Math.PI / 2); } })), { ...part([], K(legs(gear))), gear: 1 }], tips: 1, skin: n, wreck: 1, ...o }; };
  const S = .76, sm = (v) => v.map((q, i) => i < 3 ? q * S : q), ship = (t) => () => { const q = SHIPS[t], G = q.guns, hull = part(q.of, q.staff && K((k) => { const [x, y, z, l] = q.staff; k.cyl(.05, .035, l, x, y + l / 2, z, 'y', M.steel, 6); })), F = G.length && feel(hull.geo), mk = q.of.flatMap(({ n }) => marksOf(n)), guns = G.map(([g, z, rear, y = F.top(0, z)], i) => { const own = g.p, at = [0, y, z]; return { ...shrink(part([own ? g : { ...g, at }], null, 'tur', at)), aux: i, rear }; });
    return { parts: [shrink(hull), ...guns, ...mk.filter((m) => m[0] === 'dish').map(([, x, y, z, w], i) => ({ ...shrink(part([{ n: 'dish0', at: [x, y, z], s: w / 2, L: 2 }], null, 'dish', [x, y, z])), rate: i & 1 ? -1.3 : 1.7 }))], muzzle: guns.length ? tip(guns[0]) : [0, 1.5 * S, 0], mz: q.mz && Object.fromEntries(Object.entries(q.mz).map(([w, l]) => [w, l.map(sm)])), h: q.h * S, hull: sm(q.hull), bb: 1, wreck: 1, coat: q.coat?.map(([k, ...v]) => [k, ...v.slice(0, 4).map((e) => e * S), ...v.slice(4)]), funnels: mk.filter((m) => m[0] === 'stack').map(([s, ...v]) => [s, ...v.map((e) => e * S)]) }; };
  const snow = (cross) => plain([{ n: 'bv206' }], cross ? [0, 2, 1] : [0, 2.45, 2.6], 2.6, cross ? { cross: [-1.85, 1.10, .30], top: [-1.35, .42], coat: [['t', -.62, 2.02, .62, 2.52], ['t', -.62, -2.75, .62, -2.25]] } : { on: (k) => { k.box(1.35, .20, .72, 0, 2.13, -2.45, M.canvasT, { b: .08 }); } });
  // the barrel of the howitzer is a piece of its own, so that it can rise (see battery.js)
  const KP = [0, 1.62, -1.75], AX = [0, 1.12, 1.5], isGun = (x, y, z) => z > 1.42 && Math.abs(x) < .42 && y > .78, kanon = () => { const a = marks('bandkanon', 'hull'), b = marks('bandkanon', 'tur', undefined, 1); return { parts: [part([{ n: 'bandkanon' }], K((k) => wires(k, a.air))), part([{ n: 'bandkanon', p: 'tur', cut: isGun }], K((k) => wires(k, b.air)), 'tur', KP), { ...part([{ n: 'bandkanon', p: 'tur', cut: (x, y, z) => !isGun(x + AX[0], y + AX[1], z + AX[2]) }], null, 'guns', AX.map((v, i) => v + KP[i])), pivot: AX, rest: 0, high: 1, on: 1 }], muzzle: [0, 1.12, 8.43], h: 3.6, wreck: 1, ...both2(a, b) }; };
  const N = { truck: plain([{ n: 'sba111' }], [0, 2, 1], 3, { load: cargo }), jeep: plain([{ n: 'tgb11' }], [0, 2.5, .6], 2.6), apc: snow(0), ambu: snow(1), ifv: tracked(['pbv', 'hull', 'pbv', 'tur', [.62, 1.92, .10]], 2.6), mcv: tracked(['pbv', 'hull', 'pbv', 'tur', [.62, 1.92, .10]], 3, { on: staff }), tank: plain([{ n: 'strv103' }], [0, 1.72, 5.65], 2.3), heavy: tracked(['strv104', 'hull', 'strv104', 'tur', [0, 1.58, .15]], 3), td: tracked(['carrier', 'hull', 'carrier', 'tow', [0, 1.86, -.95]], 2.9), spaa: tracked(['carrier', 'hull', 'carrier', 'rbs', [0, 1.86, -.95]], 3.1), arty: kanon, fixer: tracked(['bgbv', 'hull', 'bgbv', 'tur', [-.55, 2.12, 1.05]], 2.8),
    mlay: plain([{ n: 'sba111', at: [0, 0, 1.4], w: 'sbaplough' }, { n: 'ffv' }, { n: 'ffv', p: 'mines' }], [0, 2, 1], 3),
    mlrs: () => { const m = marks('rm70'), pv = [0, .12, -2.75]; return { parts: [part([{ n: 'rm70' }], K((k) => wires(k, m.air))), part([], K((k) => k.at(...pv, 0, () => grad(k))), 'tur', pv)], muzzle: [0, 2.36, 3.62], h: 3.4, wreck: 1, coat: m.coat, crest: m.crest }; },
    scud: () => { const pv = [0, 1.62, -2.9], m = marks('sbat'); return { parts: [part([{ n: 'sbat' }], K((k) => wires(k, m.air))), part([{ n: 'sbat', p: 'rail' }], null, 'lift', pv), { ...part([{ n: 'sbat', p: 'rb08' }], K((k) => { const [, w, d, x, y, z] = MARKS.sbat.rb08[0]; k.box(w, .015, d, x, y + .004, z, M.team, { b: 0 }); }), 'lift', pv), round: 1, base: [0, .73, -.7] }], h: 3.4, wreck: 1, foot: [1.5, 3.3], coat: m.coat, crest: m.crest }; },
    fighter: flown('fighter'), cas: flown('cas'), bomber: flown('bomber'),
    heli: () => ({ ...plain([{ n: 'bo105' }], [1.1, 1.0, 1.0], 3.2)(), wreck: undefined }), lift: (a) => { const l = [{ n: 'hkp4' }], F = feel(fuse(l, null)); return { parts: [part(l, K((k) => { k.at(0, (F.top(0, 1.6) ?? 3.2) + .03, 1.6, 0, () => badge(k, a, .62)); for (const s of [-1, 1]) { const x = F.side(s, 2.2, 1.2); if (x !== undefined) k.at(x + s * .03, 2.2, 1.2, 0, () => roundel(k, a, .42), 0, -s * Math.PI / 2); } }))], muzzle: [0, 1, 6], h: 5.2, tips: 1, skin: 'hkp4' }; }, ...Object.fromEntries(Object.keys(SHIPS).map((t) => [t, ship(t)])) };
  { const { heli, lift, sub, boat } = N; N.heli = () => { const m = heli(); m.parts.push(...rotor(4, 4.92, .30, BOHUB), ...tail(2, .95, .18, BOTAIL)); return m; }; N.lift = (a) => { const m = lift(a); m.parts.push(...rotor(3, 7.6, .46, HK1), ...rotor(3, 7.6, .46, HK2)); return m; };
    N.sub = () => { const m = sub(), s = base.sub[0](0); m.parts.push({ ...s.parts.find((p) => p.spin === 'scope'), scope: [0, 0, SHIPS.sub.scope * S] }); return m; }; }
  // the group boat has the seats, the helm and the gun of the other open boats
  N.rhib = (a) => { const b = base.rhib[0](0); return { ...b, parts: [shrink(part([{ n: 'rhibn', L: 2 }], K((k) => { for (const s of [-1, 1]) for (const z of [-2.0, .6]) k.box(.26, .03, .95, s * 1.05, 1.13, z, M.team, { b: .008 }); k.at(0, 1.13, 3.55, 0, () => badge(k, a, .42)); })), 1.08), ...b.parts.slice(1)] }; };
  // one of its own for each country
  [N.ikv, N.sav57, N.nm116, N.leo1] = [tracked(['ikv91', 'hull', 'ikv91', 'tur', [0, 1.42, .15]], 2.5), tracked(['zsu57', 'hull', 'zsu57', 'tur', [0, 1.40, .35]], 2.8), tracked(['nm116a', 'hull', 'nm116a', 'tur', [0, 1.50, .30]], 2.7), tracked(['leo1a3', 'hull', 'leo1a3', 'tur', [0, 1.60, .395]], 2.9)];
  const gunOf = (a) => NAT(a) === 1 ? 'ak' : 'fal'; for (const t of ['rifle', 'eng', 'at', 'mgun']) N[t] = (a) => man(t, 0, { w: { rifle: gunOf(a), eng: gunOf(a) }[t], cloth: 1 }); N.spec = (a) => man('spec', 0, { cloth: 2 });
  N.aa = () => { const m = man('crew', 0, { cloth: 1 }); return { ...m, hold: 'none', stand: 1, parts: [m.parts[0], { geo: h.held([{ n: 'rbs70' }]) }], muzzle: [0, 1.5, 1.4] }; };
  return N;
}
