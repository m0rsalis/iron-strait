// The aeroplanes, built by hand after photographs. What tells them apart from above is their plan: the F-16 is one engine with a glass bubble in front of straight-edged wings, the MiG-29 a flat body between
// two engines with two fins, the F-111 and the Su-24 seat their crews side by side in front of wings that swing back, the Su-25 is a straight-winged workhorse with pods on its wing tips.
// x to its left, y up, z forward, in metres, standing on its wheels at height 0. The wheels are a part of their own, which is folded away in flight.
import { Vector3 as V3 } from 'three'; import { lib } from './models.js'; import { both, loft, tone, PIT, IRON, RUBBER, GUN as GUN_M } from './forge.js';
const { M } = lib;
const SEAM = tone(.030, .032, .034, { r: 1 }), SOOT = tone(.022, .020, .018, { r: .9 }), HOT = tone(.105, .092, .078, { r: .45 }), LIP = tone(.20, .21, .22), POD = tone(.20, .21, .20), SHOT = tone(.34, .34, .33, { r: .5 }), BOMB = tone(.070, .080, .042), WALK = tone(.045, .048, .050, { r: 1 });
const mix = (a, b, u) => a + (b - a) * u;
// a wing or a fin from its root to its tip, each [x, y, front edge, back edge, thickness]. bands: [share of the span where it begins, material]. up: it stands on end
const PROFILE = [[0, 0], [.06, .30], [.32, .50], [.70, .30], [1, .02]];
const foil = (k, a, b, bands, up = 0) => {
  const P = (u, c, h) => { const [x, y, f, r, t] = a.map((v, i) => mix(v, b[i], u)); return new V3(x + (up ? h * t : 0), y + (up ? 0 : h * t), mix(f, r, c)); }, face = (q, m, out) => { const n = new V3().subVectors(q[2], q[0]).cross(new V3().subVectors(q[3], q[1])); k.quad(...(n.dot(out) < 0 ? [q[0], q[3], q[2], q[1]] : q), m); }, out = (s) => up ? new V3(s, 0, 0) : new V3(0, s, 0);
  bands.forEach(([u0, m], i) => { const u1 = bands[i + 1]?.[0] ?? 1; for (const s of [-1, 1]) for (let j = 0; j + 1 < PROFILE.length; j++) { const [c0, h0] = PROFILE[j], [c1, h1] = PROFILE[j + 1]; face([P(u0, c0, h0 * s), P(u1, c0, h0 * s), P(u1, c1, h1 * s), P(u0, c1, h1 * s)], m, out(s)); } });
  { const m = bands[bands.length - 1][1], e = P(1, .5, 0).sub(P(0, .5, 0)); for (let j = 0; j + 1 < PROFILE.length; j++) { const [c0, h0] = PROFILE[j], [c1, h1] = PROFILE[j + 1]; face([P(1, c0, h0), P(1, c1, h1), P(1, c1, -h1), P(1, c0, -h0)], m, e); } }
  const high = (c) => { let j = 0; while (j + 2 < PROFILE.length && c > PROFILE[j + 1][0]) j++; const [c0, h0] = PROFILE[j], [c1, h1] = PROFILE[j + 1]; return mix(h0, h1, (c - c0) / (c1 - c0)); };
  // a joint on its upper side (on both sides of a fin) between two spots given as shares of span and depth
  const line = (u0, c0, u1, c1, m = SEAM, w = .045) => { for (const s of up ? [-1, 1] : [1]) for (let i = 0; i < 4; i++) { const p = (q, e) => { const u = mix(u0, u1, q), c = mix(c0, c1, q), v = P(u, c, high(c) * s); v.addScaledVector(out(s), .014); if (Math.abs(u1 - u0) > .05) v.z += e * w / 2; else v[up ? 'y' : 'x'] += e * w / 2; return v; }; face([p(i / 4, -1), p((i + 1) / 4, -1), p((i + 1) / 4, 1), p(i / 4, 1)], m, out(s)); } };
  return { P, line, on: (u, c) => P(u, c, high(c)) };
};
const hoop = (k, at, z, m = SEAM, w = .05, g = .012, x = 0) => { const a = at(z), b = at(z - w); if (a && b) loft(k, [[a[0], a[1] + g, a[2] - g, a[3] + g, a[4]], [b[0], b[1] + g, b[2] - g, b[3] + g, b[4]]], m, { x, step: 9, n: 16, open: 1 }); };
const body = (k, st, m, o = {}) => loft(k, st, m, { step: .6, n: 16, ...o });
const nozzle = (k, x, y, z, r, l) => { k.cyl(r * .92, r, l * .45, x, y, z - l * .22, 'z', HOT, 14, 0); k.cyl(r * .74, r * .92, l * .55, x, y, z - l * .72, 'z', SOOT, 14, 0); k.cyl(r * .80, r * .80, .04, x, y, z - l * .46, 'z', IRON, 14, 0); k.cyl(r * .66, r * .66, .03, x, y, z - l - .01, 'z', PIT, 14, 1); };
const aam = (k, x, y, z, l, r = .075) => { k.cyl(r, r, l, x, y, z, 'z', SHOT, 6, 0); k.cyl(r, .01, l * .10, x, y, z + l * .55, 'z', M.dark, 8); for (const [q, w] of [[.32, .24], [-.42, .32]]) { k.box(w * 2, .02, .22, x, y - .01, z + q * l, SHOT, { b: 0 }); k.box(.02, w * 2, .22, x, y - w, z + q * l, SHOT, { b: 0 }); } };
const bomb = (k, x, y, z, l = 2.2, r = .16) => { k.cyl(r, r, l * .5, x, y, z, 'z', BOMB, 7, 0); k.cyl(r, .03, l * .24, x, y, z + l * .37, 'z', BOMB, 7, 0); k.cyl(.06, r, l * .26, x, y, z - l * .38, 'z', BOMB, 7, 0); k.box(r * 2.2, .02, l * .14, x, y - .01, z - l * .46, BOMB, { b: 0 }); k.box(.02, r * 2.2, l * .14, x, y - r * 1.1, z - l * .46, BOMB, { b: 0 }); };
const tank = (k, x, y, z, l, r, m) => body(k, [[z + l / 2, .03, y - .03, y + .03], [z + l * .36, r * .72, y - r * .72, y + r * .72], [z + l * .16, r, y - r, y + r], [z - l * .16, r, y - r, y + r], [z - l * .38, r * .6, y - r * .6, y + r * .6], [z - l / 2, .03, y - .03, y + .03]], m, { x, n: 9 });
const rockets = (k, x, y, z, l = 1.9, r = .24) => { k.cyl(r, r, l, x, y, z, 'z', POD, 9, 1); k.cyl(r, r * .5, l * .18, x, y, z - l * .58, 'z', POD, 9, 1); k.cyl(r * .94, r * .94, .03, x, y, z + l / 2 + .01, 'z', PIT, 14); };
const pylon = (k, x, y0, y1, z, l, m) => k.box(.09, y1 - y0, l, x, y0, z, m, { b: 0 });
const badges = (k, badge, w, u, c, r) => { const q = w.on(u, c), e = w.on(u + .05, c), s = Math.sign(q.x); k.at(q.x, q.y + .035, q.z, 0, () => badge(k, r), 0, Math.atan((e.y - q.y) / (e.x - q.x)) || 0); return s; };
const leg = (k, x, y, z, r, w = .2) => { k.cyl(r, r, w, x, r, z, 'x', RUBBER, 14); k.cyl(r * .55, r * .55, w + .03, x, r, z, 'x', M.steel, 10); k.cyl(.06, .06, y - r, x * .92, (y + r) / 2, z, 'y', M.steel, 7); };
const glass = (k, st, hoops, m, o = {}) => { const at = body(k, st, M.glass, { step: .34, ...o }); for (const z of hoops) hoop(k, at, z, m, .08, .02); return at; };
// skin colours: d the darker upper side, l the paler rest, c the tip of a fin
const FALCON = { d: tone(.098, .108, .118, { r: .55 }), l: tone(.160, .172, .184, { r: .55 }), n: tone(.080, .085, .090, { r: .5 }) }, FULCRUM = { d: tone(.105, .135, .118, { r: .6 }), l: tone(.205, .225, .215, { r: .6 }), n: tone(.120, .128, .128, { r: .5 }) }, FENCER = { d: tone(.165, .182, .194, { r: .55 }), l: tone(.24, .25, .245, { r: .5 }), n: tone(.33, .33, .315, { r: .5 }) }; // the greys of the real paints, in linear light. Any paler and they are white in the sun
const AHEAD = .65; // so far forward that their long tails clear the back wall of a hangar
const T = M.team, scaled = (fn, s) => (k, b) => k.at(0, 0, AHEAD, 0, () => fn(k, b), 0, 0, s);

