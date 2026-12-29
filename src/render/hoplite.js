// The Mi-2, built by hand after photographs: a short tubby cabin with a deep chin, the two engines side by side in a hump on its roof with their round mouths over the windscreen, a thin boom that kinks
// up at its end, a tricycle of wheels on long legs. The armed one of the Poles carries a rocket pod on either side and a cannon low on the left.
// x to its left, y up, z forward, in metres.
import { Vector3 } from 'three'; import { lib } from './models.js'; import { both, loft, tone, GUN, PIT, IRON, RUBBER } from './forge.js'; import { cover } from './feel.js';
const { M } = lib;
const SEAM = tone(.030, .034, .024, { r: 1 }), SOOT = tone(.018, .017, .015, { r: 1 }), LIP = tone(.30, .29, .26, { r: .45 }), WALK = tone(.040, .044, .034, { r: 1 });
export const HUB = [0, 3.92, .90], TAIL = [.24, 3.22, -7.72], POD = [1.42, 1.02, 1.55];
export function body(k) {
  loft(k, [[3.40, .10, 1.06, 1.24, 2], [3.34, .30, .92, 1.38, 2.1], [3.14, .52, .76, 1.52, 2.3], [2.84, .68, .64, 1.68, 2.6], [2.50, .76, .58, 1.98, 2.9], [2.15, .80, .56, 2.22, 3.2], [1.70, .82, .56, 2.30, 3.4], [.3, .82, .56, 2.32, 3.4], [-.6, .81, .60, 2.32, 3.2], [-1.3, .73, .78, 2.34, 2.8], [-2.0, .54, 1.18, 2.36, 2.4], [-2.6, .37, 1.58, 2.36, 2.1], [-3.3, .28, 1.76, 2.32, 2], [-5.0, .21, 1.90, 2.28, 2], [-6.75, .15, 1.98, 2.26, 2]], M.camo);
  loft(k, [[2.24, .44, 2.12, 2.50, 2.4], [2.16, .56, 2.05, 2.68, 2.5], [1.92, .64, 2.0, 2.94, 2.5], [1.50, .67, 2.0, 3.22, 2.4], [.95, .65, 2.0, 3.42, 2.2], [.40, .61, 2.0, 3.40, 2.1], [-.40, .53, 2.0, 3.12, 2], [-1.30, .41, 2.0, 2.76, 2], [-2.20, .28, 2.0, 2.46, 2], [-2.7, .16, 2.0, 2.34, 2]], M.camo);
}
const pane = (C, v, c, w = .06, d = .03) => { C.sheet(v, c, M.glass, d, 7, 6); C.ring(v, c, M.camo, w, d + .02); }, box = (z0, y0, z1, y1) => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
const bar = (k, a, b, r, m) => { const A = new Vector3(...a), B = new Vector3(...b), d = B.clone().sub(A), L = d.length(); k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(d.x, d.z), () => k.cyl(r, r, L, 0, 0, 0, 'z', m, 7), -Math.asin(d.y / L)); };
export function hoplite(k, F) {
  const C = cover(k, F); body(k);
  // the boom kinks up into the arm of the tail rotor
  k.prism([[-6.45, 1.99], [-6.45, 2.27], [-7.55, 3.30], [-7.88, 3.30], [-7.86, 3.06], [-6.95, 2.02]], .20, 0, M.camo, { b: .05 }); k.box(2.0, .05, .40, 0, 2.10, -5.75, M.camo, { b: .02 }); bar(k, [0, 2.0, -6.5], [0, 1.25, -6.95], .03, M.dark);
  both((s) => {
    pane(C, 'top', [[s * .05, 3.00], [s * .60, 2.84], [s * .66, 2.34], [s * .05, 2.34]]); // the windscreen
    pane(C, s, [[2.62, 1.38], [1.62, 1.36], [1.62, 2.02], [2.24, 2.02]]); for (const z of [1.16, .40, -.36]) pane(C, s, box(z + .27, 1.42, z - .27, 1.98)); // pilot's door and three windows of the cabin
    pane(C, s, [[3.22, .98], [2.60, .70], [2.44, 1.18], [3.08, 1.36]]); // the big window in the chin
    C.ring(s, box(2.72 - .15, .74, 1.50, 2.10), SEAM, .035); C.line(s, [-.76, .9], [-.76, 2.2], SEAM, .04); C.line(s, [2.1, 2.27], [-1.6, 2.32], SEAM, .05, .02, 12);
    // engines: a round mouth over the windscreen, two black holes one above the other at the side with their soot
    k.cyl(.27, .25, .50, s * .33, 2.62, 2.26, 'z', M.camo, 18); k.cyl(.25, .25, .03, s * .33, 2.62, 2.52, 'z', LIP, 18); k.cyl(.19, .19, .03, s * .33, 2.62, 2.54, 'z', PIT, 18); k.cyl(.08, .02, .12, s * .33, 2.62, 2.59, 'z', IRON, 8);
    for (const [z, y] of [[.98, 2.94], [.80, 2.58]]) { const p = C.on(s, z, y); k.cyl(.17, .17, .16, p.x, y, z, 'x', M.dark, 14); k.cyl(.13, .13, .03, p.x + s * .085, y, z, 'x', SOOT, 14); } C.sheet(s, [[.66, 2.50], [-.10, 2.62], [-.10, 2.78], [.66, 2.84]], SOOT, .012, 6, 3);
    C.rect('top', s * .12, .2, s * .42, -.35, SEAM, .02, 3, 4); // louvres behind the mast
    // wheels on their long legs
    bar(k, [s * .62, .72, .10], [s * 1.46, .34, -.42], .045, M.dark); bar(k, [s * .62, .80, -.90], [s * 1.46, .34, -.42], .045, M.dark); bar(k, [s * .78, 1.42, -.50], [s * 1.40, .40, -.42], .055, M.steel); k.cyl(.31, .31, .16, s * 1.54, .31, -.42, 'x', RUBBER, 16); k.cyl(.17, .17, .18, s * 1.54, .31, -.42, 'x', M.camo, 12); k.cyl(.17, .17, .09, s * .13, .17, 2.55, 'x', RUBBER, 12);
    // the rack with its rocket pod
    bar(k, [s * .78, 1.20, .85], [s * POD[0], 1.26, .85], .05, M.dark); bar(k, [s * .78, 1.20, .15], [s * POD[0], 1.26, .15], .05, M.dark); bar(k, [s * .74, .78, .5], [s * POD[0], 1.24, .5], .04, M.dark); k.box(.12, .10, 1.2, s * POD[0], 1.20, .5, M.camo, { b: .02 });
    k.cyl(.21, .21, 1.35, s * POD[0], POD[1], .62, 'z', M.olive, 16); k.cyl(.21, .10, .28, s * POD[0], POD[1], -.19, 'z', M.olive, 16); k.cyl(.215, .215, .05, s * POD[0], POD[1], 1.0, 'z', PIT, 16); k.cyl(.215, .20, .10, s * POD[0], POD[1], 1.34, 'z', M.dark, 16); for (let i = 0; i < 8; i++) k.cyl(.038, .038, .03, s * POD[0] + Math.cos(i * .785) * .13, POD[1] + Math.sin(i * .785) * .13, 1.40, 'z', PIT, 7); for (let i = 0; i < 3; i++) k.cyl(.038, .038, .03, s * POD[0] + Math.cos(i * 2.09) * .05, POD[1] + Math.sin(i * 2.09) * .05, 1.40, 'z', PIT, 7);
    C.rect(s, -3.35, 1.80, -4.15, 2.26, M.team, .035, 6, 6);
  });
  bar(k, [0, .62, 2.5], [0, .18, 2.55], .05, M.dark); k.box(.24, .22, 1.3, .66, .52, 1.75, M.camo, { b: .05 }); k.cyl(.045, .036, 1.35, .70, .62, 2.95, 'z', GUN, 8); k.cyl(.06, .06, .14, .70, .62, 3.60, 'z', GUN, 8); // the 23 mm cannon
  k.cyl(.20, .20, .04, 0, 3.02, 1.86, 'z', PIT, 12); // air for the oil cooler, between the engines
  k.cyl(.24, .17, .34, HUB[0], 3.52, HUB[2], 'y', M.dark, 12);
  C.rect('top', -.34, -.60, .34, -1.40, M.team, .04, 10, 10); // the owner's colour
  for (const z of [-2.7, -4.6, -6.2]) { C.line('top', [-.14, z], [.14, z], SEAM, .04); both((s) => C.line(s, [z, 1.95], [z, 2.25], SEAM, .04)); }
  bar(k, [.20, 1.02, 3.3], [.20, 1.02, 3.95], .018, M.steel); k.cyl(.02, .012, .8, 0, 2.7, -2.75, 'y', M.dark, 5); k.cyl(.06, .06, .10, 0, 3.36, -7.72, 'y', M.red, 8);
}
