// The two howitzers on tracks, built by hand after photographs: their scans had holes in the decks and wheels like torn paper. The M109 is a tall box on the back of a flat hull with a barrel that
// reaches three metres past the bow and rests there in a crutch. The Gvozdika is a long low boat with a flat round turret far behind and a short gun.
// x to its left, y up, z forward, in metres. What lies further forward than .37 of the way to the muzzle rises with the gun and slides back when it fires: see kit.js.
import { Vector3 as V3 } from 'three'; import { lib } from './models.js'; import { block, both, cupola, louvres, roof, run, tile, GUN, IRON, PIT } from './forge.js';
const { M } = lib;
// a plate that lies on the slope of the bow: fn draws it level around its own middle. a, b: the slope as [z, y] from its foot to its head
const lean = (k, x, z, [[za, ya], [zb, yb]], fn, up = 0) => k.at(x, yb + (ya - yb) * (z - zb) / (za - zb) + up, z, 0, fn, Math.atan2(yb - ya, za - zb));
const roller = (k, z0, z1, r0, r1, y, m, n = 14) => k.cyl(r0, r1, z1 - z0, 0, y, (z0 + z1) / 2, 'z', m, n);
// a double brake at the mouth of a gun: two swellings with a dark window through each
const brake = (k, z, y, r, l) => { for (const q of [0, 1]) { const c = z - l * (.24 + q * .50); k.cyl(r * .92, r, l * .30, 0, y, c, 'z', GUN, 14); k.box(r * 2.10, r * 1.05, l * .17, 0, y - r * .52, c, PIT, { b: 0 }); } roller(k, z - l, z, r * .62, r * .62, y, GUN, 10); k.cyl(r * .50, r * .50, .02, 0, y, z + .008, 'z', PIT, 10); };
const lamp = (k, x, y, z) => { k.box(.34, .20, .16, x, y - .10, z, M.dark, { b: .02 }); for (const e of [-.085, .085]) k.cyl(.065, .065, .04, x + e, y, z + .09, 'z', M.glass, 8); };

