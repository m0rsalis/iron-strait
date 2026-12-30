// What a crew hangs on its vehicle, and what steel looks like next to paint: grilles over the engine, rolled canvas, crates, cans, spare track, a sleeve round
// the barrel and soot at its mouth. A hull is a hundred pixels long on the screen. A bolt or a weld is lost at that size; a thing of its own, of another stuff
// than the armour it lies on, is not. 
import { lib } from './models.js';
const { M, rgb } = lib, stuff = (r, g, b, rough = 1) => ({ ...M.white, c: rgb(r, g, b), r: rough });
const CLOTH = [stuff(.205, .168, .098), stuff(.078, .094, .062), stuff(.128, .084, .050), stuff(.150, .146, .112)], WOOD = [stuff(.190, .128, .066), stuff(.088, .098, .052)], CAN = stuff(.062, .074, .040, .8), STEEL = stuff(.105, .098, .090, .6), PIT = stuff(.010, .010, .010), SLEEVE = stuff(.058, .062, .046, .7), SOOT = stuff(.014, .013, .012, .8);
export const PIECE = {
  // louvres over the engine: a black pit with bars across
  grille(k, w, d) { k.box(w, .03, d, 0, .02, 0, PIT, { b: 0 }); const n = Math.max(3, Math.round(d / .21)); for (let i = 0; i < n; i++) k.box(w - .06, .05, .085, 0, .03, -d / 2 + (i + .5) * d / n, M.camo, { b: 0 }); for (const e of [-1, 1]) k.box(.07, .07, d, e * w / 2, .02, 0, M.camo, { b: 0 }); },
  roll(k, w, d, m) { const r = d * .44; k.cyl(r, r, w, 0, r * .9, 0, 'x', m, 10); for (const e of [-.3, .3]) k.cyl(r + .025, r + .025, .07, e * w, r * .9, 0, 'x', PIT, 10); },
  crate(k, w, d, m) { const h = .34; k.box(w, h, d, 0, 0, 0, m, { b: .02 }); for (const e of [-.3, .3]) k.box(.07, h + .025, d + .03, e * w, 0, 0, M.dark, { b: 0 }); },
  cans(k, w, d) { const n = Math.max(2, Math.round(w / .25)); for (let i = 0; i < n; i++) k.box(w / n - .055, .42, d * .8, -w / 2 + (i + .5) * w / n, 0, 0, CAN, { b: .02 }); },
  links(k, w, d) { const n = Math.max(3, Math.round(w / .24)); for (let i = 0; i < n; i++) k.box(w / n - .07, .10, d, -w / 2 + (i + .5) * w / n, 0, 0, STEEL, { b: .015 }); k.box(w, .05, d * .3, 0, .02, 0, PIT, { b: 0 }); } };
