// The aeroplanes: models by people who know them (CREDITS.md), painted in the schemes of 1985 by tools/models/skin.mjs, which also writes down the wear and what takes the colour of the owner.
// n: the model. wing, fin: where the emblems lie: [out from the middle, or up for a fin, z, size]. gear: where the wheels stand if the model brings none: the nose, then the main pair, each [x, height of the leg, z, radius].
// x to its left, y up, z forward, in metres, standing at height 0. The wheels are a part of their own, which is folded away in flight.
import { lib } from './models.js'; import { loft, tone, PIT, RUBBER } from './forge.js';
const { M } = lib, FRAME = tone(.062, .058, .040, { r: .9 });
// more: what a model lacks. The hood of the Su-25 came without its outer glass, and through the intakes of the Harrier one looked at the ground: a dark duct stands in each
const hood = (k) => { const at = loft(k, [[5.35, .12, 2.10, 2.36], [5.1, .42, 2.0, 2.60], [4.7, .50, 2.0, 2.82], [4.3, .53, 2.0, 3.05], [3.9, .53, 2.0, 3.11], [3.7, .50, 2.0, 3.07]], M.glass); for (const z of [4.78, 3.76]) loft(k, [z + .045, z - .045].map((q) => { const [, w, lo, hi] = at(q); return [q, w + .015, lo - .015, hi + .015]; }), FRAME, { open: 1 }); loft(k, [[3.74, .47, 2.2, 3.04], [3.4, .46, 2.2, 3.05], [2.9, .44, 2.2, 3.03]], FRAME); };
const fan = (k) => { for (const x of [-.74, .74]) loft(k, [[3.36, .20, 1.19, 1.92, 3], [3.02, .25, 1.19, 2.20, 3], [1.8, .24, 1.24, 2.20, 3]], PIT, { x }); };
export const PLANES = {
  fighter: [{ n: 'f16', wing: [3.0, -1.15, .44], gear: [[0, 1.1, 3.4, .24], [1.05, 1.2, -1.0, .34]], h: 5, muzzle: [0, 1.6, 4], jets: [[0, 1.95, -6.1]] },
    { n: 'mig29', wing: [4.3, -2.35, .50], fin: [3.35, -5.85, .40], gear: [[0, 1.2, 4.6, .28], [1.5, 1.2, -1.4, .40]], h: 5, muzzle: [0, 1.6, 4], jets: [[.9, 1.45, -6.2], [-.9, 1.45, -6.2]] }],
  bomber: [{ n: 'f111', wing: [4.0, -2.0, .42], h: 5.4, muzzle: [0, 1.0, 0], jets: [[.68, 1.7, -8.0], [-.68, 1.7, -8.0]] },
    { n: 'su24', wing: [5.0, -1.82, .34], fin: [3.75, -6.35, .36], gear: [[0, 1.2, 6.0, .32], [1.3, 1.3, -.6, .46]], h: 5.4, muzzle: [0, 1.0, 0], jets: [[.55, 1.72, -7.4], [-.55, 1.72, -7.4]] }],
  cas: [null, { n: 'su25', wing: [5.4, -.55, .50], fin: [4.55, -5.0, .46], more: hood, h: 5, muzzle: [0, 1.5, 7.6], jets: [[.95, 1.95, -3.6], [-.95, 1.95, -3.6]] }],
  harrier: [{ n: 'gr3', wing: [2.2, -1.0, .36], more: fan, h: 4, muzzle: [0, .95, 1.75], jets: [[1.2, 1.35, -.95], [-1.2, 1.35, -.95]] }, null],
};
const leg = (k, x, y, z, r, w = .2) => { k.cyl(r, r, w, x, r, z, 'x', RUBBER, 14); k.cyl(r * .55, r * .55, w + .03, x, r, z, 'x', M.steel, 10); k.cyl(.06, .06, y - r, x * .92, (y + r) / 2, z, 'y', M.steel, 7); };
export const wheels = (g) => (k) => { const [[, y, z, r], [x, h, q, R]] = g; for (const e of [-1, 1]) { k.cyl(r, r, .12, e * .09, r, z, 'x', RUBBER, 14); leg(k, e * x, h, q, R); } k.cyl(.05, .05, y - r, 0, (y + r) / 2, z, 'y', M.steel, 7); };
