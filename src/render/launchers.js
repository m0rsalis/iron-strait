// The rocket launcher M270. It stands on the scan of a real one, which has two open pits in its roof between cab and launcher, and bare flanks: those are built here after photographs.
// x to its left, y up, z forward, in metres.
import { lib } from './models.js'; import { both, louvres, tone, IRON } from './forge.js'; import { cover } from './feel.js';
const { M } = lib;
const HEAT = tone(.16, .072, .036, { r: .9 }), SEAM = tone(.030, .032, .028, { r: 1 });
export function m270(k, F) {
  const C = cover(k, F);
  both((s) => { k.box(1.34, .06, 1.10, s * .77, 2.96, 1.19, M.camo, { b: .02 }); louvres(k, 1.08, .78, s * .77, 3.03, 1.22, 8); C.rect(s, 2.92, 2.44, 2.30, 2.98, M.glass, .03, 2, 2); }); // engine decks over the two pits, and the windows in the doors. The windscreens stay as they were scanned, behind their armoured slats
}
export function pods(k) { // about its own ring
  both((s) => { k.at(0, 0, 0, 0, () => { k.box(.05, .56, .74, s * 1.72, 2.20, .20, HEAT, { b: 0 }); for (let i = 0; i < 6; i++) k.box(.08, .035, .70, s * 1.72, 2.25 + i * .085, .20, SEAM, { b: 0 }); }); // the scorched grille on its flanks
    k.box(.26, .13, 3.50, s * 1.30, 3.33, .15, M.camo, { b: .03 }); k.box(.30, .05, .16, s * 1.30, 3.45, 1.62, IRON, { b: 0 }); for (const z of [-1.0, -.1, .9]) k.box(.34, .05, .10, s * 1.30, 3.42, z, SEAM, { b: 0 }); }); // the two booms that lift fresh pods aboard, folded on the roof
  k.box(.05, .02, 3.4, 0, 3.34, .1, SEAM, { b: 0 }); k.box(2.2, .02, .05, 0, 3.34, .85, SEAM, { b: 0 });
}
