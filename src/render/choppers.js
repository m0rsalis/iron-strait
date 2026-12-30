// The transport helicopters and the gunships. Their bodies are scans of the real ones, but painted all over, glass included, so that from above they were smooth blobs with a tail. Here they get back what
// photographs of them show and what one tells them apart by: dark windows in their frames, open mouths of the engines, sooty exhausts, open doors, joints between their plates.
// x to its left, y up, z forward, in metres.
import { Vector3 } from 'three'; import { lib } from './models.js'; import { both, tone, GUN, PIT, IRON } from './forge.js'; import { cover } from './feel.js';
const { M } = lib;
const SEAM = tone(.030, .034, .024, { r: 1 }), SOOT = tone(.018, .017, .015, { r: 1 }), WALK = tone(.040, .044, .034, { r: 1 }), FRAME = tone(.060, .068, .046), LIP = tone(.30, .29, .26, { r: .45 }), SEAT = tone(.115, .100, .062);
const pane = (C, v, c, w = .075, d = .035) => { C.sheet(v, c, M.glass, d, 7, 6); C.ring(v, c, M.camo, w, d + .02); }; // w: how wide its post is
const box = (z0, y0, z1, y1) => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
export function blackhawk(k, F) {
  const C = cover(k, F);
  // the windscreen in three panes, two small ones above it, the doors of the pilots, the chin
  for (const [a, b, c, d] of [[-1.0, -.38, -.86, -.35], [-.29, .29, -.26, .26], [.38, 1.0, .35, .86]]) pane(C, 'top', [[a, 6.50], [b, 6.58], [d, 5.28], [c, 5.28]]);
  both((s) => {
    pane(C, 'top', [[s * .22, 4.92], [s * .70, 4.92], [s * .66, 4.42], [s * .22, 4.42]]);
    pane(C, s, [[5.62, 1.42], [4.98, 1.36], [4.98, 2.10], [5.30, 2.06]]); pane(C, s, box(4.90, 1.36, 4.36, 2.10)); pane(C, s, [[7.10, 1.02], [6.55, .84], [6.50, 1.22], [6.92, 1.24]]); C.ring(s, box(5.72, .80, 4.28, 2.16), SEAM, .05);
    // the window of the gunner with his gun, the open door of the cabin with its red seats, the door pushed back behind it
    C.rect(s, 4.18, 1.36, 3.56, 2.06, PIT, .03, 4, 6); { const p = C.on(s, 3.86, 1.74); k.cyl(.040, .032, .95, p.x + s * .34, 1.70, 3.90, 'x', GUN, 6); k.box(.34, .16, .14, p.x + s * .02, 1.62, 3.90, GUN, { b: 0 }); }
    C.rect(s, 3.40, .78, 1.78, 2.06, PIT, .03, 8, 8); for (const z of [3.05, 2.60, 2.15]) C.rect(s, z + .17, .98, z - .17, 1.62, SEAT, .045, 3, 6);
    C.ring(s, box(1.74, .74, .20, 2.06), SEAM, .05); for (const z of [1.62, .92]) pane(C, s, box(z, 1.34, z - .60, 1.96)); C.line(s, [1.74, 2.12], [-.1, 2.02], PIT, .07, .03);
    // the engine: a dark mouth in front with a bright lip, a wide sooty pipe behind
    k.cyl(.36, .33, .16, s * .90, 2.44, 3.34, 'z', M.camo, 16); k.cyl(.33, .33, .03, s * .90, 2.44, 3.43, 'z', LIP, 16); k.cyl(.27, .27, .03, s * .90, 2.44, 3.45, 'z', PIT, 16);
    k.at(s * 1.28, 2.44, .72, s * -.35, () => { k.cyl(.33, .29, .50, 0, 0, 0, 'z', M.dark, 14); k.cyl(.25, .25, .03, 0, 0, -.27, 'z', SOOT, 14); }); C.rect('top', s * .72, 2.62, s * 1.12, 2.50, SEAM, .015, 2, 1); C.rect('top', s * .72, 1.52, s * 1.20, 1.42, SEAM, .015, 2, 1);
    C.rect('top', s * .34, 4.20, s * .66, 3.55, WALK, .025, 5, 6); C.rect('top', s * .20, 1.05, s * .60, .55, SOOT, .02, 2, 2); // where the crew walks, and the grilles
    for (const z of [-.45, -1.75, -3.05, -4.35]) C.line(s, [z, .8], [z, 1.8], SEAM, .05); C.line(s, [.05, 1.66], [-4.6, 1.52], SEAM, .04, .012, 10);
  });
  C.rect('top', -.34, .22, .34, -.62, M.team, .04, 12, 12); C.rect('top', -.17, -1.30, .17, -2.30, M.team, .04, 4, 6); both((s) => C.rect(s, -1.30, 1.42, -2.30, 2.02, M.team, .04, 6, 8)); // the colour of the owner: a patch behind the mast and a band around the tail
  C.line('top', [-.62, 2.05], [.62, 2.05], SEAM, .05); C.line('top', [-.8, 4.34], [.8, 4.34], SEAM, .05); C.line('top', [-.5, .30], [.5, .30], SEAM, .05);
  k.box(.62, .22, .85, 0, 3.02, 3.62, M.camo, { b: .08 }); k.box(.40, .13, .03, 0, 3.05, 4.05, PIT, { b: 0 }); // the scoop in front of the mast
  k.cyl(.06, .06, .10, 0, 4.06, -7.02, 'y', M.red, 8); k.cyl(.022, .012, .9, .20, 2.6, -2.3, 'y', M.dark, 5);
}
export function hip(k, F) {
  const C = cover(k, F), X = [[-.86, -.47], [-.42, -.03], [.03, .42], [.47, .86]];
  // the glass house in front: two rows of panes, windows for the pilots at the side
  for (const [a, b] of X) { const o = Math.abs(a + b) > .8, e = Math.sign(a + b); pane(C, 'front', o ? (e < 0 ? [[a, 2.30], [b, 2.30], [b, 2.92], [a + .14, 2.80]] : [[a, 2.30], [b, 2.30], [b - .14, 2.80], [a, 2.92]]) : [[a, 2.30], [b, 2.30], [b, 2.96], [a, 2.96]], .045); pane(C, 'front', o ? (e < 0 ? [[a + .22, 1.74], [b, 1.62], [b, 2.24], [a, 2.24]] : [[a, 1.62], [b - .22, 1.74], [b, 2.24], [a, 2.24]]) : [[a, 1.56], [b, 1.56], [b, 2.24], [a, 2.24]], .045); }
  both((s) => {
    pane(C, s, [[8.32, 1.95], [7.72, 1.95], [7.72, 2.70], [8.12, 2.64]]); pane(C, s, box(7.60, 1.92, 6.86, 2.72));
    for (const z of s > 0 ? [5.10, 4.25, 3.40, 2.55, 1.70] : [5.95, 5.10, 4.25, 3.40, 2.55, 1.70]) { C.disc(s, z, 2.26, .31, FRAME, .018); C.disc(s, z, 2.26, .24, M.glass, .046); }
    if (s > 0) { C.rect(s, 6.52, 1.28, 5.66, 2.74, PIT, .03, 4, 8); C.ring(s, box(6.58, 1.22, 5.60, 2.80), SEAM, .06, .03); C.rect(s, 5.52, 2.76, 4.6, 2.70, SEAM, .02); } // the sliding door stands open
    // engine: a round mouth with a bright lip, the pipe at the side under the mast with its soot
    const f = Math.max(F.front(s * .40, 3.52) ?? 6.6, F.front(s * .40, 3.70) ?? 6.6); k.cyl(.34, .36, .24, s * .40, 3.58, f - .06, 'z', M.camo, 18); k.cyl(.36, .36, .035, s * .40, 3.58, f + .07, 'z', LIP, 18); k.cyl(.27, .27, .03, s * .40, 3.58, f + .09, 'z', PIT, 18); k.cyl(.09, .02, .12, s * .40, 3.58, f + .14, 'z', IRON, 8);
    k.cyl(.27, .30, .36, s * .92, 3.40, 4.18, 'x', M.dark, 14); k.cyl(.23, .23, .03, s * 1.11, 3.40, 4.18, 'x', SOOT, 14); C.rect(s, 3.85, 3.18, 2.60, 3.62, SOOT, .025, 8, 5);
    for (const z of [5.35, 2.55]) C.rect('top', s * .06, z, s * .62, z - .06, SEAM, .015, 3, 1); C.line(s, [6.4, 3.02], [1.2, 2.88], SEAM, .06, .015, 12); C.rect('top', s * .70, 6.3, s * .90, 4.9, WALK, .025, 3, 10);
    for (const z of [4.3, 3.45, 2.5]) C.line(s, [z, 1.02], [z, 1.52], SEAM, .07, .02); // straps of the tanks
    C.line(s, [1.30, 1.0], [.55, 2.75], SEAM, .06); C.line(s, [6.6, 1.24], [1.4, 1.02], SEAM, .04, .012, 12); // the big doors at the back
    for (const z of [-.8, -2.2, -3.6, -5.0]) C.line(s, [z, 2.35], [z, 3.05], SEAM, .05); C.line(s, [-.2, 2.86], [-6.4, 2.72], SEAM, .04, .012, 14);
  });
  for (const z of [-.8, -2.2, -3.6, -5.0]) C.line('top', [-.26, z], [.26, z], SEAM, .05); C.rect('top', -.42, 1.0, .42, -.1, M.team, .04, 12, 12);
  k.box(.66, .30, .05, 0, 4.02, 4.76, PIT, { b: 0 }); k.box(.76, .05, .10, 0, 4.18, 4.76, LIP, { b: 0 }); C.rect('top', -.34, 2.4, .34, 1.7, WALK, .025, 8, 6); // the fan over the engines
  k.cyl(.10, .10, .16, 0, 1.40, 8.72, 'z', M.dark, 10); k.cyl(.040, .032, .95, 0, 1.36, 9.15, 'z', GUN, 6); // the machine gun in the nose
  k.cyl(.06, .06, .10, 0, 3.34, -1.6, 'y', M.red, 8); k.cyl(.022, .012, .9, .16, 3.5, -3.0, 'y', M.dark, 5);
}
// a bubble of glass: the upper part of an egg. The frames around it are the scan's own
const bubble = (k, y, z, rx, ry, rz, low = -.25) => { const P = (i, j) => { const a = i / 14 * Math.PI * 2, e = low + (Math.PI / 2 - low) * j / 6; return new Vector3(Math.sin(a) * Math.cos(e) * rx, y + Math.sin(e) * ry, z + Math.cos(a) * Math.cos(e) * rz); }; for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; if (j === 5) k.tri(q[0], q[1], q[2], M.glass); else k.quad(...q, M.glass); } };
export function apache(k, F) {
  const C = cover(k, F);
  // flat panes in heavy frames: gunner in front, pilot higher behind him
  pane(C, 'top', [[-.30, 6.56], [.30, 6.56], [.34, 5.72], [-.34, 5.72]]); pane(C, 'top', [[-.33, 5.60], [.33, 5.60], [.33, 4.86], [-.33, 4.86]]); pane(C, 'top', [[-.32, 4.74], [.32, 4.74], [.30, 4.06], [-.30, 4.06]]);
  both((s) => {
    pane(C, s, [[6.36, 1.70], [5.16, 1.62], [5.16, 2.44], [5.72, 2.24]]); pane(C, s, [[5.04, 1.80], [4.04, 1.82], [4.08, 2.60], [5.04, 2.48]]);
    // engine: the mouth with its spinner, and the finned box behind that hides the heat
    const x = s * 1.0; k.cyl(.36, .38, .14, x, 2.42, 2.26, 'z', M.camo, 16); k.cyl(.36, .36, .03, x, 2.42, 2.34, 'z', LIP, 16); k.cyl(.29, .29, .03, x, 2.42, 2.36, 'z', PIT, 16); k.cyl(.15, .03, .34, x, 2.42, 2.52, 'z', M.camo, 10);
    k.box(.58, .46, .10, s * 1.0, 2.14, -.06, SOOT, { b: 0 }); for (const y of [2.02, 2.15, 2.28]) k.box(.60, .03, .14, s * 1.0, y, -.09, IRON, { b: 0 });
    C.rect('top', s * .74, 1.7, s * 1.18, 1.62, SEAM, .015, 2, 1); C.rect('top', s * .74, .72, s * 1.18, .64, SEAM, .015, 2, 1); C.rect('top', s * .74, 5.9, s * .92, 3.9, WALK, .02, 2, 8); // the crew climbs in over the cheeks
    for (const z of [-1.2, -2.6, -4.0]) C.line(s, [z, 1.15], [z, 1.85], SEAM, .05); C.line(s, [3.3, 1.35], [-.6, 1.35], SEAM, .04, .012, 8); C.line(s, [2.9, 1.1], [2.9, 2.0], SEAM, .05); C.rect(s, -2.6, 1.20, -3.5, 1.66, M.team, .04, 6, 6);
  });
  C.rect('top', -.26, -.55, .26, -1.45, M.team, .04, 8, 10);
  { const g = F.front(-.20, 1.36), h = F.front(.20, 1.36); if (g) k.box(.17, .19, .03, -.20, 1.37, g - .03, tone(.42, .29, .05, { r: .15 }), { b: 0 }); if (h) k.cyl(.10, .10, .03, .20, 1.40, h + .02, 'z', M.glass, 10); } // the eyes in its nose: the amber window of the sight, the lens beside it
  k.cyl(.06, .06, .10, 0, 4.26, -6.7, 'y', M.red, 8);
}
export function hind(k, F) {
  const C = cover(k, F);
  bubble(k, 1.32, 6.14, .45, .93, .74); bubble(k, 1.92, 5.04, .47, .88, .66); // gunner and pilot, each under his own
  both((s) => {
    for (const z of [3.92, 3.32, 2.72, 2.12]) pane(C, s, box(z + .19, 2.02, z - .19, 2.42), .05); // windows of the cabin
    C.line(s, [4.14, 1.20], [4.14, 2.62], SEAM, .05); C.line(s, [1.90, 1.20], [1.90, 2.62], SEAM, .05); C.line(s, [4.14, 1.86], [1.90, 1.86], SEAM, .04); // its door opens in two halves
    k.at(s * .56, 2.86, 2.96, 0, () => { k.cyl(.27, .24, .34, 0, 0, 0, 'x', M.dark, 14); k.cyl(.21, .21, .03, s * .18, 0, 0, 'x', SOOT, 14); });
    C.line(s, [4.6, 2.72], [.4, 2.68], SEAM, .05, .015, 12); for (const z of [-.9, -2.3, -3.7, -5.1]) C.line(s, [z, 2.0], [z, 2.8], SEAM, .05); C.rect(s, -2.4, 2.12, -3.3, 2.66, M.team, .04, 6, 6);
  });
  C.rect('top', -.26, -.75, .26, -1.65, M.team, .04, 8, 10); for (const z of [1.45, .55]) C.line('top', [-.5, z], [.5, z], SEAM, .05); C.rect('top', -.30, 1.25, .30, .75, WALK, .02, 6, 4);
  k.cyl(.06, .06, .10, 0, 4.46, -7.95, 'y', M.red, 8);
}
