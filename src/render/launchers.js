// The BM-21 rocket launcher: it stands on a scan of a real one; what was poor on that is built here after photographs.
// BM-21 Grad: forty separate tubes, ten across and four high, on a cradle that turns behind the cab. The scan had a closed box there.
// x to its left, y up, z forward, in metres.
import { Vector3 as V3 } from 'three'; import { lib } from './models.js'; import { both, IRON, PIT } from './forge.js'; import { spare } from './tyres.js';
const { M } = lib;
export const RING = [0, 0, -1.9], MOUTH = [0, 2.36, 1.72]; // where the Grad's launcher turns, and its middle tubes end
const ROWS = 4, COLS = 10, STEP = .186, R = .080, LOW = 2.06, BACK = -1.42, FRONT = 1.68;
// the end of a tube: its rim, and the dark inside it
const mouth = (k, x, y, z, s) => { for (const [r, m, d] of [[R, IRON, 0], [R * .78, PIT, .012]]) { const P = (i) => new V3(x + s * Math.cos(i * Math.PI / 3) * r, y + Math.sin(i * Math.PI / 3) * r, z + s * d); k.quad(P(0), P(1), P(2), P(3), m); k.quad(P(0), P(3), P(4), P(5), m); } };
export function grad(k) {
  const L = FRONT - BACK, mid = (FRONT + BACK) / 2, W = COLS * STEP + .06, H = ROWS * STEP;
  k.cyl(.78, .78, .16, 0, 1.32, 0, 'y', M.camo, 24); k.cyl(.84, .84, .04, 0, 1.25, 0, 'y', PIT, 24); k.box(1.18, .30, 1.35, 0, 1.40, .05, M.camo, { b: .04, t: [.86, .9] }); // ring and foot
  both((s) => { k.box(.12, .58, 1.5, s * .62, 1.46, .02, M.camo, { b: .03, t: [1, .62] }); k.at(s * .40, 1.66, .55, 0, () => k.cyl(.06, .06, 1.0, 0, 0, 0, 'z', M.steel, 8), -.34); k.box(.10, .12, L * .72, s * .62, 1.92, mid, M.camo, { b: .02 }); });
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
    const x = (i - (COLS - 1) / 2) * STEP, y = LOW + j * STEP + R, out = !i || i === COLS - 1 || !j || j === ROWS - 1, d = (i + j) % 3 * .012; // no two are cut to quite the same length
    if (out) k.cyl(R, R, L + d, x, y, mid + d / 2, 'z', M.camo, 7, 0); else for (const z of [FRONT - .15, BACK + .15]) k.cyl(R, R, .30, x, y, z, 'z', M.camo, 7, 0);
    mouth(k, x, y, FRONT + d + .004, 1); mouth(k, x, y, BACK - .004, -1);
  }
  k.box(W - .1, H - .1, .05, 0, LOW + .05, mid, PIT, { b: 0 }); // no daylight between the tubes
  for (const [z, w, m] of [[-1.12, .24, M.team], [-.20, .12, M.dark], [1.12, .12, M.dark]]) { /* two narrow frames hold the tubes, as on the real one, and the broad one at the breech wears the owner's colour */ k.box(W + .06, .035, w, 0, LOW + H + .005, z, m, { b: 0 }); k.box(W + .06, .05, w, 0, LOW - .055, z, m, { b: 0 }); both((s) => k.box(.045, H + .06, w, s * (W / 2 + .02), LOW - .03, z, m, { b: 0 })); }
  // the gunner works it from its left: hand wheels, sight and the box of the drive
  k.box(.26, .34, .46, .86, 1.48, .1, M.camo, { b: .03 }); k.cyl(.15, .15, .03, 1.02, 1.72, .12, 'x', IRON, 14); k.cyl(.12, .12, .03, 1.02, 1.55, -.22, 'x', IRON, 12); k.box(.10, .24, .12, 1.02, 1.92, .30, M.dark, { b: .02 }); k.box(.05, .06, .03, 1.02, 2.06, .37, M.glass, { b: 0 });
  k.box(.30, .22, .5, -.84, 1.46, -.1, M.camo, { b: .03 });
}
export function gradHull(k) { // the spare wheel stands upright behind the cab
  spare(k, 'mlrs1', .03, 1.32, .27);
  k.box(2.5, .08, .95, 0, 1.29, -.20, M.camo, { b: .02 });
}
