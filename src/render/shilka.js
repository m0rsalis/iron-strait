// The Shilka, built by hand. The scanned model of it is as smooth as a bar of soap, and from up here a vehicle is read by its flat plates and what stands on
// them: the wide low turret with its bevelled roof, four barrels in a block, the radar dish on its fork behind, the raised deck with the driver in front.
// x to its left, y up, z forward, in metres. Thin things are drawn about a third thicker than they are, or they would be lost between two pixels.
import { Vector3 as V3 } from 'three';
import { lib } from './models.js';
const { M, rgb, tracks, wheel } = lib, tone = (r, g, b, o = {}) => ({ ...M.white, c: rgb(r, g, b), r: .8, ...o });
const GUN = tone(.022, .022, .022, { r: .7 }), JACKET = tone(.040, .046, .032), DISH = tone(.098, .108, .078), PIT = tone(.010, .010, .010), IRON = tone(.115, .105, .095, { r: .6 });
// a block with a floor plan of its own: half of the plan, from front to back, once below and once on top
function block(k, lo, hi, y0, y1, m, e = 0) {
  const ring = (h, y) => [...h.map(([x, z]) => new V3(x, y, z)), ...[...h].reverse().map(([x, z]) => new V3(-x, y, z))], a = ring(lo, y0), b = ring(hi, y1), n = a.length;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.quad(a[i], a[j], b[j], b[i], m, e); }
}
const roof = (k, h, y, m) => { for (let i = 0; i + 1 < h.length; i++) { const [a, b] = [h[i], h[i + 1]]; k.quad(new V3(a[0], y, a[1]), new V3(b[0], y, b[1]), new V3(-b[0], y, b[1]), new V3(-a[0], y, a[1]), m); } };
export const TUR = [0, 1.56, -.35], LIFT = .16, GUNS = { y: .40, z: 1.30, reach: 2.35 }; // where the turret turns, how far the guns look up
export const MUZZLE = [0, TUR[1] + GUNS.y + Math.sin(LIFT) * GUNS.reach, TUR[2] + GUNS.z + Math.cos(LIFT) * GUNS.reach];
export function hull(k) {
  tracks(k, 2.62, 6.1, .98, .42, 6, .35);
  k.prism([[3.10, .92], [2.70, .45], [-2.85, .45], [-3.10, .80], [-3.10, 1.10], [3.10, 1.10]], 2.2, 0, M.camo, { b: .05 });
  // the deck: a long glacis, then the step up to the ring of the turret, then the engine lower down
  k.prism([[3.22, 1.04], [1.62, 1.40], [1.42, 1.54], [-1.72, 1.54], [-1.86, 1.40], [-3.02, 1.36], [-3.18, 1.04]], 2.62, 0, M.camo, { b: .07 });
  for (const s of [-1, 1]) {
    k.box(.50, .07, 6.05, s * 1.36, 1.00, -.05, M.camo, { b: .02 }); k.at(s * 1.36, 1.0, 2.96, 0, () => k.box(.50, .06, .46, 0, -.03, .20, M.camo, { b: .02 }), .45); // mudguards
    k.box(.30, .26, 1.15, s * 1.46, 1.07, .95, M.camo, { b: .03 }); k.box(.30, .22, .80, s * 1.46, 1.07, -.95, M.camo, { b: .03 }); for (const z of [.55, 1.32, -.68, -1.22]) k.box(.32, .28, .05, s * 1.46, 1.06, z, M.dark, { b: 0 }); // lockers with their straps
    k.box(.20, .20, .16, s * 1.02, 1.12, 2.92, M.dark, { b: .03 }); k.box(.14, .14, .06, s * 1.02, 1.15, 3.01, M.lamp, { b: .01 }); // head lamps
    k.box(.16, .10, .05, s * 1.16, 1.12, -3.18, M.red, { b: .01 });
  }
  k.at(.62, 1.375, 1.98, 0, () => { k.box(.78, .035, .66, 0, -.02, 0, PIT, { b: 0 }); k.box(.68, .10, .56, 0, 0, 0, M.camo, { b: .03 }); k.box(.44, .10, .10, 0, .05, .26, M.glass, { b: .02 }); }, .22); // the driver: lid and window
  k.cyl(1.42, 1.42, .10, 0, 1.55, TUR[2], 'y', PIT, 28);
  k.box(.30, .20, .70, -1.18, 1.36, -2.45, IRON, { b: .04 }); k.box(.20, .12, .05, -1.18, 1.40, -2.82, PIT, { b: 0 }); // exhaust
}
export function turret(k) { // around its own axis
  const lo = [[.86, 1.50], [1.50, .72], [1.56, -.95], [1.12, -1.72]], hi = [[.80, 1.22], [1.34, .56], [1.38, -.86], [.98, -1.52]], top = [[.72, 1.08], [1.22, .46], [1.26, -.78], [.90, -1.40]];
  k.at(0, .04, 0, 0, () => { block(k, lo, hi, 0, .62, M.camo); block(k, hi, top, .62, .74, M.camo, .8); roof(k, top, .74, M.camo); });
  const y = .78;
  // the block of guns in its opening
  k.box(1.10, .60, .50, 0, .10, 1.12, PIT, { b: .02 });
  k.at(0, GUNS.y, GUNS.z, 0, () => { k.box(.92, .54, .62, 0, -.27, -.02, M.camo, { b: .06 }); k.box(.98, .10, .10, 0, -.05, .30, M.dark, { b: .02 });
    for (const x of [-.25, .25]) for (const q of [-.15, .17]) { k.cyl(.095, .090, 1.05, x, q, .78, 'z', JACKET, 10); k.cyl(.100, .100, .06, x, q, 1.28, 'z', PIT, 10); k.cyl(.052, .046, .90, x, q, 1.70, 'z', GUN, 8); k.cyl(.058, .092, .22, x, q, GUNS.reach - .12, 'z', PIT, 10); } }, -LIFT);
  // two lids over the guns, their joints dark
  for (const s of [-1, 1]) { k.box(.60, .03, .66, s * .34, y - .01, .66, PIT, { b: 0 }); k.box(.53, .05, .59, s * .34, y - .005, .66, M.camo, { b: .015 }); k.box(.16, .04, .05, s * .34, y + .045, .86, M.dark, { b: 0 }); }
  // the commander's cupola with its ring of windows
  k.at(.72, y, -.22, 0, () => { k.cyl(.43, .43, .04, 0, .02, 0, 'y', PIT, 18); k.cyl(.38, .35, .20, 0, .12, 0, 'y', M.camo, 18); for (let i = 0; i < 7; i++) { const a = i * .5 - 1.5; k.at(Math.sin(a) * .36, .09, Math.cos(a) * .36, a, () => k.box(.13, .10, .06, 0, 0, 0, M.glass, { b: .01 })); } });
  // air for the electronics: a flat box on the other side, bars across
  k.at(-.76, y, -.45, 0, () => { k.box(.60, .16, .78, 0, 0, 0, M.camo, { b: .04 }); for (let i = 0; i < 4; i++) k.box(.44, .02, .08, 0, .155, -.24 + i * .16, PIT, { b: 0 }); });
  for (const s of [-1, 1]) { k.at(s * 1.46, .16, -.10, 0, () => { k.box(.14, .34, .95, 0, 0, 0, M.camo, { b: .03 }); for (const z of [-.25, .05, .35]) k.box(.16, .24, .06, 0, .05, z - .05, PIT, { b: 0 }); }, 0, s * .22); } // vents on the flanks
  // the radar: foot, fork, dish, its feed in front
  k.at(0, y, -1.18, 0, () => { k.cyl(.34, .30, .18, 0, .09, 0, 'y', M.dark, 14); k.box(.94, .12, .24, 0, .16, 0, M.camo, { b: .03 }); for (const s of [-1, 1]) k.box(.11, .56, .22, s * .44, .20, 0, M.camo, { b: .03 });
    k.at(0, .74, .04, 0, () => { k.cyl(.24, .30, .26, 0, 0, -.20, 'z', M.dark, 12); k.cyl(.10, .62, .20, 0, 0, -.06, 'z', JACKET, 22, 0); k.cyl(.645, .645, .07, 0, 0, .06, 'z', JACKET, 22); k.cyl(.58, .58, .02, 0, 0, .10, 'z', DISH, 22); k.cyl(.40, .40, .02, 0, 0, .105, 'z', tone(.060, .068, .050), 22); k.cyl(.035, .035, .34, 0, 0, .26, 'z', M.dark, 6); k.cyl(.10, .10, .06, 0, 0, .44, 'z', PIT, 10); }, -.52); });
}
