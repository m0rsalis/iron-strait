// The two howitzers on tracks. Hull and turret are the scans, with all their dents and worn edges; what the scans had wrong is taken off and built after photographs: the tracks and wheels, which were
// torn like paper, and the gun, which was a bare stick. The M109 has a barrel that reaches far past the bow, with a swelling that draws the smoke out and a big double brake at its mouth; the
// Gvozdika a shorter one of the same kind.
// x to its left, y up, z forward, in metres. What lies further forward than .37 of the way to the muzzle rises with the gun and slides back when it fires: see kit.js.
import { lib } from './models.js'; import { both, run, GUN, PIT } from './forge.js';
const { M } = lib;
const roller = (k, x, y, z0, z1, r0, r1, m, n = 14) => k.cyl(r0, r1, z1 - z0, x, y, (z0 + z1) / 2, 'z', m, n);
// a double brake at the mouth of a gun: two swellings with a dark window through each
const brake = (k, x, y, z, r, l) => { for (const q of [0, 1]) { const c = z - l * (.24 + q * .50); k.cyl(r * .92, r, l * .30, x, y, c, 'z', GUN, 14); k.box(r * 2.10, r * 1.05, l * .17, x, y - r * .52, c, PIT, { b: 0 }); } roller(k, x, y, z - l, z, r * .62, r * .62, GUN, 10); k.cyl(r * .50, r * .50, .02, x, y, z + .008, 'z', PIT, 10); };
// a barrel from the shield to its mouth: thick in its cradle, thinner outside, bore: the swelling (middle, half its length)
const gun = (k, { x, y, z0, step, bore: [zb, lb], z1, r, br }) => { roller(k, x, y, z0, step, r * 1.45, r * 1.32, M.camo, 16); k.cyl(r * 1.62, r * 1.62, .06, x, y, step, 'z', PIT, 14); roller(k, x, y, step, z1 - br[1], r, r * .86, M.camo, 14); k.cyl(r * 1.42, r * 1.42, lb * 2, x, y, zb, 'z', M.camo, 14); for (const s of [-1, 1]) k.cyl(r * 1.50, r * 1.50, .06, x, y, zb + s * lb, 'z', PIT, 14); brake(k, x, y, z1, ...br); };
// the scans without what hung in shreds between their wheels
const torn = (x0, y0) => (x, y) => y < y0 && Math.abs(x) > x0;

export const M109 = {
  scan: 'arty0', TUR: [0, 0, -.95], GUN: { x: -.27, y: 2.08, z0: .15, step: 1.95, bore: [4.05, .38], z1: 6.0, r: .118, br: [.205, .64] }, MUZZLE: [-.27, 2.08, 6.0], cut: torn(.98, 1.04), h: 3.3,
  hull(k) { run(k, 2.32, 5.95, 1.06, .42, 7, .305, 2.06, -2.36); k.box(2.2, .75, 4.4, 0, .5, -.1, M.camo, { b: .05 }); k.box(2.7, .12, 5.2, 0, 1.5, -.2, M.camo, { b: .04 }); both((s) => k.box(.06, .10, 5.4, s * 1.34, 1.08, -.1, PIT, { b: 0 })); }
};
export const GVOZDIKA = {
  scan: 'arty1', TUR: [0, 0, -1.25], GUN: { x: -.24, y: 2.0, z0: -.35, step: 1.25, bore: [3.05, .30], z1: 4.7, r: .100, br: [.170, .54] }, MUZZLE: [-.24, 2.0, 4.7], cut: torn(.90, 1.0), h: 3,
  hull(k) { run(k, 2.46, 6.75, 1.00, .40, 7, .335, 2.18, -2.52); }
};
export const howitzer = (veh, S) => veh(S.scan, S.TUR, S.MUZZLE, S.h, { piece: { cut: S.cut }, hull: S.hull, tur: (k) => gun(k, S.GUN) });
