// The Shilka, built by hand after photographs. What one knows it by: a flat turret as wide as the hull, with an ammunition pod bulging out on each side and between them a deep slot in which
// the four guns lie; a flat back; the radar, a closed drum on two arms, high above it. The hull is a plain box with upright sides above bare wheels, without boxes on the track guards.
// x to its left, y up, z forward, in metres.
import { lib } from './models.js'; import { run, block, roof, both, tile, louvres, cupola, tone, GUN, JACKET, DISH, PIT, IRON, RUBBER } from './forge.js';
const { M } = lib;
export const TUR = [0, 1.57, -.20], LIFT = .16, GUNS = { y: .47, z: .95, reach: 2.55 }; // where the turret turns, how far the guns look up
export const MUZZLE = [0, TUR[1] + GUNS.y + Math.sin(LIFT) * GUNS.reach, TUR[2] + GUNS.z + Math.cos(LIFT) * GUNS.reach];
export function hull(k) {
  run(k, 2.60, 6.1, .96, .40, 6, .37, 1.98, -1.98);
  k.prism([[3.05, .92], [2.70, .45], [-2.85, .45], [-3.05, .80], [-3.05, 1.05], [3.05, 1.05]], 2.1, 0, M.camo, { b: .05 });
  const lo = [[1.47, 2.28], [1.47, -2.98]], hi = [[1.36, 1.98], [1.36, -2.62]]; block(k, lo, hi, .98, 1.55, M.camo); roof(k, hi, 1.55, M.camo);
  k.prism([[3.20, .90], [3.12, 1.03], [1.92, 1.55], [1.80, .90]], 1.72, 0, M.camo, { b: .04 }); // the bow slopes up between the two shoulders of the hull
  both((s) => {
    k.box(.60, .06, .52, s * 1.13, 1.50, 2.12, M.camo, { b: .015 }); k.box(.50, .32, .05, s * 1.14, 1.12, 2.16, PIT, { b: 0 }); k.cyl(.10, .10, .10, s * 1.12, 1.26, 2.24, 'z', M.lamp, 10); // the shoulder, its lamp in the shade below
    k.box(.56, .06, .95, s * 1.18, .98, 2.68, M.camo, { b: .015 }); k.at(s * 1.18, .98, 3.12, 0, () => k.box(.56, .05, .36, 0, -.03, .15, RUBBER, { b: 0 }), .7); // track guard, flap
    for (const [z, w, h] of [[.62, .44, .32], [-.20, .44, .32]]) k.at(s * 1.445, 1.12, z, 0, () => { k.box(.035, h + .06, w + .06, 0, -.03, 0, PIT, { b: 0 }); k.box(.075, h, w, 0, 0, 0, M.camo, { b: .02 }); }, 0, s * .19); // hatches in the side
    k.box(.05, .05, 1.0, s * 1.44, 1.40, -1.10, IRON, { b: .01 }); k.box(.60, .30, .05, s * 1.14, .74, -3.03, RUBBER, { b: 0 }); k.box(.15, .10, .05, s * 1.30, 1.10, -2.99, M.red, { b: .01 });
  });
  k.at(.42, 1.29, 2.52, 0, () => { k.box(.80, .03, .74, 0, .015, 0, PIT, { b: 0 }); k.box(.70, .08, .64, 0, .02, 0, M.camo, { b: .03 }); k.box(.40, .08, .08, 0, .06, .27, M.glass, { b: .02 }); }, .41); // the driver sits on the left
  k.at(-.46, 1.28, 2.55, 0, () => tile(k, .46, .07, .40, 0, .02, 0), .41);
  // behind the turret: covers over the engine, a sloping back with two lids, the bent plate that turns the exhaust away
  tile(k, 1.20, .05, .62, .10, 1.56, -2.26); louvres(k, 1.0, .46, .10, 1.62, -2.26, 4); tile(k, .52, .04, .52, -.98, 1.56, -2.24); tile(k, .40, .04, .52, 1.02, 1.56, -2.24);
  for (const [x, w] of [[.90, .62], [-.25, 1.25]]) k.at(x, 1.28, -2.83, 0, () => { k.box(w + .06, .36, .03, 0, -.18, .01, PIT, { b: 0 }); k.box(w, .30, .06, 0, -.15, 0, M.camo, { b: .02 }); }, .56);
  k.at(0, 1.05, -3.06, 0, () => { k.box(2.5, .30, .05, 0, -.10, 0, M.camo, { b: .015 }); k.box(2.5, .05, .20, 0, .16, -.09, M.camo, { b: .015 }); });
  k.cyl(1.30, 1.30, .07, 0, 1.56, TUR[2], 'y', PIT, 28);
}
export function turret(k) { // around its own axis
  const y = .74, lo = [[1.20, .86], [1.24, -1.72]], hi = [[1.14, .74], [1.16, -1.66]];
  block(k, lo, hi, .03, y, M.camo); roof(k, hi, y, M.camo);
  both((s) => { // the pods
    k.at(s * 1.00, 0, 0, 0, () => {
      const a = [[.22, 1.50], [.34, 1.20], [.36, -.30], [.20, -.75]], b = [[.24, 1.72], [.50, 1.28], [.52, -.35], [.24, -.95]], c = [[.22, 1.62], [.46, 1.20], [.48, -.32], [.22, -.90]], d = [[.12, 1.22], [.28, .94], [.30, -.30], [.16, -.80]];
      block(k, a, b, .04, .24, M.camo); block(k, b, c, .24, .46, M.camo); block(k, c, d, .46, y + .015, M.camo); roof(k, d, y + .015, M.camo);
    });
    for (const q of [.27, .35, .43]) for (const [z, l] of [[.72, .80], [-.52, .30]]) k.box(.03, .028, l, s * (1.525 - (q - .24) * .18), q, z, PIT, { b: 0 }); // pressed grooves
    k.at(s * 1.50, .23, .02, 0, () => { k.box(.05, .25, .42, 0, -.01, 0, PIT, { b: 0 }); k.box(.075, .20, .36, 0, .01, 0, M.camo, { b: .015 }); }, 0, s * .18); // the lid with the cross
    k.box(.04, .34, .50, s * 1.225, .20, -1.32, PIT, { b: 0 }); k.box(.07, .28, .44, s * 1.225, .23, -1.32, M.camo, { b: .02 }); // doors in the flank
    k.box(.60, .42, .03, s * .62, .18, -1.71, PIT, { b: 0 }); k.box(.54, .36, .06, s * .62, .21, -1.71, M.camo, { b: .03 }); // and in the back
    k.box(.44, .15, .56, s * .84, y, -1.32, M.camo, { b: .03 }); k.box(.46, .16, .04, s * .84, y, -1.32, PIT, { b: 0 }); // boxes on the corners behind
  });
  // the slot with the guns
  k.box(.94, .60, .16, 0, .06, .88, PIT, { b: 0 }); k.box(.94, .05, .85, 0, .02, 1.05, PIT, { b: 0 });
  k.at(0, y - .01, .58, 0, () => { k.box(.96, .03, .60, 0, 0, 0, PIT, { b: 0 }); both((s) => k.box(.43, .06, .52, s * .235, 0, 0, M.camo, { b: .02 })); }, -.06); // the lids over the breeches
  cupola(k, .60, y - .01, .02, .37); k.box(.20, .12, .16, .60, y, .50, M.dark, { b: .02 }); // the commander, left in front
  tile(k, .50, .05, .50, -.60, y, -.02); k.box(.14, .05, .05, -.60, y + .05, .12, M.dark, { b: 0 }); tile(k, .50, .10, .44, -.58, y, -.66); louvres(k, .40, .34, -.58, y + .105, -.66, 3);
  // what the radar stands on
  k.box(1.02, .13, .86, 0, y, -1.18, M.camo, { b: .03 });
}
// the four guns, level, around the axis on which they rise
function guns(k) {
   k.box(.78, .46, .42, 0, -.25, .02, M.dark, { b: .04 }); k.box(.84, .08, .10, 0, -.03, .24, IRON, { b: .02 });
    for (const x of [-.21, .21]) for (const q of [-.15, .15]) { k.cyl(.088, .080, 1.10, x, q, .72, 'z', JACKET, 10); k.cyl(.094, .094, .06, x, q, 1.26, 'z', PIT, 10); k.cyl(.052, .046, 1.10, x, q, 1.80, 'z', GUN, 8); k.cyl(.056, .090, .22, x, q, GUNS.reach - .12, 'z', PIT, 10); } k.box(.60, .05, .06, 0, -.02, 1.24, IRON, { b: 0 });
}
// the radar on its foot: it turns on its own
function radar(k) {
  k.cyl(.30, .27, .16, 0, -.18, .06, 'y', M.dark, 14);
  both((s) => k.at(s * .34, -.22, .10, 0, () => { k.box(.10, .78, .16, 0, 0, 0, M.camo, { b: .02 }); k.cyl(.15, .15, .14, s * .03, .74, 0, 'x', M.camo, 12); }, -.30));
  k.at(0, .52, -.04, 0, () => { k.cyl(.30, .26, .26, 0, 0, -.20, 'z', M.dark, 8); k.cyl(.46, .54, .20, 0, 0, .02, 'z', M.camo, 24); k.cyl(.54, .54, .16, 0, 0, .19, 'z', M.camo, 24); k.cyl(.55, .55, .03, 0, 0, .275, 'z', PIT, 24); k.cyl(.52, .34, .09, 0, 0, .33, 'z', DISH, 24); }, -.30);
}
export const MOVES = [{ spin: 'guns', pivot: [0, GUNS.y, GUNS.z], kit: guns, rest: LIFT, mouth: [0, 0, GUNS.reach] }, { spin: 'radar', pivot: [0, 1.12, -1.20], kit: radar }];
// the plates that wear the owner's colour lie flat on the leaning side
export const wear = (k, T) => { both((s) => { for (const [z, w] of [[1.42, .66], [-2.02, .80]]) k.at(s * 1.435, 1.09, z, 0, () => { k.box(.035, .42, w + .06, 0, -.03, 0, PIT, { b: 0 }); k.box(.08, .36, w, 0, 0, 0, T, { b: 0 }); for (const e of [-.34, .34]) k.box(.10, .06, .06, 0, .24, e * w, M.dark, { b: 0 }); }, 0, s * .19); }); return 4; };
