// The Shilka: its turret is the scan of a real one, which nothing drawn by hand came near; the hull is built after photographs (tools/models/shilka.py), the one of the scan was bare.
// Two things on the turret were poor and are built here, and both move:
// the four guns, thin as wire in the scan, which rise to what flies, and the radar, a closed drum on two arms that looks around on its own.
// x to its left, y up, z forward, in metres.
import { Vector3 as V3 } from 'three';
import { lib } from './models.js'; import { both, GUN, JACKET, DISH, PIT, IRON } from './forge.js';
const { M } = lib;
export const TUR = [0, 1.57, -.20], LIFT = .16, GUNS = { y: .47, z: .95, reach: 2.80 }; // where the turret turns, how far the guns look up
export const MUZZLE = [0, TUR[1] + GUNS.y + Math.sin(LIFT) * GUNS.reach, TUR[2] + GUNS.z + Math.cos(LIFT) * GUNS.reach];
// the four guns, level, around the axis on which they rise: a long jacket for the cooling water, then the thin barrel and a flared mouth
function guns(k) {
  k.box(.50, .44, .46, 0, -.02, .05, M.dark, { b: .04 }); k.box(.54, .07, .09, 0, -.02, .32, IRON, { b: .02 });
  for (const x of [-.165, .165]) for (const q of [-.145, .145]) { k.cyl(.078, .070, 1.62, x, q, 1.02, 'z', JACKET, 10); k.cyl(.090, .090, .05, x, q, .86, 'z', PIT, 10); k.cyl(.088, .088, .06, x, q, 1.82, 'z', PIT, 10); k.cyl(.044, .040, .86, x, q, 2.24, 'z', GUN, 8); k.cyl(.044, .080, .20, x, q, GUNS.reach - .10, 'z', PIT, 10); }
  k.box(.44, .045, .06, 0, 0, 1.40, IRON, { b: 0 });
}
// the radar on its foot: it turns on its own
function radar(k) {
  k.cyl(.30, .27, .16, 0, -.18, .06, 'y', M.dark, 14);
  both((s) => k.at(s * .34, -.22, .10, 0, () => { k.box(.10, .78, .16, 0, 0, 0, M.camo, { b: .02 }); k.cyl(.15, .15, .14, s * .03, .74, 0, 'x', M.camo, 12); }, -.30));
  k.at(0, .52, -.04, 0, () => { k.cyl(.30, .26, .26, 0, 0, -.20, 'z', M.dark, 8); k.cyl(.46, .54, .20, 0, 0, .02, 'z', M.camo, 24); k.cyl(.54, .54, .16, 0, 0, .19, 'z', M.camo, 24); k.cyl(.55, .55, .03, 0, 0, .275, 'z', PIT, 24); k.cyl(.52, .34, .09, 0, 0, .33, 'z', DISH, 24); }, -.30);
}
export const MOVES = [{ spin: 'guns', pivot: [0, GUNS.y, GUNS.z], kit: guns, rest: LIFT, mouth: [0, 0, GUNS.reach] }, { spin: 'radar', pivot: [0, 1.12, -1.20], kit: radar }];
// What is left out of the scan, measured from the axis of the turret: the barrels with their mount, the lid over them (the real slot is open to the sky), and the old radar above its foot
const old = (x, y, z) => { y += TUR[1]; z += TUR[2]; return Math.abs(x) < .305 && y > 1.79 && z > (y > 2.36 ? .78 : .45) || Math.abs(x) < .68 && y > 2.60 && z < -1.10; };
// what is new on the turret, in its place on the vehicle
function dress(k) {
  k.box(.60, .54, .06, 0, 2.08, .47, PIT, { b: 0 }); k.box(.60, .05, 1.0, 0, 1.80, 1.0, PIT, { b: 0 }); both((s) => k.box(.02, .50, .98, s * .296, 2.08, .98, M.camo, { b: 0 })); // the slot: armour on both sides, dark at the bottom
  { const [a, b, c, d] = [[1.25, 2.40, 1.00], [.92, 2.38, 1.49], [.92, 2.11, 1.61], [1.66, 2.11, .72]].map(([x, y, z]) => new V3(x + .012, y + .010, z + .016)); k.quad(a, b, c, d, M.camo); } // the wall behind the left pod is black in the paint of the scan
}
export const scan = (part, K) => () => ({ parts: [part([{ n: 'spaab1' }], K((k) => k.cyl(1.30, 1.30, .07, 0, 1.60, TUR[2], 'y', PIT, 28))), part([{ n: 'spaa1', p: 'tur', cut: old }], K(dress), 'tur', TUR), ...MOVES.map(({ kit, ...o }) => ({ ...part([], K(kit)), ...o, on: 1 }))],
  muzzle: MUZZLE.map((v, i) => v - TUR[i]), mouth: MOVES[0].mouth, own: 1 /* nothing is tied to this turret: its shape is what one knows it by */, h: 3.4, wreck: 1, crest: ['hull', -.50, 2.34], keep: [[.60, 2.28, .9, .9], [0, -1.80, 2.4, .55]] /* the driver's lid, the louvres */ });
