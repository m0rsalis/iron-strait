// The two rocket launchers. Both stand on scans of real ones; what was poor on those is built here after photographs.
// BM-21 Grad: forty separate tubes, ten across and four high, on a cradle that turns behind the cab. The scan had a closed box there.
// M270: the scan has two open pits in its roof between cab and launcher, blank windscreens and bare flanks.
// x to its left, y up, z forward, in metres.
import { Vector3 as V3 } from 'three'; import { lib } from './models.js'; import { both, louvres, tone, IRON, PIT, RUBBER } from './forge.js'; import { cover } from './feel.js';
const { M } = lib;
const TUBE = tone(.052, .058, .042, { r: .55 }), HEAT = tone(.16, .072, .036, { r: .9 }), SEAM = tone(.030, .032, .028, { r: 1 });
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
  for (const [z, w, m] of [[-1.12, .34, M.camo], [-.42, .24, M.team], [.94, .24, M.team]]) { k.box(W + .06, .035, w, 0, LOW + H + .005, z, m, { b: 0 }); k.box(W + .06, .05, w, 0, LOW - .055, z, m, { b: 0 }); both((s) => k.box(.045, H + .06, w, s * (W / 2 + .02), LOW - .03, z, m, { b: 0 })); }
  // the gunner works it from its left: hand wheels, sight and the box of the drive
  k.box(.26, .34, .46, .86, 1.48, .1, M.camo, { b: .03 }); k.cyl(.15, .15, .03, 1.02, 1.72, .12, 'x', IRON, 14); k.cyl(.12, .12, .03, 1.02, 1.55, -.22, 'x', IRON, 12); k.box(.10, .24, .12, 1.02, 1.92, .30, M.dark, { b: .02 }); k.box(.05, .06, .03, 1.02, 2.06, .37, M.glass, { b: 0 });
  k.box(.30, .22, .5, -.84, 1.46, -.1, M.camo, { b: .03 });
}
export function gradHull(k) { // a locker on each side between cab and launcher, and the spare wheel upright behind the cab (half of the scanned one went with the scanned launcher)
  k.cyl(.69, .69, .40, .03, 1.97, .27, 'z', RUBBER, 22); k.cyl(.40, .40, .43, .03, 1.97, .27, 'z', M.camo, 14); k.cyl(.15, .15, .47, .03, 1.97, .27, 'z', IRON, 8);
  k.box(2.5, .08, .95, 0, 1.29, -.20, M.camo, { b: .02 }); both((s) => { k.box(.52, .34, .74, s * .95, 1.36, -.22, M.camo, { b: .03 }); k.box(.54, .03, .05, s * .95, 1.60, .10, SEAM, { b: 0 }); });
}
export const lockers = (k, T) => { both((s) => { k.box(.46, .035, .68, s * .95, 1.69, -.22, T, { b: .01 }); k.box(.05, .26, .62, s * 1.225, 1.40, -.22, T, { b: .01 }); }); return 4; }; // their lids and doors wear the owner's colour
export function m270(k, F) {
  const C = cover(k, F);
  const deep = (y) => Math.max(...[-1.1, -.8, -.5, 0, .5, .8, 1.1].map((x) => F.front(x, y) ?? -9)), lo = [2.60, deep(2.62) + .02], hi = [3.10, deep(3.08) + .02], at = (x, u, d) => new V3(x, lo[0] + (hi[0] - lo[0]) * u, lo[1] + (hi[1] - lo[1]) * u + d); // the plane of the slanted front
  for (const [a, b] of [[-1.22, -.44], [-.37, .37], [.44, 1.22]]) { const strip = (x0, x1, u0, u1, m, d) => k.quad(at(x0, u0, d), at(x1, u0, d), at(x1, u1, d), at(x0, u1, d), m); strip(a - .05, b + .05, -.08, 1.08, M.camo, .055); strip(a, b, 0, 1, M.glass, .075); } // three bullet-proof panes in one frame
  both((s) => { k.box(1.34, .06, 1.10, s * .77, 2.96, 1.19, M.camo, { b: .02 }); louvres(k, 1.08, .78, s * .77, 3.03, 1.22, 8); C.rect(s, 2.92, 2.44, 2.30, 2.98, M.glass, .03, 2, 2); }); // engine decks over the two pits, and the windows in the doors
}
export function pods(k) { // about its own ring
  both((s) => { k.at(0, 0, 0, 0, () => { k.box(.05, .56, .74, s * 1.72, 2.20, .20, HEAT, { b: 0 }); for (let i = 0; i < 6; i++) k.box(.08, .035, .70, s * 1.72, 2.25 + i * .085, .20, SEAM, { b: 0 }); }); // the scorched grille on its flanks
    k.box(.26, .13, 3.50, s * 1.30, 3.33, .15, M.camo, { b: .03 }); k.box(.30, .05, .16, s * 1.30, 3.45, 1.62, IRON, { b: 0 }); for (const z of [-1.0, -.1, .9]) k.box(.34, .05, .10, s * 1.30, 3.42, z, SEAM, { b: 0 }); }); // the two booms that lift fresh pods aboard, folded on the roof
  k.box(.05, .02, 3.4, 0, 3.34, .1, SEAM, { b: 0 }); k.box(2.2, .02, .05, 0, 3.34, .85, SEAM, { b: 0 });
}
