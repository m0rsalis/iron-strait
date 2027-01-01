// The wheels of everything that drives on tyres. Those of the scans were eight- to twelve-sided and could not turn. Shapes after photographs of the real ones: open lugs over the
// shoulder, a smooth side, a dished rim with a ring of nuts, and the hub standing out of it.
//
// The shader (WHEEL_GL in kit.js) rolls them by the way the vehicle has come and turns the front ones into a bend. For that every corner of a wheel carries where its middle is.
import { Vector3 } from 'three'; import { lib } from './models.js'; import { tone } from './forge.js';
const { M } = lib, LUG = tone(.031, .029, .026, { r: 1 }), GAP = tone(.0105, .0095, .009, { r: 1 }), SIDE = tone(.0225, .0215, .020, { r: .95 }), WELL = tone(.017, .0165, .0145, { r: .9 }), NUT = tone(.20, .19, .17, { r: .6 });

// By model, in metres after the scan has been set straight. r: radius, w: width of a tyre, x: its middle to the left and to the right, front: axles that steer, back: those that do not (z).
// dual: two tyres side by side on the axles behind. rim: how far in its disc lies, as a share of the width: + inside, - standing out. n: lugs, nuts: how many
export const WHEELS = {
  jeep0: { r: .47, w: .32, x: [-.96, .95], front: [1.925], back: [-1.64], rim: .10, n: 22, nuts: 8, flange: .64 },
  jeep1: { r: .59, w: .34, x: [-1.17, 1.17], front: [2.075, .63], back: [-1.145, -2.47], rim: .42, n: 18, nuts: 6, flange: .56 },
  truck0: { r: .555, w: .28, x: [-1.18, 1.16], front: [2.645], back: [-1.22, -2.59], dual: .30, xf: [-1.03, 1.04], rim: .55, rimf: -.12, n: 24, nuts: 10, flange: .56 },
  mcv0: { r: .555, w: .28, x: [-1.18, 1.16], front: [3.065], back: [-1.71, -3.08], dual: .30, xf: [-1.03, 1.04], rim: .55, rimf: -.12, n: 24, nuts: 10, flange: .56 },
  truck1: { r: .56, w: .36, x: [-1.12, 1.12], front: [2.35], back: [-1.135, -2.345], rim: .30, n: 20, nuts: 8, flange: .55 },
  mcv1: { r: .615, w: .40, x: [-1.05, 1.05], front: [2.75], back: [-.775, -2.175], rim: .32, n: 20, nuts: 10, flange: .54 },
  mlrs1: { spare: [.03, 1.95, .27], r: .63, w: .42, x: [-1.05, 1.05], front: [2.49], back: [-1.035, -2.435], rim: .32, n: 20, nuts: 10, flange: .54 },
  td1: { r: .535, w: .34, x: [-.85, .85], front: [1.37], back: [-1.565], rim: .36, n: 20, nuts: 6, flange: .57 },
  dana: { r: .64, w: .42, x: [-1.22, 1.22], front: [2.98, 1.36], back: [-1.66, -3.10], rim: .30, n: 20, nuts: 10, flange: .56 },
  scud1: { r: .71, w: .52, x: [-1.21, 1.21], front: [3.62, 1.52], back: [-1.86, -3.96], rim: .34, n: 18, nuts: 12, flange: .52 },
  ambu0: { r: .43, w: .28, x: [-.92, .92], front: [1.66], back: [-1.64], rim: .12, n: 22, nuts: 8, flange: .62 },
  ambu1: { r: .37, w: .22, x: [-.81, .81], front: [1.16], back: [-1.14], rim: .22, n: 22, nuts: 5, flange: .60 },
  fixer0: { r: .54, w: .35, x: [-1.02, 1.02], front: [2.62], back: [-1.24, -2.50], rim: .30, n: 22, nuts: 10, flange: .55 },
  fixer1: { r: .55, w: .34, x: [-1.0, 1.0], front: [2.42], back: [-.92, -2.16], rim: .32, n: 20, nuts: 8, flange: .55 },
  // the Nordic ones.
  sba111: { r: .60, w: .38, x: [-1.0, 1.0], front: [2.05], back: [-1.95], rim: .34, n: 22, nuts: 10, flange: .55 },
  sbaplough: { r: .60, w: .38, x: [-1.0, 1.0], front: [3.45], back: [-.55], rim: .34, n: 22, nuts: 10, flange: .55 },
  ffv: { r: .48, w: .26, x: [-.92, .92], front: [], back: [-3.9], rim: .30, n: 20, nuts: 6, flange: .56 },
  sbat: { r: .60, w: .40, x: [-1.0, 1.0], front: [2.15], back: [-1.35, -2.65], rim: .34, n: 20, nuts: 10, flange: .55 },
  rm70: { r: .655, w: .42, x: [-1.02, 1.02], front: [2.44, .79], back: [-1.41, -2.86], rim: .32, n: 20, nuts: 10, flange: .54 },
  tgb11: { r: .46, w: .29, x: [-.80, .80], front: [1.18], back: [-1.18], rim: .30, n: 20, nuts: 6, flange: .56 },
};
// [x, z, side, steers, wheel] of each
export const places = (n) => { const q = WHEELS[n], o = []; if (q) for (const s of [0, 1]) { for (const z of q.front) o.push([(q.xf || q.x)[s], z, s ? 1 : -1, 1, q]); for (const z of q.back) o.push([q.x[s], z, s ? 1 : -1, 0, q]); } return o; };
// is this triangle of the scan part of a wheel that gets replaced? kd 2: rubber (see kit.js)
export const worn = (n) => { const L = places(n), S = WHEELS[n]?.spare; return (x, y, z, a, b, c, kd) => S && Math.abs(z - S[2]) < .30 && y > 1.36 && Math.hypot(x - S[0], y - S[1]) < .80 /* half a wheel is left there */ || L.some(([X, Z, s, f, q]) => { const d = Math.hypot(y - q.r, z - Z), w = (q.w + (q.dual && !f ? q.dual * 2 : 0)) / 2 + .10; return kd === 2 ? d < q.r * 1.14 && x * s > .3 : d < q.r * .97 && Math.abs(x - X) < w || d < q.r * .7 && (x - X) * s > 0 && (x - X) * s < .5; }); };

