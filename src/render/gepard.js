// The Gepard: hull and house of the turret are the scan of a real one. What was poor on it, and is what one knows a Gepard by, is built here after photographs: the big round head of the tracking
// radar in front, the two guns in their armoured pods, one outside on each flank, which rise to what flies, and the curved plate of the search radar behind, which turns on its own.
// x to its left, y up, z forward, in metres.
import { Vector3 as V3 } from 'three';
import { lib } from './models.js'; import { both, tone, GUN, JACKET, PIT, IRON } from './forge.js';
const { M } = lib;
export const TUR = [0, 0, 0], LIFT = .10, GUNS = { x: 1.07, y: 2.46, z: -.34, reach: 4.72 }; // where the guns rise, how far they look up
export const MUZZLE = [0, GUNS.y + Math.sin(LIFT) * GUNS.reach, GUNS.z + Math.cos(LIFT) * GUNS.reach];
const PLATE = tone(.050, .056, .044, { r: .62 }), DOME = tone(.066, .074, .056, { r: .5 });
// a body from one outline to the next: rows = [z, outline], every outline a ring of [x, y] seen from the front, against the clock
function loft(k, rows, s, m) {
  const P = ([z, o], i) => new V3(s * o[i][0], o[i][1], z), n = rows[0][1].length, q = (a, b, c, d) => k.quad(...(s < 0 ? [d, c, b, a] : [a, b, c, d]), m);
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) q(P(rows[j], i), P(rows[j], (i + 1) % n), P(rows[j + 1], (i + 1) % n), P(rows[j + 1], i));
  for (const [r, f] of [[rows[0], 0], [rows.at(-1), 1]]) for (let i = 1; i + 2 < n; i += 2) { const a = [P(r, 0), P(r, i), P(r, i + 1), P(r, i + 2)]; q(...(f ? a : a.reverse())); }
}
// the guns, level, around the axis on which they rise. The pod is all slanted plates: a flat lid, two plates outside that meet in an edge, a long nose down to the barrel
function guns(k) {
  const ring = (t, b, w, e = .02) => [[-.29, b], [w * .45, b], [w, e - .05], [w, e + .05], [w * .55, t], [-.29, t]];
  both((s) => {
    k.at(s * GUNS.x, 0, 0, 0, () => {
      loft(k, [[-.92, ring(.17, -.17, .20)], [-.66, ring(.32, -.36, .35)], [.52, ring(.34, -.38, .37)], [.76, ring(.26, -.28, .27)], [1.34, ring(.13, -.14, .13)]], s, M.camo);
      for (const z of [-.62, -.04, .50]) k.box(.40, .035, .035, s * -.05, .31, z, PIT, { b: 0 }); // joints between its plates
      k.at(s * .36, -.06, -.34, 0, () => k.box(.03, .14, .10, 0, 0, 0, M.dark, { b: 0 })); k.at(s * .36, -.06, .24, 0, () => k.box(.03, .14, .10, 0, 0, 0, M.dark, { b: 0 })); // its handles
      k.box(.30, .05, .46, s * -.06, .335, .23, M.team, { b: .02 }); k.box(.30, .05, .46, s * -.06, .325, -.33, M.team, { b: .02 }); // its lid wears the colour of the owner and rises with the gun
      k.cyl(.105, .100, .30, 0, 0, 1.44, 'z', PIT, 12); k.cyl(.088, .078, 1.30, 0, 0, 2.16, 'z', JACKET, 10); for (const z of [1.92, 2.50]) k.cyl(.104, .104, .07, 0, 0, z, 'z', PIT, 10);
      k.cyl(.066, .060, 1.28, 0, 0, 3.40, 'z', GUN, 10);
      // the mouth: two rings one behind the other in a cage of four bars, which measure how fast the shell leaves
      for (const z of [GUNS.reach - .52, GUNS.reach - .07]) k.cyl(.110, .110, .14, 0, 0, z, 'z', IRON, 12); for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2 + .785) * .108, d = Math.sin(a * Math.PI / 2 + .785) * .108; k.box(.050, .050, .74, c, d - .025, GUNS.reach - .37, GUN, { b: 0 }); }
    });
    k.cyl(.40, .40, .26, s * .80, 0, 0, 'x', M.dark, 20); // the drum they turn on
  });
}
// the search radar around its own mast: a plate bent both ways, rounded at the corners, its horn on a curved arm in front of the hollow side
function radar(k) {
  k.cyl(.27, .24, .16, 0, .02, 0, 'y', M.dark, 16); k.cyl(.15, .13, .30, 0, .22, 0, 'y', M.dark, 12); both((s) => k.at(s * .16, .22, -.02, 0, () => k.box(.07, .42, .14, 0, 0, 0, M.dark, { b: 0 }), .2));
  const W = .84, H = .43, n = 14, m = 7, at = (i, j, d) => { const u = i / n * 2 - 1, v = j / m * 2 - 1; return new V3(W * u * (1 - .16 * v ** 4), .86 + H * v * (1 - .26 * u ** 4), .30 * u * u + .11 * v * v - .13 + v * .07 + d); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = (d) => [at(i, j, d), at(i + 1, j, d), at(i + 1, j + 1, d), at(i, j + 1, d)]; k.quad(...q(.03), PLATE); k.quad(...q(-.03).reverse(), PLATE); }
  const rim = []; for (let i = 0; i <= n; i++) rim.push([i, 0]); for (let j = 1; j <= m; j++) rim.push([n, j]); for (let i = n - 1; i >= 0; i--) rim.push([i, m]); for (let j = m - 1; j > 0; j--) rim.push([0, j]);
  rim.forEach(([i, j], e) => { const [a, b] = rim[(e + 1) % rim.length]; k.quad(at(i, j, -.03), at(a, b, -.03), at(a, b, .03), at(i, j, .03), IRON); });
  k.at(0, .30, .16, 0, () => k.cyl(.05, .05, .40, 0, 0, .10, 'z', M.dark, 8), .35); k.at(0, .50, .44, 0, () => k.cyl(.05, .05, .40, 0, 0, 0, 'y', M.dark, 8), .30); k.box(.30, .20, .16, 0, .68, .46, M.dark, { b: .02 }); k.cyl(.05, .05, .10, 0, 1.30, -.05, 'y', M.dark, 8);
}
export const MOVES = [{ spin: 'guns', pivot: [0, GUNS.y, GUNS.z], kit: guns, rest: LIFT, mouth: [GUNS.x, 0, GUNS.reach] }, { spin: 'radar', pivot: [0, 2.90, -1.52], kit: radar }];
// what is left out of the scan: guns and pods, the box in front that stood for the tracking radar, the old search radar above its foot
const old = (x, y, z) => Math.abs(x) > .76 && y > (z < -.5 ? 1.95 : 2.06) || z > 1.62 && y > 1.78 || y > 2.93 && z < -.9;
// the scan left the foot of the turret's basket on the hull: the turret turned through it
const tail = (x, y, z) => Math.abs(x) < .9 && y > 1.825 && z > -2.32 && z < -1.05;
// what is new on the turret itself
function dress(k) {
  // the tracking radar: a round chin, on it the head, a flat round lid on each side of it, the big dome in front
  k.cyl(.62, .56, .34, 0, 1.88, 1.66, 'y', M.camo, 24); k.cyl(.60, .60, .04, 0, 2.07, 1.66, 'y', PIT, 24);
  k.at(0, 2.42, 1.66, 0, () => { k.box(.78, .70, .56, 0, -.35, -.06, M.camo, { b: .06 }); k.box(.88, .74, .50, 0, -.37, -.40, M.camo, { b: .06 }); both((s) => { k.cyl(.35, .35, .12, s * .44, 0, .02, 'x', M.camo, 20); k.cyl(.355, .355, .03, s * .51, 0, .02, 'x', PIT, 20); k.cyl(.32, .26, .06, s * .55, 0, .02, 'x', PLATE, 20); });
    k.cyl(.47, .49, .20, 0, .02, .30, 'z', M.camo, 26); k.cyl(.50, .50, .035, 0, .02, .40, 'z', PIT, 26); let r0 = .475, z = .415; for (const [r, d] of [[.44, .06], [.36, .06], [.22, .045], [.02, .02]]) { k.cyl(r0, r, d, 0, .02, z + d / 2, 'z', DOME, 26); r0 = r; z += d; } }, -.16);
  both((s) => { k.box(.05, .10, .86, s * 1.10, 1.98, .86, M.dark, { b: 0 }); k.box(.30, .05, .86, s * .97, 2.00, .86, M.camo, { b: 0 }); // the shelf with four smoke launchers
    for (let i = 0; i < 4; i++) k.at(s * 1.02, 2.06, 1.16 - i * .20, s * .9, () => { k.cyl(.070, .070, .26, 0, 0, .06, 'z', GUN, 8); k.cyl(.080, .080, .05, 0, 0, .17, 'z', IRON, 8); }, -.75);
    k.cyl(.44, .44, .10, s * .72, GUNS.y - .02, GUNS.z, 'x', PIT, 22); });
}
export const scan = (part, K, hull) => () => ({ parts: [part([{ n: 'spaa0', cut: tail }], K(hull)), part([{ n: 'spaa0', p: 'tur', cut: old }], K(dress), 'tur', TUR), ...MOVES.map(({ kit, ...o }) => ({ ...part([], K(kit)), ...o, on: 1 }))],
  muzzle: MUZZLE, mouth: MOVES[0].mouth, twin: 1 /* the guns fire in turn */, bins: 2 /* the colour is on the pods, bins would stand in their way */, own: 1 /* nothing is tied to this turret: its shape is what one knows it by */, h: 3.2, wreck: 1 });