// The gun of a turret, read off its corners: [height, and per step of 10 cm from the back to the mouth the half width], or null where there is none
export function barrel(geo) {
  const P = geo.attributes.position.array, I = geo.index.array, [i0, n] = geo.userData.draw?.[0] || [0, I.length], Z = .1; let tip = -1e9; for (let i = i0; i < i0 + n; i++) tip = Math.max(tip, P[I[i] * 3 + 2]); let y0 = 1e9, y1 = -1e9; for (let i = i0; i < i0 + n; i++) { const k = I[i] * 3; if (P[k + 2] > tip - .5 && Math.abs(P[k]) < .4) { y0 = Math.min(y0, P[k + 1]); y1 = Math.max(y1, P[k + 1]); } }
  const y = (y0 + y1) / 2; if (y1 - y0 > .55) return null; const half = [];
  // every triangle covers its stretch of the gun; long smooth tubes have corners only at their ends
  for (let i = i0; i < i0 + n; i += 3) { const t = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], a = Math.min(...t.map((k) => P[k + 2])), b = Math.max(...t.map((k) => P[k + 2])), r = Math.max(...t.map((k) => Math.hypot(P[k], P[k + 1] - y))); for (let j = Math.max(0, Math.floor((tip - b) / Z)); j <= Math.min(90, Math.floor((tip - a) / Z)); j++) half[j] = Math.max(half[j] || 0, r); }
  let m = 0; while (half[m] && half[m] < .34) m++; return m * Z < 1.4 ? null : { y, tip, len: m * Z, half: half.slice(0, m), Z };
}
const sleeve = (k, g) => { const s = [...g.half].sort((a, b) => a - b), r = s[s.length >> 1], a = g.tip - g.len + .12, b = g.tip - .34, n = Math.max(1, Math.round((b - a) / 1.1)); for (let i = 0; i < n; i++) { const z0 = a + (b - a) * i / n, z1 = a + (b - a) * (i + 1) / n - .07; k.cyl(r + .028, r + .028, z1 - z0, 0, g.y, (z0 + z1) / 2, 'z', SLEEVE, 10); } const e = Math.max(...g.half.slice(0, 4)) + .02; k.cyl(e, e, .36, 0, g.y, g.tip - .17, 'z', SOOT, 10); };
export const stowed = {}; // what found its place on which vehicle, for the test
// Places picked by hand on drawings from above (tools/models/plan.mjs), where crews of the real thing keep it: name, x, z, width, depth, on the turret, turned. What does not lie flat there is left off, and a test says so
const LOAD = {
  tank0: [['roll', -.92, -1.35, .95, .30, 1, 90], ['crate', .92, -1.62, .5, .34, 1]],
  tank1: [['grille', 0, -2.40, 1.5, .56]],
  heavy0: [['roll', -.92, -1.10, .9, .30, 1, 90], ['crate', .92, -1.10, .5, .34, 1]],
  ifv0: [['roll', .0, -2.86, 1.0, .34]],
  ifv1: [['roll', 0, -3.05, 1.2, .32], ['grille', .62, 1.5, .6, .6]],
  apc0: [['roll', .0, -.42, 1.1, .32], ['cans', -.98, -1.3, .76, .2, 0, 90]],
  td0: [['cans', -.98, -1.3, .76, .2, 0, 90]],
  apc1: [['grille', -.25, -.12, .8, .5]],
  arty0: [['roll', .15, -2.28, 1.2, .32, 1]],
  arty1: [['roll', .15, -2.52, 1.2, .32, 1], ['grille', 0, .62, .8, .5]],
  spaa0: [['links', 0, 3.36, 1.2, .3]],
  spaa1: [['roll', 0, -2.92, 1.5, .32]],
};
// h and t: where there is room on hull and turret (Spots of livery.js, which know what is taken)
export function stow(type, army, kh, h, kt, t, tur, own) {
  const P = stowed[type + army] = {}; let seed = army * 7 + type.length * 13 + type.charCodeAt(0) * 3 + 11; const pick = (l) => l[(seed = seed * 16807 % 2147483647) % l.length], gun = tur && (type === 'tank' || type === 'heavy') && barrel(tur.geo), pv = tur?.pivot || [0, 0, 0]; if (gun) { sleeve(kt, gun); P.gun = +gun.len.toFixed(1); }
  for (const [name, x, z, w, d, up, yaw = 0] of LOAD[type + army] || LOAD[type + (army & 1)] || []) { const S = up ? t : h, k = up ? kt : kh, u = x - (up ? pv[0] : 0), v = z - (up ? pv[2] : 0), f = S?.r.rest(u, v, yaw ? d : w, yaw ? w : d, .04, .10); if (!f) { (P.no ||= []).push(name + ' ' + x + ' ' + z); continue; } k.at(u, f.d, v, 0, () => yaw ? k.at(0, 0, 0, yaw, () => PIECE[name](k, w, d, name === 'roll' ? pick(CLOTH) : pick(WOOD))) : PIECE[name](k, w, d, name === 'roll' ? pick(CLOTH) : pick(WOOD)), -Math.atan(f.dv), Math.atan(f.du)); P[name] = (P[name] || 0) + 1; }
}