const V = (x, y, z) => new Vector3(x, y, z), A = new Vector3(), B = new Vector3();
export function wheel(k, x, z, s, steers, q) {
  const { r, w, n, nuts, flange: F } = q, D = steers && q.rimf !== undefined ? q.rimf : q.rim, T = Math.PI * 2;
  // a: angle round the axle, u: metres out from the middle of the tyre, e: distance from the axle as a share of r
  const at = (a, u, e) => V(x + s * u, r + Math.cos(a) * e * r, z + Math.sin(a) * e * r), nn = (a, o, u) => V(s * u, Math.cos(a) * o, Math.sin(a) * o).normalize();
  const face = (p, m, ns) => { const o = ns.reduce((c, v) => c.add(v), V(0, 0, 0)), f = A.subVectors(p[1], p[0]).cross(B.subVectors(p[2], p[0])).dot(o) < 0, i = p.length < 4 ? (f ? [0, 2, 1] : [0, 1, 2]) : f ? [0, 3, 2, 1] : [0, 1, 2, 3]; k.tri(p[0], p[i[1]], p[i[2]], m, 0, ns[0], ns[i[1]], ns[i[2]]); if (p.length > 3) k.tri(p[0], p[i[2]], p[i[3]], m, 0, ns[0], ns[i[2]], ns[i[3]]); };
  // a ring between two edges [u, e, normal outwards from the axle, normal sideways], c pieces round
  const ring = (P, Q, m, c, a0 = 0) => { for (let i = 0; i < c; i++) { const a = a0 + i / c * T, b = a0 + (i + 1) / c * T; face([at(a, P[0], P[1]), at(b, P[0], P[1]), at(b, Q[0], Q[1]), at(a, Q[0], Q[1])], m, [nn(a, P[2], P[3]), nn(b, P[2], P[3]), nn(b, Q[2], Q[3]), nn(a, Q[2], Q[3])]); } };
  k.wheel = q.still ? [0, 0, -1.25] /* does not turn, but trim.js is to leave it alone as well */ : [x, z, -((steers ? 4 : 2) + r)]; const h = w / 2;
  k.show = 1; // for the eye
  // the lugs: every second piece of the tread stands proud, and between them it is open to the side
  const c = n * 2; for (let i = 0; i < c; i++) { const up = i % 2 === 0, a = (i + (up ? 0 : .12)) / c * T, b = (i + (up ? 1.12 : 1)) / c * T, t = up ? 1 : .945, m = up ? LUG : GAP, o = up ? .93 : .87, E = q.still ? [[-h * .94, o, .8, -.7], [-h * .56, t, 1, -.15], [h * .56, t, 1, .15], [h * .94, o, .8, .7]] : [[-h * .80, t, 1, -.25], [h * .56, t, 1, .15], [h * .94, o, .8, .7]]; // a spare one is seen from both sides
    for (let j = 0; j < E.length - 1; j++) { const P = E[j], Q = E[j + 1]; face([at(a, P[0], P[1]), at(b, P[0], P[1]), at(b, Q[0], Q[1]), at(a, Q[0], Q[1])], m, [nn(a, P[2], P[3]), nn(b, P[2], P[3]), nn(b, Q[2], Q[3]), nn(a, Q[2], Q[3])]); }
    if (up) for (const [g, d] of [[a, -1], [b, 1]]) { const o = V(0, -Math.sin(g) * d, Math.cos(g) * d); face([at(g, -h * (q.still ? .56 : .8), 1), at(g, h * .56, 1), at(g, h * .94, .93), at(g, h * .8, .86)], GAP, [o, o, o, o]); if (q.still) face([at(g, -h * .56, 1), at(g, h * .8, .86), at(g, -h * .8, .86), at(g, -h * .94, .93)], GAP, [o, o, o, o]); }
    if (up && !q.still) { const o = V(-s, 0, 0); face([at(a, -h * .8, 1), at(b, -h * .8, 1), at(b, -h * .8, .94), at(a, -h * .8, .94)], GAP, [o, o, o, o]); }
    face([at(a, h * .94, up ? .93 : .87), at(b, h * .94, up ? .93 : .87), at(b, h, .80), at(a, h, .80)], up ? LUG : SIDE, [nn(a, .6, .8), nn(b, .6, .8), nn(b, .25, 1), nn(a, .25, 1)]); }
  ring([h, .80, .25, 1], [h * .86, F, -.35, 1], SIDE, c); // the side, a little hollow towards the rim
  const g = Math.max(16, n), d = h * (1 - 2 * D), lip = h * .90; // d: where the disc of the rim lies
  ring([h * .84, F + .015, .3, 1], [lip, F - .015, .3, 1], M.camo, g); ring([lip, F - .015, -1, .2], [Math.min(lip, d), F - .05, -1, .2], D > 0 ? WELL : M.camo, g); // its edge, and the well behind it
  ring([Math.min(lip, d), F - .05, -.2, 1], [d, .30, -.2, 1], M.camo, g); ring([d, .30, .5, .8], [d + h * .16, .22, .5, .8], M.camo, 12);
  ring([d + h * .16, .22, 1, 0], [d + h * .5, .19, 1, .1], M.dark, 10); ring([d + h * .5, .19, .2, 1], [d + h * .56, 0, 0, 1], M.camo, 10); // the hub
  for (let i = 0; i < nuts; i++) { const a = (i + .5) / nuts * T, e = .385, l = .028 / r, o = d + .035, p = [at(a - l / e, d, e), at(a, d, e + l * 1.1), at(a + l / e, d, e), at(a, d, e - l * 1.1)], t = at(a, o, e), N = [nn(a, 0, 1), nn(a, .8, .6), nn(a, 0, 1), nn(a, -.8, .6)]; for (let j = 0; j < 4; j++) { const y = N[j], f = N[(j + 1) % 4]; face([p[j], p[(j + 1) % 4], t], NUT, [y, f, y]); } }
  if (q.still) { ring([-h * .94, .90, .1, -1], [-h, .80, .25, -1], SIDE, c); ring([-h, .80, .25, -1], [-h * .86, F, -.35, -1], SIDE, c); ring([-h * .86, F, 0, -1], [-h * .5, .2, 0, -1], M.camo, g); } else ring([-h * .8, .95, 0, -1], [-h * .8, .2, 0, -1], GAP, 20); // the far side: seen under the bed from across
  if (q.dual && !steers) { const o = -q.dual; ring([o - h * .8, .99, 1, -.3], [o + h * .8, .99, 1, .3], LUG, n); ring([o - h * .8, .99, 0, -1], [o - h * .8, .3, 0, -1], GAP, 14); ring([o + h * .8, .99, .2, 1], [o + h * .8, .7, .2, 1], GAP, 14); }
  k.show = 2; { const l = q.dual && !steers ? -q.dual - h * .85 : -h * .85; ring([l, 1, 1, 0], [h * .9, .97, 1, 0], LUG, 12); ring([h * .9, .97, 0, 1], [h * .9, .05, 0, 1], LUG, 12); ring([l, 1, 0, -1], [l, .05, 0, -1], LUG, 12); } // for the shadow
  k.show = 0; k.wheel = null;
}
// a spare one, standing on its tread at y and facing the back
export const spare = (k, n, x, y, z) => k.at(x, y, z, Math.PI / 2, () => wheel(k, 0, 0, 1, 0, { ...WHEELS[n], dual: 0, still: 1 }));
export const fit = (n, k) => { for (const [x, z, s, f, q] of places(n)) wheel(k, x, z, s, f, q); };
