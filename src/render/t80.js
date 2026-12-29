// The T-80U, built by hand after photographs: a low turret whose armour flares out like an umbrella until it stands almost over the skirts, smoke launchers upright on it, the big round night
// sight on the right of the gun, the thick tube for wading across the back; a rubber apron under the bow, one wide grille in the stern.
// x to its left, y up, z forward, in metres. Soldiers ride on it: the surfaces under them are where SEATS in seats.js says.
import { lib } from './models.js'; import { run, block, roof, both, tile, louvres, cupola, GUN, DISH, PIT, IRON, RUBBER } from './forge.js';
const { M } = lib;
export const TUR = [0, 1.50, -.20], MUZZLE = [0, 1.86, 5.95];
export function hull(k) {
  run(k, 2.78, 6.9, 1.02, .50, 6, .34, 2.22, -2.20);
  k.prism([[3.35, .98], [2.95, .48], [-3.05, .48], [-3.35, .85], [-3.35, 1.25], [3.0, 1.25]], 2.3, 0, M.camo, { b: .05 });
  k.prism([[3.52, 1.00], [1.95, 1.43], [-1.45, 1.44], [-1.55, 1.49], [-3.20, 1.46], [-3.42, 1.05]], 2.34, 0, M.camo, { b: .06 });
  both((s) => {
    k.box(.56, .08, 6.7, s * 1.42, 1.12, -.05, M.camo, { b: .02 }); k.at(s * 1.42, 1.12, 3.25, 0, () => k.box(.56, .07, .55, 0, -.04, .22, M.camo, { b: .02 }), .5); // mudguard
    for (const [z, l] of [[1.95, 1.05], [.80, 1.05], [-.35, 1.05], [-1.50, 1.05], [-2.55, .85]]) tile(k, .46, .24, l, s * 1.42, 1.20, z); // flat tanks and lockers on the track guards
    for (let i = 0; i < 6; i++) { const z = 2.65 - i * 1.06, front = i < 3; k.box(front ? .13 : .06, front ? .52 : .46, 1.0, s * (front ? 1.75 : 1.72), front ? .70 : .74, z, M.camo, { b: 0 }); k.box(.05, .26, 1.0, s * 1.71, .48, z, RUBBER, { b: 0 }); } // skirts: armour in front, sheet behind, rubber below
    k.box(.24, .18, .14, s * 1.00, 1.18, 3.02, M.dark, { b: .02 }); k.box(.15, .13, .05, s * 1.00, 1.20, 3.11, M.lamp, { b: .01 }); k.box(.16, .10, .05, s * 1.35, 1.14, -3.42, M.red, { b: .01 });
k.box(.40, .16, .60, s * 1.05, 1.44, -2.90, M.camo, { b: .03 });
  });
  // tiles on the bow, two rows with a gap in the middle for the driver
  const inc = Math.atan2(.43, 1.57); k.at(0, 1.215, 2.735, 0, () => { for (const [z, h] of [[.36, .09], [-.20, .09]]) for (const x of [-.86, -.43, 0, .43, .86]) if (z > 0 || x) tile(k, .38, h, .48, x, .02, z); }, inc);
  k.box(.62, .07, .46, 0, 1.42, 1.72, M.camo, { b: .03 }); k.box(.44, .10, .09, 0, 1.42, 2.00, M.glass, { b: .02 }); // the driver
  louvres(k, 1.7, .95, 0, 1.485, -2.25, 5); k.box(1.30, .30, .10, 0, 1.08, -3.42, PIT, { b: 0 }); for (let i = 0; i < 4; i++) k.box(1.26, .04, .12, 0, 1.12 + i * .07, -3.43, IRON, { b: 0 }); // turbine: air from above, out at the stern
  k.cyl(1.34, 1.34, .08, 0, 1.47, TUR[2], 'y', PIT, 28); k.cyl(.12, .12, 2.9, 0, .80, -3.46, 'x', M.camo, 10); for (const x of [-1.0, 0, 1.0]) k.cyl(.13, .13, .06, x, .80, -3.46, 'x', PIT, 10); // the long tube low on the stern
  k.box(2.10, .46, .04, 0, .36, 3.24, RUBBER, { b: 0 }); k.box(2.14, .05, .06, 0, .80, 3.27, M.dark, { b: 0 }); // the apron
}
export function turret(k) {
  const lo = [[.50, 1.42], [1.12, 1.02], [1.42, .30], [1.40, -.70], [.95, -1.45]], mid = [[.52, 1.36], [1.10, .96], [1.38, .28], [1.36, -.70], [.92, -1.42]], hi = [[.40, .98], [.84, .70], [1.04, .16], [1.02, -.66], [.70, -1.16]], top = [[.34, .84], [.72, .58], [.92, .12], [.90, -.60], [.62, -1.04]];
  block(k, lo, mid, .02, .26, M.camo); block(k, mid, hi, .26, .60, M.camo); block(k, hi, top, .60, .68, M.camo, .7); roof(k, top, .68, M.camo);
  // the umbrella: broad plates that slope down and out, a dark gap under and between them
  both((s) => { for (const [a, R, w] of [[.52, 1.42, .60], [.96, 1.46, .62], [1.38, 1.42, .58]]) k.at(Math.sin(a) * R * s, .36, Math.cos(a) * R, a * s, () => { k.box(w + .05, .04, .80, 0, -.05, -.04, PIT, { b: 0 }); k.box(w, .10, .84, 0, 0, 0, M.camo, { b: .025 }); k.box(w - .1, .02, .05, 0, .09, -.12, PIT, { b: 0 }); }, .48);
    k.box(.30, .30, .10, s * .42, .16, 1.40, M.camo, { b: .02 });
    for (const [x, z] of [[.42, .52], [.78, .02]]) tile(k, .30, .06, .40, s * x, .69, z); // flat ones on the roof
for (let i = 0; i < 4; i++) k.at(s * (1.05 + i * .13), .48 - i * .03, .52 - i * .13, s * .6, () => { k.cyl(.068, .062, .30, 0, 0, 0, 'y', GUN, 8); k.cyl(.072, .072, .03, 0, .15, 0, 'y', PIT, 8); }, .35); // smoke launchers, upright
    k.box(.46, .54, 1.30, s * 1.26, .08, -.78, M.camo, { b: .04 }); for (const z of [-.40, -1.10]) k.box(.48, .56, .05, s * 1.26, .08, z, M.dark, { b: 0 }); }); // lockers on both sides
  k.box(1.75, .60, .58, 0, .10, -1.62, M.camo, { b: .05 }); for (const x of [-.55, 0, .55]) k.box(.05, .62, .60, x, .10, -1.62, M.dark, { b: 0 }); // the bin at the back
  k.cyl(.20, .20, 2.1, -.12, .56, -2.10, 'x', M.camo, 14); for (const x of [-.85, -.12, .60]) k.cyl(.21, .21, .06, x, .56, -2.10, 'x', PIT, 14); both((s) => k.cyl(.17, .17, .03, -.12 + s * 1.05, .56, -2.10, 'x', PIT, 14)); // the tube for wading
  cupola(k, -.45, .66, .10, .36); k.at(.45, .67, -.10, 0, () => { k.cyl(.37, .37, .03, 0, .015, 0, 'y', PIT, 18); k.cyl(.32, .30, .10, 0, .05, 0, 'y', M.camo, 18); k.box(.16, .05, .06, 0, .10, .14, M.dark, { b: 0 }); });
  k.box(.36, .22, .40, .48, .62, .62, M.dark, { b: .03 }); k.box(.24, .14, .04, .48, .66, .83, M.glass, { b: .01 }); k.box(.34, .22, .22, -.48, .80, .52, M.dark, { b: .03 }); k.box(.20, .13, .04, -.48, .84, .64, M.glass, { b: .01 }); // sights: gunner on the left, commander on the right
  k.cyl(.20, .20, .36, -.50, .44, 1.28, 'z', M.dark, 16); k.cyl(.21, .21, .04, -.50, .44, 1.46, 'z', PIT, 16); k.cyl(.17, .15, .04, -.50, .44, 1.49, 'z', DISH, 16); // night sight beside the gun
  const y = MUZZLE[1] - TUR[1], z1 = MUZZLE[2] - TUR[2]; k.box(.62, .42, .50, 0, y - .22, 1.36, M.camo, { b: .06 }); k.cyl(.20, .16, .50, 0, y, 1.80, 'z', M.canvas, 12);
  k.cyl(.092, .078, z1 - 1.7, 0, y, (z1 + 1.7) / 2, 'z', M.camo, 12); k.cyl(.130, .130, .62, 0, y, 3.95, 'z', M.camo, 14); for (const z of [3.62, 4.28]) k.cyl(.137, .137, .05, 0, y, z, 'z', PIT, 14); // the swelling that keeps smoke out of the turret
}