function falcon(k, badge) {
  const { d, l, n } = FALCON, at = body(k, [[8.0, .03, 1.93, 1.99], [7.7, .12, 1.84, 2.08], [7.0, .29, 1.68, 2.22], [6.0, .45, 1.52, 2.40], [5.0, .55, 1.46, 2.52], [3.8, .62, 1.44, 2.58], [2.2, .72, 1.42, 2.62], [.3, .80, 1.40, 2.64], [-1.8, .80, 1.40, 2.60], [-3.6, .72, 1.42, 2.52], [-5.0, .60, 1.46, 2.42], [-5.7, .54, 1.48, 2.38]], l);
  k.cyl(.03, .012, .7, 0, 1.96, 8.3, 'z', M.steel, 6); const nose = [6.55, 7.0, 7.7, 8.0].map((z) => at(z)).reverse(); body(k, nose.map(([z, w, a, b, e]) => [z + .01, w + .012, a - .012, b + .012, e]), n); // the radome is darker than the rest
  body(k, [[2.95, .30, 2.40, 2.98], [1.6, .30, 2.40, 2.90], [-.6, .25, 2.40, 2.84], [-2.4, .19, 2.40, 2.84], [-4.0, .16, 2.40, 2.78], [-6.0, .13, 2.30, 2.66]], d); glass(k, [[5.55, .07, 2.36, 2.52], [5.1, .30, 2.30, 2.80], [4.4, .43, 2.30, 3.07], [3.6, .46, 2.30, 3.15], [2.95, .40, 2.30, 3.04], [2.45, .26, 2.30, 2.86]], [5.05, 3.05], d);
  body(k, [[3.35, .47, .86, 1.46, 2.7], [2.6, .52, .84, 1.54, 2.7], [1.0, .57, .90, 1.70, 2.5], [-1.5, .52, 1.10, 1.80, 2.4], [-3.2, .30, 1.36, 1.80, 2.2]], l); body(k, [[3.37, .40, .93, 1.38, 2.7], [3.36, .40, .93, 1.38, 2.7]], PIT, { step: 9 }); // the mouth of the engine hangs under the cockpit
  nozzle(k, 0, 1.93, -5.65, .53, 1.05); k.box(.30, .42, 3.6, 0, 2.44, -4.5, l, { b: .06, t: [.5, .92] });
  const fin = foil(k, [0, 2.70, -2.1, -5.9, .16], [0, 5.05, -5.0, -6.45, .07], [[0, l], [.86, T]], 1); fin.line(.04, .74, .84, .74);
  both((s) => {
    foil(k, [s * .45, 2.06, 4.7, .6, .10], [s * 1.25, 2.02, 1.45, .6, .05], [[0, l]]); // the strake along the cockpit
    const w = foil(k, [s * .70, 2.02, 1.95, -2.55, .24], [s * 4.70, 2.00, -1.42, -2.55, .08], [[0, d], [.80, T], [.96, d]]); w.line(.03, .16, .78, .22); w.line(.03, .74, .62, .74); w.line(.62, .74, .62, .99); w.line(.32, .20, .32, .72); badges(k, badge, w, .52, .48, .60);
    const t = foil(k, [s * .62, 1.92, -3.75, -6.35, .14], [s * 2.80, 1.62, -5.70, -6.50, .05], [[0, d], [.55, T], [.92, d]]); t.line(.05, .30, .5, .30);
    foil(k, [s * .50, 1.46, -3.8, -5.1, .06], [s * .78, .84, -4.3, -5.2, .04], [[0, l]], 1);
    aam(k, s * 4.80, 2.00, -1.75, 2.9); pylon(k, s * 3.15, 1.66, 1.96, -1.55, 1.4, l); aam(k, s * 3.15, 1.60, -1.35, 2.9); pylon(k, s * 1.80, 1.62, 1.96, -.9, 2.4, l); tank(k, s * 1.80, 1.34, -.55, 5.4, .33, l);
  });
  for (const z of [4.95, 2.2, .2, -2.0, -3.9]) hoop(k, at, z); k.box(.34, .02, .9, 0, 2.88, .9, WALK, { b: 0 });
}
function fulcrum(k, badge) {
  const { d, l, n } = FULCRUM, at = body(k, [[8.6, .03, 2.0, 2.06], [8.2, .16, 1.88, 2.18], [7.4, .36, 1.70, 2.40], [6.4, .52, 1.60, 2.60], [5.2, .60, 1.58, 2.70], [3.8, .64, 1.62, 2.76], [2.0, .70, 1.70, 2.76], [0, .72, 1.80, 2.72], [-2.5, .56, 1.90, 2.60], [-4.6, .36, 2.0, 2.46], [-6.4, .20, 2.05, 2.34], [-7.3, .06, 2.12, 2.26]], l);
  k.cyl(.035, .012, 1.0, 0, 2.03, 9.0, 'z', M.steel, 6); body(k, [8.6, 8.2, 7.4, 6.95].map((z) => at(z)).map(([z, w, a, b, e]) => [z + .01, w + .012, a - .012, b + .012, e]), n);
  body(k, [[3.1, .36, 2.5, 3.10], [1.4, .42, 2.45, 3.04], [-.8, .38, 2.40, 2.90], [-3.0, .28, 2.35, 2.70], [-5.0, .16, 2.25, 2.48]], d); glass(k, [[5.85, .08, 2.52, 2.66], [5.35, .34, 2.42, 2.96], [4.6, .43, 2.42, 3.18], [3.8, .43, 2.42, 3.22], [3.1, .36, 2.42, 3.12], [2.7, .26, 2.42, 2.98]], [5.25, 3.25], d);
  both((s) => {
    foil(k, [s * .40, 2.26, 6.0, -5.2, .42], [s * 1.80, 2.18, 1.70, -4.6, .20], [[0, d]]); // the flat body between the engines, drawn out forward to a point beside the cockpit
    const e = body(k, [[3.35, .42, 1.16, 2.02, 6], [2.4, .50, .98, 2.10, 5], [.6, .55, .96, 2.20, 4], [-2.0, .60, 1.08, 2.40, 2.8], [-4.2, .58, 1.22, 2.42, 2.2], [-5.6, .50, 1.32, 2.30, 2]], l, { x: s * 1.02 }); body(k, [[3.37, .34, 1.24, 1.94, 6], [3.36, .34, 1.24, 1.94, 6]], PIT, { x: s * 1.02, step: 9 }); for (const z of [1.6, -1.2, -3.2, -4.6]) hoop(k, e, z, SEAM, .05, .012, s * 1.02);
    nozzle(k, s * 1.02, 1.81, -5.55, .50, 1.15); for (let i = 0; i < 4; i++) k.box(.50, .03, .07, s * 1.05, 2.34, 2.0 - i * .22, SEAM, { b: 0 }); // the slits it breathes through while it rolls
    const w = foil(k, [s * 1.65, 2.18, 1.65, -3.10, .26], [s * 5.68, 1.96, -2.15, -3.50, .08], [[0, l], [.18, d], [.44, l], [.80, T], [.95, l]]); w.line(.05, .12, .78, .18); w.line(.05, .74, .78, .74); w.line(.46, .74, .46, .99); w.line(.30, .18, .30, .72); badges(k, badge, w, .60, .50, .56);
    const t = foil(k, [s * 1.50, 2.02, -4.55, -7.05, .15], [s * 3.90, 1.92, -6.95, -8.05, .05], [[0, d], [.55, T], [.92, l]]); t.line(.05, .25, .5, .25);
    const f = foil(k, [s * 1.50, 2.36, -1.9, -5.7, .15], [s * 1.80, 4.72, -4.95, -6.25, .07], [[0, d], [.42, l], [.86, T]], 1); f.line(.05, .78, .8, .78);
    pylon(k, s * 2.35, 1.72, 2.12, -.9, 1.7, l); aam(k, s * 2.35, 1.62, -.7, 3.9, .11); for (const [x, z] of [[3.45, -1.7], [4.50, -2.3]]) { pylon(k, s * x, 1.74, 2.04, z, 1.1, l); aam(k, s * x, 1.68, z + .15, 2.4); }
  });
  for (const z of [6.0, 3.0]) hoop(k, at, z);
}
function frogfoot(k, badge) {
  const m = M.camo, at = body(k, [[7.45, .16, 1.78, 2.06, 2.6], [7.2, .26, 1.70, 2.16, 2.6], [6.4, .46, 1.56, 2.46, 2.7], [5.4, .62, 1.48, 2.74, 2.8], [4.2, .68, 1.46, 2.88, 2.8], [2.6, .68, 1.46, 2.92, 2.7], [0, .64, 1.48, 2.92, 2.5], [-2.6, .54, 1.62, 2.88, 2.4], [-5.0, .38, 1.92, 2.80, 2.2], [-7.4, .17, 2.24, 2.62, 2]], m);
  k.box(.20, .20, .03, 0, 1.83, 7.45, M.glass, { b: 0 }); both((s) => k.cyl(.03, .015, 1.5, s * .24, 2.18, 7.7, 'z', M.steel, 6)); k.cyl(.10, .10, .34, 0, 2.43, -7.55, 'z', SOOT, 10);
  body(k, [[3.85, .39, 2.6, 3.24], [2.6, .40, 2.6, 3.16], [.4, .36, 2.6, 3.06], [-2.4, .28, 2.6, 2.98], [-5.0, .16, 2.5, 2.86]], m); glass(k, [[5.45, .10, 2.60, 2.78], [5.0, .35, 2.5, 3.06], [4.4, .42, 2.5, 3.26], [3.85, .41, 2.5, 3.27], [3.7, .39, 2.5, 3.22]], [4.95, 3.98], m);
  const fin = foil(k, [0, 2.78, -3.9, -7.0, .18], [0, 4.85, -5.95, -7.25, .08], [[0, m], [.86, T]], 1); fin.line(.08, .72, .82, .72);
  both((s) => {
    const e = body(k, [[3.05, .44, 1.42, 2.36, 2.3], [2.2, .52, 1.36, 2.46, 2.3], [.2, .56, 1.32, 2.52, 2.3], [-2.0, .54, 1.38, 2.50, 2.2], [-3.8, .44, 1.52, 2.38, 2.1], [-4.5, .36, 1.60, 2.30, 2]], m, { x: s * 1.0 }); hoop(k, e, 3.04, LIP, .05, .015, s); body(k, [[3.08, .37, 1.50, 2.28, 2.3], [3.07, .37, 1.50, 2.28, 2.3]], PIT, { x: s, step: 9 }); for (const z of [1.4, -.6, -2.6]) hoop(k, e, z, SEAM, .05, .012, s); k.cyl(.27, .35, .5, s, 1.95, -4.7, 'z', SOOT, 16); k.cyl(.24, .24, .03, s, 1.95, -4.96, 'z', PIT, 16);
    const w = foil(k, [s * 1.10, 2.62, 1.55, -2.10, .34], [s * 6.95, 2.34, -.75, -2.30, .16], [[0, m], [.80, T], [.94, m]]); w.line(.04, .14, .78, .14); w.line(.08, .72, .78, .72); w.line(.52, .72, .52, .99); w.line(.30, .16, .30, .7); w.line(.56, .16, .56, .7); badges(k, badge, w, .66, .46, .56);
    k.cyl(.17, .17, 1.7, s * 7.02, 2.32, -1.35, 'z', m, 12); k.cyl(.17, .05, .45, s * 7.02, 2.32, -.28, 'z', m, 12); k.cyl(.05, .17, .5, s * 7.02, 2.32, -2.44, 'z', SOOT, 12); // the pods at the tips: they open to brake
    const t = foil(k, [s * .30, 2.66, -4.85, -6.75, .16], [s * 2.35, 2.78, -5.75, -6.95, .07], [[0, m], [.55, T], [.90, m]]); t.line(.05, .68, .5, .68);
    for (const [x, q] of [[2.0, 0], [2.95, 1], [3.9, 1], [4.8, 2], [5.7, 3]]) { const y = 2.50 - (x - 1.1) * .048, z = .1 - (x - 2) * .3; pylon(k, s * x, y - .42, y - .02, z, 1.4, m); if (!q) tank(k, s * x, y - .72, z, 4.6, .30, m); else if (q === 1) rockets(k, s * x, y - .64, z + .2); else if (q === 2) bomb(k, s * x, y - .58, z + .1); else aam(k, s * x, y - .48, z + .2, 2.1, .06); }
  });
  for (const z of [6.2, 3.4, 1.0, -1.4, -3.6, -5.4]) hoop(k, at, z);
}
const aardvark = scaled((k, badge) => {
  const m = M.camo, at = body(k, [[11.3, .03, 1.92, 1.98], [10.8, .17, 1.80, 2.10], [9.8, .42, 1.62, 2.34], [8.6, .68, 1.44, 2.56], [7.2, .90, 1.32, 2.74], [5.4, 1.02, 1.28, 2.90, 2.4], [3.0, 1.12, 1.28, 3.0, 2.8], [0, 1.30, 1.30, 3.0, 3.2], [-4.0, 1.45, 1.36, 2.94, 3.4], [-7.2, 1.42, 1.46, 2.80, 3.2], [-8.8, 1.30, 1.55, 2.66, 3]], m);
  body(k, [11.3, 10.8, 9.8, 9.0].map((z) => at(z)).map(([z, w, a, b, e]) => [z + .01, w + .014, a - .014, b + .014, e]), SEAM); // black radome
  body(k, [[4.95, .76, 2.6, 3.20], [3.0, .74, 2.6, 3.20], [0, .62, 2.6, 3.20], [-4.0, .42, 2.6, 3.12], [-7.0, .24, 2.5, 2.96]], m); glass(k, [[8.3, .22, 2.45, 2.62], [7.6, .62, 2.40, 2.92], [6.7, .82, 2.40, 3.16], [5.8, .86, 2.40, 3.25], [5.0, .78, 2.40, 3.22], [4.85, .74, 2.4, 3.18]], [7.45, 5.15], m); k.at(0, 0, 0, 0, () => { for (const [y, z, h] of [[3.05, 7.05, .33], [3.22, 6.1, .07]]) k.at(0, y, z, 0, () => k.box(.12, .06, 1.15, 0, 0, 0, m, { b: 0 }), h); }); // two seats side by side under two lids
  both((s) => {
    foil(k, [s * .80, 2.60, 4.6, -3.4, .60], [s * 2.45, 2.60, .95, -3.0, .36], [[0, m]]);
    const e = body(k, [[1.5, .46, 1.10, 2.24, 2.2], [.4, .54, 1.02, 2.34, 2.2], [-2.0, .52, 1.12, 2.36, 2.2], [-5.0, .30, 1.40, 2.30, 2]], m, { x: s * 1.52 }); hoop(k, e, 1.49, LIP, .05, .015, s * 1.52); body(k, [[1.53, .39, 1.18, 2.16, 2.2], [1.52, .39, 1.18, 2.16, 2.2]], PIT, { x: s * 1.52, step: 9 }); k.cyl(.30, .02, .95, s * 1.36, 1.72, 1.85, 'z', IRON, 14); // the spike in its mouth
    const w = foil(k, [s * 2.05, 2.66, .55, -2.65, .30], [s * 7.70, 2.62, -3.95, -5.25, .12], [[0, m], [.79, T], [.94, m]]); w.line(.06, .14, .78, .16); w.line(.10, .72, .78, .72); w.line(.42, .72, .42, .99); badges(k, badge, w, .50, .46, .72);
    const t = foil(k, [s * 1.35, 2.16, -6.3, -10.5, .22], [s * 4.55, 2.10, -9.75, -11.15, .08], [[0, m], [.55, T], [.92, m]]); t.line(.05, .30, .5, .30); nozzle(k, s * .72, 2.10, -8.75, .62, 1.6); foil(k, [s * 1.15, 1.50, -6.0, -8.8, .08], [s * 1.35, .95, -6.9, -8.7, .05], [[0, m]], 1);
    for (const x of [3.5, 4.95]) { const z = -1.2 - (x - 2) * .82; pylon(k, s * x, 2.12, 2.6, z, 1.8, m); for (const [a, b] of [[0, -.36], [-.30, -.06], [.30, -.06]]) for (const q of [-1.15, 1.15]) bomb(k, s * x + a, 2.05 + b, z + q, 2.1, .15); }
  });
  const fin = foil(k, [0, 2.92, -4.6, -10.1, .24], [0, 5.40, -8.45, -10.55, .10], [[0, m], [.87, T]], 1); fin.line(.05, .76, .84, .76); body(k, [[-8.4, .34, 1.7, 2.6], [-10.6, .10, 2.0, 2.3]], m);
  for (const z of [4.4, 2.0, -1.0, -3.4, -6.0]) hoop(k, at, z, SEAM, .06);
}, .84);
const fencer = scaled((k, badge) => {
  const { d, l, n } = FENCER, at = body(k, [[10.6, .03, 1.94, 2.0], [10.2, .18, 1.80, 2.12], [9.3, .46, 1.58, 2.38], [8.2, .72, 1.42, 2.62], [6.9, .88, 1.36, 2.80], [5.2, .98, 1.34, 2.94, 2.5], [2.5, 1.04, 1.34, 3.02, 3], [-1.5, 1.12, 1.36, 3.0, 3.2], [-5.4, 1.14, 1.44, 2.90, 3], [-8.2, 1.04, 1.56, 2.66, 2.7]], d);
  k.cyl(.04, .015, 1.4, 0, 1.97, 11.1, 'z', M.steel, 6); body(k, [10.6, 10.2, 9.3, 8.5].map((z) => at(z)).map(([z, w, a, b, e]) => [z + .01, w + .014, a - .014, b + .014, e]), n); // white radome
  body(k, [[4.75, .68, 2.7, 3.26], [2.6, .62, 2.7, 3.24], [-1.0, .52, 2.7, 3.20], [-4.6, .38, 2.7, 3.08], [-7.4, .22, 2.5, 2.88]], d); glass(k, [[7.45, .22, 2.55, 2.74], [6.9, .56, 2.50, 3.02], [6.1, .74, 2.50, 3.28], [5.3, .76, 2.50, 3.34], [4.75, .68, 2.5, 3.27], [4.6, .64, 2.5, 3.22]], [6.75, 4.95], d); k.at(0, 3.26, 6.0, 0, () => k.box(.11, .06, 1.9, 0, 0, 0, d, { b: 0 }), .16);
  both((s) => {
    const e = body(k, [[4.1, .36, 1.44, 2.66, 7], [3.0, .46, 1.34, 2.76, 6], [0, .58, 1.34, 2.82, 5], [-3.6, .56, 1.42, 2.76, 4], [-7.2, .34, 1.62, 2.50, 3]], d, { x: s * 1.42 }); body(k, [[4.12, .28, 1.54, 2.56, 7], [4.11, .28, 1.54, 2.56, 7]], PIT, { x: s * 1.42, step: 9 }); k.box(.05, 1.25, .8, s * 1.02, 1.42, 4.35, l, { b: 0 }); for (const z of [2.2, -.4, -2.8, -5.0]) hoop(k, e, z, SEAM, .06, .014, s * 1.42); // flat box-shaped intakes with a plate before them
    foil(k, [s * 1.20, 2.76, 2.6, -3.6, .44], [s * 2.95, 2.74, -.35, -3.3, .34], [[0, d]]);
    const w = foil(k, [s * 2.50, 2.78, .05, -2.95, .30], [s * 7.45, 2.60, -4.05, -5.35, .12], [[0, d], [.77, T], [.93, d]]); w.line(.10, .14, .76, .16); w.line(.10, .72, .76, .72); w.line(.45, .72, .45, .99); badges(k, badge, w, .46, .46, .72);
    const t = foil(k, [s * 1.10, 2.26, -6.0, -9.7, .22], [s * 4.30, 2.10, -9.35, -10.65, .08], [[0, d], [.55, T], [.92, d]]); t.line(.05, .30, .5, .30); nozzle(k, s * .62, 2.10, -8.1, .56, 1.5); foil(k, [s * 1.10, 1.50, -5.4, -8.2, .08], [s * 1.35, .92, -6.4, -8.1, .05], [[0, l]], 1);
    pylon(k, s * 2.70, 2.16, 2.66, -1.4, 2.6, d); tank(k, s * 2.70, 1.84, -1.1, 6.4, .36, l); pylon(k, s * 4.6, 2.24, 2.66, -2.9, 1.6, d); bomb(k, s * 4.6, 2.06, -2.7, 2.8, .20);
  });
  const fin = foil(k, [0, 2.94, -4.4, -9.1, .24], [0, 5.90, -7.95, -9.75, .10], [[0, l], [.87, T]], 1); fin.line(.05, .74, .84, .74);
  for (const z of [8.0, 4.4, 1.4, -1.6, -4.4]) hoop(k, at, z, SEAM, .06);
}, .86);
// The Harrier: a jump jet is all intakes. Two half-round mouths as big as its cockpit, four nozzles in its flanks that turn to the ground, wings that hang, and a thin leg under each wing tip
const GREEN = tone(.066, .086, .050), SLATE = tone(.118, .124, .130);
function harrier(k, badge) {
  const m = GREEN, at = body(k, [[7.05, .11, 1.62, 1.84], [6.75, .18, 1.54, 1.92], [6.1, .27, 1.44, 2.04], [5.2, .44, 1.26, 2.30], [4.2, .60, 1.10, 2.52], [2.9, .72, 1.02, 2.66, 2.3], [1.0, .82, 1.0, 2.74, 2.6], [-1.0, .78, 1.02, 2.72, 2.6], [-2.6, .58, 1.22, 2.58, 2.4], [-4.2, .38, 1.52, 2.42, 2.2], [-5.9, .22, 1.76, 2.24], [-7.2, .09, 1.90, 2.08]], m);
  k.cyl(.10, .115, .06, 0, 1.73, 7.06, 'z', M.glass, 10); hoop(k, at, 6.72, SEAM, .06, .016); for (const [a, b] of [[6.0, 4.9], [2.2, .4], [-2.5, -4.1]]) { const c = (a + b) / 2; body(k, [a, c, b].map((z) => at(z)).map(([z, w, lo, hi, e]) => [z, w + .010, lo - .010, hi + .010, e]), SLATE, { open: 1 }); } // grey over green in broad bands
  body(k, [[2.75, .37, 2.5, 3.04], [1.2, .34, 2.5, 2.98], [-1.2, .24, 2.5, 2.84], [-3.2, .14, 2.4, 2.62]], m); glass(k, [[5.15, .08, 2.26, 2.40], [4.7, .34, 2.24, 2.80], [4.0, .43, 2.24, 3.08], [3.3, .44, 2.24, 3.14], [2.75, .38, 2.24, 3.05]], [4.55, 2.86], m);
  const fin = foil(k, [0, 2.30, -3.9, -6.35, .16], [0, 4.05, -5.85, -6.75, .07], [[0, m], [.38, SLATE], [.80, T]], 1); fin.line(.05, .72, .78, .72); k.box(.06, .42, 1.3, 0, 1.24, -4.9, m, { b: 0, t: [1, .7] });
  both((s) => {
    const e = body(k, [[3.10, .55, 1.04, 2.34], [2.5, .62, .98, 2.42], [1.2, .56, 1.0, 2.44], [-.6, .34, 1.14, 2.30]], m, { x: s * .74 }); hoop(k, e, 3.09, LIP, .09, .02, s * .74); body(k, [[3.13, .47, 1.12, 2.26], [3.12, .47, 1.12, 2.26]], PIT, { x: s * .74, step: 9 });
    for (let i = 0; i < 6; i++) { const a = -.5 + i * .42, c = e(2.72); k.at(s * (.74 + Math.cos(a) * (c[1] + .012)), (c[2] + c[3]) / 2 + Math.sin(a) * ((c[3] - c[2]) / 2 + .012), 2.70, 0, () => k.box(.03, .20, .26, 0, -.10, 0, PIT, { b: 0 }), 0, s * a); } // small doors around the mouth, which open when it hovers
    for (const [z, hot] of [[.95, 0], [-1.05, 1]]) { k.cyl(.30, .30, .26, s * 1.20, 1.62, z + .16, 'x', hot ? HOT : m, 14); k.at(s * 1.36, 1.60, z, 0, () => { k.cyl(.27, .30, .50, 0, 0, -.20, 'z', hot ? SOOT : HOT, 14); k.cyl(.23, .23, .02, 0, 0, -.46, 'z', PIT, 12); for (const q of [-.10, .10]) k.box(.44, .03, .04, 0, q, -.475, IRON, { b: 0 }); }, .22); } k.box(.03, .80, 1.7, s * .80, 1.22, -2.05, SOOT, { b: 0 }); // what the hot pair has burnt black
    const w = foil(k, [s * .52, 2.74, 1.45, -2.15, .32], [s * 3.90, 2.08, -1.42, -2.42, .10], [[0, m], [.36, SLATE], [.60, m], [.82, T], [.95, SLATE]]); w.line(.06, .14, .80, .16); w.line(.06, .74, .80, .74); w.line(.55, .74, .55, .99); w.line(.34, .18, .34, .72); badges(k, badge, w, .58, .46, .46);
    k.cyl(.13, .13, 1.0, s * 3.52, 2.06, -1.95, 'z', SLATE, 9); k.cyl(.13, .03, .35, s * 3.52, 2.06, -1.28, 'z', SLATE, 9); // the leg folds back into this pod
    const t = foil(k, [s * .22, 2.02, -4.55, -6.35, .13], [s * 2.15, 1.52, -6.0, -6.85, .05], [[0, m], [.55, T], [.90, m]]); t.line(.06, .60, .5, .60);
    pylon(k, s * 1.75, 2.02, 2.46, -.35, 1.5, m); tank(k, s * 1.75, 1.72, -.15, 3.7, .27, m); pylon(k, s * 2.75, 1.86, 2.28, -.95, 1.2, m); rockets(k, s * 2.75, 1.64, -.80, 1.7, .22);
    k.cyl(.15, .15, 2.4, s * .34, .92, -.3, 'z', m, 8); k.cyl(.15, .06, .5, s * .34, .92, 1.14, 'z', m, 8); k.cyl(.035, .035, .5, s * .34, .92, 1.6, 'z', GUN_M, 6); // two cannons under the belly
  });
  for (const z of [5.6, 3.2, -1.6, -3.4, -5.0]) hoop(k, at, z);
}
// it stands on wheels one behind the other, like a bicycle, and on two thin legs
const legs = (k) => { k.cyl(.27, .27, .18, 0, .27, 3.3, 'x', RUBBER, 14); k.box(.10, .95, .10, 0, .30, 3.3, M.steel, { b: 0 }); both((s) => { k.cyl(.32, .32, .17, s * .16, .32, -1.35, 'x', RUBBER, 14); k.cyl(.14, .14, .20, s * 3.52, .14, -1.75, 'x', RUBBER, 10); k.cyl(.045, .045, 1.75, s * 3.52, 1.10, -1.72, 'y', M.steel, 7); }); k.box(.14, .90, .14, 0, .30, -1.35, M.steel, { b: 0 }); };
export const JUMP = { kit: (k, b) => k.at(0, 0, 0, 0, () => harrier(k, b), 0, 0, .90), legs: (k) => k.at(0, 0, 0, 0, () => legs(k), 0, 0, .90), muzzle: [0, .85, 1.75], jets: [[1.24, 1.40, -.95], [-1.24, 1.40, -.95]] };
export const PLANES = {
  fighter: [{ kit: falcon, gear: [[0, 1.0, 2.7, .24], [1.15, 1.3, -1.3, .34]], h: 5, muzzle: [0, 1.6, 4], jets: [[0, 1.93, -6.8]] }, { kit: fulcrum, gear: [[0, 1.6, 4.4, .28], [1.5, 1.5, -1.6, .40]], h: 5, muzzle: [0, 1.6, 4], jets: [[1.02, 1.81, -6.8], [-1.02, 1.81, -6.8]] }],
  cas: [null, { kit: frogfoot, gear: [[0, 1.5, 4.7, .33], [1.25, 1.5, -.9, .42]], h: 5, muzzle: [0, 1.5, 7.6], jets: [[1.0, 1.95, -5.0], [-1.0, 1.95, -5.0]] }],
  bomber: [{ kit: aardvark, gear: [[0, 1.2, 6.85, .34], [1.35, 1.4, -.25, .50]], h: 5.4, muzzle: [0, 1.0, 0], jets: [[.60, 1.77, -8.15], [-.60, 1.77, -8.15]] }, { kit: fencer, gear: [[0, 1.2, 6.25, .32], [1.35, 1.4, -.35, .46]], h: 5.4, muzzle: [0, 1.0, 0], jets: [[.53, 1.81, -7.7], [-.53, 1.81, -7.7]] }],
};
export const wheels = (g) => (k) => { const [[, y, z, r], [x, h, q, R]] = g; for (const e of [-1, 1]) { k.cyl(r, r, .12, e * .09, r, z, 'x', RUBBER, 14); leg(k, e * x, h, q, R); } k.cyl(.05, .05, y - r, 0, (y + r) / 2, z, 'y', M.steel, 7); };
