// The two howitzers on tracks. Hull and turret are the scans, with all their dents and worn edges; what the scans had wrong is taken off and built after photographs: the tracks and wheels, which were
// torn like paper, and the gun, which was a bare stick. The M109 has a barrel that reaches far past the bow, with a swelling that draws the smoke out and a big double brake at its mouth; the
// Gvozdika a shorter one of the same kind.
// x to its left, y up, z forward, in metres. The gun rises and slides back as one piece: see entities.js.
import { lib } from './models.js'; import { both, run, GUN, PIT } from './forge.js';
const { M } = lib;
const roller = (k, x, y, z0, z1, r0, r1, m, n = 14) => k.cyl(r0, r1, z1 - z0, x, y, (z0 + z1) / 2, 'z', m, n);
// a double brake at the mouth of a gun: two swellings with a dark window through each
const brake = (k, x, y, z, r, l) => { for (const q of [0, 1]) { const c = z - l * (.24 + q * .50); k.cyl(r * .92, r, l * .30, x, y, c, 'z', GUN, 14); k.box(r * 2.10, r * 1.05, l * .17, x, y - r * .52, c, PIT, { b: 0 }); } roller(k, x, y, z - l, z, r * .62, r * .62, GUN, 10); k.cyl(r * .50, r * .50, .02, x, y, z + .008, 'z', PIT, 10); };
// A barrel from the shield to its mouth, built around the axle it rises on (z = 0 there): a round mantlet that turns with it, thick in its cradle, thinner outside, bore: the swelling (middle, half its length)
const gun = ({ z: at, step, bore: [zb, lb], z1, r, br }) => (k) => { const q = (z) => z - at; k.cyl(r * 1.95, r * 1.95, r * 5.2, 0, 0, 0, 'x', M.camo, 18); roller(k, 0, 0, -.05, q(step), r * 1.45, r * 1.32, M.camo, 16); k.cyl(r * 1.62, r * 1.62, .06, 0, 0, q(step), 'z', PIT, 14); roller(k, 0, 0, q(step), q(z1) - br[1], r, r * .86, M.camo, 14); k.cyl(r * 1.42, r * 1.42, lb * 2, 0, 0, q(zb), 'z', M.camo, 14); for (const s of [-1, 1]) k.cyl(r * 1.50, r * 1.50, .06, 0, 0, q(zb) + s * lb, 'z', PIT, 14); brake(k, 0, 0, q(z1), ...br); };
// the scans without what hung in shreds between their wheels
const torn = (x0, y0) => (x, y) => y < y0 && Math.abs(x) > x0;

export const M109 = {
  scan: 'arty0', TUR: [0, 0, -.95], OLD: .85, GUN: { x: -.27, y: 2.08, z: .42, step: 1.95, bore: [4.05, .38], z1: 6.0, r: .118, br: [.205, .64] }, MUZZLE: [-.27, 2.08, 6.0], cut: torn(.98, 1.04), h: 3.3,
  hull(k) { run(k, 2.32, 5.95, 1.06, .42, 7, .305, 2.06, -2.36); k.box(2.2, .75, 4.4, 0, .5, -.1, M.camo, { b: .05 }); k.box(2.7, .12, 5.2, 0, 1.5, -.2, M.camo, { b: .04 }); both((s) => k.box(.06, .10, 5.4, s * 1.34, 1.08, -.1, PIT, { b: 0 }));
    // the walls over the tracks, the stern with its door, and the deck left of the gun: the scan has holes there, and one looked through them to the ground
    both((s) => k.box(.42, .56, 4.55, s * 1.17, 1.10, -.50, M.camo, { b: .03 })); k.box(2.62, .92, .10, 0, .74, -2.76, M.camo, { b: .03 }); k.box(.72, .74, .05, 0, .84, -2.82, PIT, { b: 0 }); k.box(.68, .70, .06, 0, .86, -2.83, M.camo, { b: .02 }); k.box(1.24, .16, 1.60, -.72, 1.50, 1.42, M.camo, { b: .03 }); }
};
export const GVOZDIKA = {
  scan: 'arty1', TUR: [0, 0, -1.10], GUN: { x: 0, y: 1.90, z: -.46, step: .46, bore: [1.66, .38], z1: 3.02, r: .096, br: [.140, .60] }, MUZZLE: [0, 1.90, 3.02], h: 2.8, crest: ['hull', -.34, 2.74] /* the large cover on the nose */
};
// OLD: from there on the scan's own thin barrel is left out. The gun is a piece of its own, so it stays straight when it rises
export const howitzer = (part, K, { scan: n, TUR, GUN, MUZZLE, OLD, cut, hull, h, crest }) => () => ({ ...(crest && { crest }), parts: [part([{ n, cut }], hull ? K(hull) : null), part([{ n, p: 'tur', cut: OLD && ((x, y, z) => z + TUR[2] > OLD && Math.hypot(x + TUR[0] - GUN.x, y + TUR[1] - GUN.y) < .34) }], null, 'tur', TUR),
  { ...part([], K(gun(GUN))), spin: 'guns', pivot: [GUN.x - TUR[0], GUN.y - TUR[1], GUN.z - TUR[2]], rest: 0, high: 1, on: 1 }], muzzle: MUZZLE.map((v, i) => v - TUR[i]), h, wreck: 1 });