export const M109 = {
  TUR: [0, 0, -.95], MUZZLE: [0, 2.30, 5.75], MORE: { tubes: 1, bins: 2 /* its own lids and boxes wear the colour */, own: 0 /* the crew ties its things to it */, crest: ['tur', 0, -2.25] },
  hull(k) {
    const S = [[2.98, 1.30], [1.45, 1.78]];
    run(k, 2.70, 5.95, 1.06, .42, 7, .305, 2.06, -2.36);
    k.prism([[2.86, .98], [2.55, .50], [-2.80, .50], [-3.00, .74], [-3.00, 1.30], [2.80, 1.30]], 2.20, 0, M.camo, { b: .03 }); // between the tracks
    k.prism([[2.98, 1.30], [2.94, 1.10], [-3.02, 1.10], [-3.02, 1.80], [1.45, 1.80]], 3.14, 0, M.camo, { b: .03 }); // above them, out to their edge
    both((s) => { k.box(.04, .035, 5.9, s * 1.575, 1.26, -.05, PIT, { b: 0 }); k.box(.05, .10, 1.9, s * 1.575, 1.08, 1.9, M.dark, { b: 0 }); lamp(k, s * 1.22, 1.46, 2.78); k.box(.14, .10, .22, s * .72, .98, 2.90, IRON, { b: .02 }); });
    // the bow: over the engine, on the right, its grilles; the driver on the left behind three periscopes
    lean(k, -.62, 1.98, S, () => louvres(k, 1.30, .62, 0, .01, 0, 7)); lean(k, -.62, 2.62, S, () => tile(k, 1.34, .04, .46, 0, .02, 0)); lean(k, .78, 2.58, S, () => tile(k, .96, .04, .50, 0, .02, 0));
    k.at(.86, 1.70, 1.62, 0, () => { k.cyl(.36, .36, .05, 0, .04, 0, 'y', PIT, 18); k.cyl(.33, .30, .10, 0, .09, 0, 'y', M.camo, 18); for (const e of [-.22, 0, .22]) k.box(.15, .11, .07, e, .02, .42, M.glass, { b: .01 }); }, .10);
    // the crutch the barrel lies in on the road
    both((s) => k.at(s * .30, 1.36, 2.72, 0, () => k.box(.075, .82, .075, 0, 0, 0, M.camo, { b: 0 }), .05, s * .30)); k.box(.34, .12, .11, 0, 2.05, 2.75, M.dark, { b: .02 }); k.cyl(.05, .05, .75, 0, 1.40, 2.70, 'x', M.dark, 8);
    k.cyl(1.36, 1.36, .10, 0, 1.83, -.95, 'y', PIT, 32); // the ring under the turret
    k.box(1.20, 1.02, .05, 0, .72, -3.04, M.camo, { b: .02 }); k.box(1.26, .03, .06, 0, 1.74, -3.04, PIT, { b: 0 }); k.box(.03, 1.0, .06, 0, .73, -3.055, PIT, { b: 0 }); both((s) => { k.box(.50, .44, .16, s * 1.15, 1.22, -3.08, M.dark, { b: .02 }); });
  },
  turret(k) {
    const lo = [[.74, 1.98], [1.46, 1.12], [1.54, -.95], [1.30, -1.92]], hi = [[.60, 1.30], [1.18, .78], [1.26, -.98], [1.08, -1.84]], y0 = 1.88, y1 = 2.86; block(k, lo, hi, y0, y1, M.camo, .02); roof(k, hi, y1, M.camo);
    k.box(.05, .04, .1, 0, y1, 0, PIT, { b: 0 });
    // the mount: a round shield in the slanted front, then the cradle the barrel slides in
    k.box(.78, .72, .34, 0, 1.98, 1.62, M.camo, { b: .05 }); k.box(.84, .03, .05, 0, 2.70, 1.60, PIT, { b: 0 }); k.at(0, 0, 0, 0, () => { roller(k, 1.70, 2.46, .27, .235, 2.30, M.camo, 16); k.cyl(.285, .285, .05, 0, 2.30, 1.84, 'z', PIT, 16); });
    roller(k, 2.50, 3.55, .180, .165, 2.30, M.camo, 14); roller(k, 3.55, 6.20, .125, .108, 2.30, M.camo, 12); k.cyl(.20, .20, .05, 0, 2.30, 3.55, 'z', PIT, 14);
    k.cyl(.175, .175, .74, 0, 2.30, 4.72, 'z', M.camo, 14); for (const z of [4.36, 5.08]) k.cyl(.185, .185, .06, 0, 2.30, z, 'z', PIT, 14); // the swelling that draws the smoke out
    brake(k, 6.70, 2.30, .215, .66);
    // on the roof: the commander on the right with his machine gun, a lid on the left, the hood of the sight in front of it
    cupola(k, -.56, y1, -.10, .40); k.cyl(.33, .30, .07, -.56, y1 + .25, -.10, 'y', M.team, 14); k.box(.07, .10, .62, -.56, y1 + .36, .42, M.dark, { b: .01 }); k.cyl(.030, .024, .95, -.56, y1 + .42, 1.10, 'z', GUN, 7); k.box(.16, .16, .12, -.40, y1 + .32, .32, M.olive || M.dark, { b: .01 });
    tile(k, .80, .06, .66, .56, y1 + .01, -.30, M.team); for (const e of [-.26, .26]) k.box(.06, .05, .20, .56 + e, y1 + .06, -.56, M.dark, { b: 0 }); k.box(.36, .26, .42, .62, y1, .52, M.camo, { b: .03 }); k.box(.26, .14, .03, .62, y1 + .07, .74, M.glass, { b: 0 }); k.box(1.9, .03, .04, 0, y1 + .005, -.92, PIT, { b: 0 }); k.box(.04, .03, 1.6, 0, y1 + .005, -.10, PIT, { b: 0 });
    // doors and joints in the flanks, the racks and boxes behind
    both((s) => { k.at(s * 1.365, 2.37, -.10, 0, () => { k.box(.05, .60, .78, 0, -.30, 0, PIT, { b: 0 }); k.box(.07, .54, .72, s * .005, -.27, 0, M.camo, { b: .02 }); k.box(.05, .05, .16, s * .04, -.02, .22, IRON, { b: 0 }); }, 0, s * .285); k.box(.95, .56, .34, s * .58, 2.04, -2.06, M.camo, { b: .03 }); k.box(.98, .03, .37, s * .58, 2.42, -2.06, PIT, { b: 0 }); k.box(.86, .05, .30, s * .58, 2.60, -2.07, M.team, { b: .02 }); k.at(s * 1.40, 2.37, -.98, 0, () => { k.box(.12, .44, .72, 0, -.26, 0, M.team, { b: .02 }); for (const e of [-.20, .20]) k.box(.14, .46, .05, 0, -.27, e, PIT, { b: 0 }); }, 0, s * .285); });
  }
};
export const GVOZDIKA = {
  TUR: [0, 0, -1.25], MUZZLE: [0, 2.02, 3.95], MORE: { tubes: 1, bins: 2, own: 0, crest: ['hull', .72, 2.20] },
  hull(k) {
    const S = [[3.40, 1.12], [1.70, 1.62]];
    run(k, 2.46, 6.75, 1.00, .40, 7, .335, 2.18, -2.52);
    k.prism([[3.46, 1.02], [2.75, .46], [-3.30, .46], [-3.48, .70], [-3.48, 1.10], [3.30, 1.10]], 2.02, 0, M.camo, { b: .03 });
    k.prism([[3.46, 1.12], [3.30, 1.00], [-3.50, 1.00], [-3.50, 1.64], [1.70, 1.64]], 2.86, 0, M.camo, { b: .03 });
    both((s) => { k.box(.04, .035, 6.6, s * 1.435, 1.15, -.10, PIT, { b: 0 }); lamp(k, s * 1.10, 1.44, 2.86); k.box(.13, .10, .22, s * .70, .96, 3.34, IRON, { b: .02 }); k.box(.50, .30, .10, s * 1.02, 1.24, -3.53, M.dark, { b: .02 }); for (let i = 0; i < 4; i++) k.box(.44, .03, .05, s * 1.02, 1.27 + i * .07, -3.585, M.camo, { b: 0 }); /* air for the crew comes in through grids beside the door */ });
    lean(k, 0, 3.02, S, () => tile(k, 2.10, .05, .52, 0, .02, 0)); // the board that keeps the wave off the deck when it swims
    lean(k, .72, 2.20, S, () => { tile(k, .86, .05, .62, 0, .02, 0); for (const e of [-.24, .24]) k.box(.36, .10, .06, e, .04, .38, M.glass, { b: 0 }); }); lean(k, -.55, 2.20, S, () => louvres(k, 1.10, .56, 0, .01, 0, 6));
    k.at(.72, 1.64, 1.30, 0, () => { k.cyl(.34, .34, .05, 0, .02, 0, 'y', PIT, 18); k.cyl(.31, .28, .09, 0, .06, 0, 'y', M.camo, 18); }); louvres(k, 1.24, .70, -.55, 1.65, 1.10, 7); tile(k, .50, .05, .60, .10, 1.65, .72);
    k.cyl(1.22, 1.22, .08, 0, 1.66, -1.25, 'y', PIT, 32); k.box(1.02, .74, .05, 0, .82, -3.52, M.camo, { b: .02 }); k.box(1.08, .03, .06, 0, 1.56, -3.52, PIT, { b: 0 }); k.box(.03, .72, .06, 0, .83, -3.535, PIT, { b: 0 });
  },
  turret(k) {
    const lo = [[.46, 1.52], [.96, 1.22], [1.30, .62], [1.38, -.20], [1.30, -.98], [.98, -1.50]], hi = lo.map(([x, z]) => [x * .74, z * .74 - .10]), y0 = 1.70, y1 = 2.40; block(k, lo, hi, y0, y1, M.camo, .015); roof(k, hi, y1, M.camo);
    k.box(.62, .46, .30, 0, 1.79, 1.24, M.camo, { b: .06 }); roller(k, 1.30, 1.88, .22, .185, 2.02, M.camo, 16); k.cyl(.235, .235, .05, 0, 2.02, 1.42, 'z', PIT, 16);
    roller(k, 1.93, 2.60, .150, .135, 2.02, M.camo, 12); roller(k, 2.60, 4.74, .105, .092, 2.02, M.camo, 12); k.cyl(.165, .165, .05, 0, 2.02, 2.60, 'z', PIT, 12); k.cyl(.155, .155, .60, 0, 2.02, 3.62, 'z', M.camo, 14); for (const z of [3.33, 3.91]) k.cyl(.165, .165, .06, 0, 2.02, z, 'z', PIT, 14);
    brake(k, 5.20, 2.02, .180, .56);
    cupola(k, .46, y1 - .01, -.02, .36); k.cyl(.31, .28, .06, .46, y1 + .22, -.02, 'y', M.team, 14); k.cyl(.13, .13, .14, .46, y1 + .16, .44, 'z', M.dark, 12); k.cyl(.11, .11, .02, .46, y1 + .16, .52, 'z', M.glass, 12);
    k.cyl(.35, .35, .04, -.46, y1 + .01, .06, 'y', PIT, 16); k.cyl(.31, .29, .07, -.46, y1 + .05, .06, 'y', M.team, 16); k.box(.24, .20, .26, -.40, y1 - .02, .66, M.camo, { b: .03 }); k.box(.17, .11, .03, -.40, y1 + .05, .80, M.glass, { b: 0 });
    k.box(1.30, .03, .04, 0, y1 + .005, -.52, PIT, { b: 0 }); k.at(0, 2.02, -1.40, 0, () => { k.box(1.24, .42, .10, 0, -.21, 0, PIT, { b: 0 }); for (let i = 0; i < 9; i++) k.box(.07, .40, .06, -.56 + i * .14, -.20, -.06, M.camo, { b: 0 }); }, .42); // the ribs of the ventilation in its back
    both((s) => k.at(s * 1.20, 1.98, -.42, 0, () => { k.box(.16, .34, .92, 0, -.17, 0, M.team, { b: .02 }); for (const e of [-.26, .26]) k.box(.18, .36, .05, 0, -.18, e, PIT, { b: 0 }); }, 0, s * .42)); // long boxes in the flanks
  }
};
