// What a crew hangs on its vehicle, and what steel looks like next to paint: grilles over the engine, rolled canvas, crates, cans, spare track, a sleeve round
// the barrel and soot at its mouth. A hull is a hundred pixels long on the screen. A bolt or a weld is lost at that size; a thing of its own, of another stuff
// than the armour it lies on, is not. 
import { lib } from './models.js';
const { M, rgb } = lib, stuff = (r, g, b, rough = 1) => ({ ...M.white, c: rgb(r, g, b), r: rough });
const CLOTH = [stuff(.205, .168, .098), stuff(.078, .094, .062), stuff(.128, .084, .050), stuff(.150, .146, .112)], WOOD = [stuff(.190, .128, .066), stuff(.088, .098, .052)], CAN = stuff(.062, .074, .040, .8), STEEL = stuff(.105, .098, .090, .6), PIT = stuff(.010, .010, .010), CLAMP = stuff(.036, .040, .028, .7), SOOT = stuff(.014, .013, .012, .8);
export const PIECE = {
  // louvres over the engine: a black pit with bars across
  grille(k, w, d) { k.box(w, .03, d, 0, .02, 0, PIT, { b: 0 }); const n = Math.max(3, Math.round(d / .21)); for (let i = 0; i < n; i++) k.box(w - .06, .05, .085, 0, .03, -d / 2 + (i + .5) * d / n, M.camo, { b: 0 }); for (const e of [-1, 1]) k.box(.07, .07, d, e * w / 2, .02, 0, M.camo, { b: 0 }); },
  // the fan of a radiator: a black round pit under rings and spokes
  fan(k, w) { const r = w / 2; k.cyl(r + .05, r + .05, .06, 0, .02, 0, 'y', M.camo, 22); k.cyl(r, r, .02, 0, .056, 0, 'y', PIT, 22); for (let i = 0; i < 4; i++) k.at(0, .058, 0, i * Math.PI / 4, () => k.box(r * 2, .02, .045, 0, 0, 0, STEEL, { b: 0 })); k.cyl(r * .30, r * .30, .03, 0, .072, 0, 'y', M.camo, 12); },
  roll(k, w, d, m) { const r = d * .44; k.cyl(r, r, w, 0, r * .9, 0, 'x', m, 10); for (const e of [-.3, .3]) k.cyl(r + .025, r + .025, .07, e * w, r * .9, 0, 'x', PIT, 10); },
  crate(k, w, d, m) { const h = .34; k.box(w, h, d, 0, 0, 0, m, { b: .02 }); for (const e of [-.3, .3]) k.box(.07, h + .025, d + .03, e * w, 0, 0, M.dark, { b: 0 }); },
  cans(k, w, d) { const n = Math.max(2, Math.round(w / .25)); for (let i = 0; i < n; i++) k.box(w / n - .055, .42, d * .8, -w / 2 + (i + .5) * w / n, 0, 0, CAN, { b: .02 }); },
  links(k, w, d) { const n = Math.max(3, Math.round(w / .24)); for (let i = 0; i < n; i++) k.box(w / n - .07, .10, d, -w / 2 + (i + .5) * w / n, 0, 0, STEEL, { b: .015 }); k.box(w, .05, d * .3, 0, .02, 0, PIT, { b: 0 }); },
  // a plate one can take off: a dark joint all round, ribs pressed into it crosswise, hinges
  lid(k, w, d) { k.box(w + .12, .016, d + .12, 0, 0, 0, PIT, { b: 0 }); k.box(w, .055, d, 0, 0, 0, M.camo, { b: .015 }); const a = Math.atan2(d, w), l = Math.hypot(w, d) * .78; if (Math.min(w, d) > .38) for (const s of [-1, 1]) k.at(0, .045, 0, s * a, () => k.box(l, .028, .06, 0, 0, 0, M.camo, { b: 0 })); for (const e of [-.3, .3]) k.box(.11, .075, .07, e * w, 0, d / 2, STEEL, { b: 0 }); },
  // a round hatch: a dark ring, a lid, its handle and its hinge
  hatch(k, w) { const r = w / 2; k.cyl(r + .07, r + .07, .02, 0, .01, 0, 'y', PIT, 18); k.cyl(r * .94, r, .07, 0, .045, 0, 'y', M.camo, 18); k.box(w * .42, .04, .045, 0, .08, r * .2, PIT, { b: 0 }); k.box(.2, .08, .12, 0, 0, -r - .01, STEEL, { b: 0 }); },
  // a steel cable for towing, doubled, an eye at each end
  rope(k, w, d) { for (const s of [-1, 1]) { k.cyl(.036, .036, w - .2, 0, .05, s * d * .30, 'x', STEEL, 6); k.cyl(.075, .075, .05, s * (w / 2 - .09), .045, s * d * .30, 'y', STEEL, 10); k.cyl(.036, .036, d * .6, s * (w / 2 - .11), .05, 0, 'z', STEEL, 6); } for (const e of [-.25, .25]) k.box(.06, .07, d * .8, e * w, .01, 0, PIT, { b: 0 }); },
  // a whip aerial on its spring, bent back a little by the wind of driving. h: how long
  whip(k, w, d, m, h = 2.3) { k.cyl(.075, .095, .13, 0, .065, 0, 'y', PIT, 8); k.at(0, .1, 0, 0, () => k.cyl(.034, .026, h, 0, h / 2, 0, 'y', CLAMP, 5), -.10); },
  // a spade and a crowbar in their clamps
  tools(k, w, d) { k.cyl(.030, .030, w * .68, -w * .14, .06, -d * .22, 'x', WOOD[0], 6); k.box(w * .24, .03, d * .42, w * .33, .045, -d * .22, STEEL, { b: 0 }); k.cyl(.026, .026, w * .9, 0, .06, d * .24, 'x', STEEL, 6); for (const e of [-.34, .12]) k.box(.05, .09, d * .9, e * w, 0, 0, PIT, { b: 0 }); } };
// The gun of a turret, read off the scan: its axis x, y, its mouth, and how thick it is every 10 cm from there back; null where there is none.
// The tube is cut across like a loaf. Its corners alone would not do: a long smooth tube has them only at its ends, and one that lies beside the middle of the turret looks thicker than it is
export function barrel(geo) {
  const P = geo.attributes.position.array, I = geo.index.array, [i0, n] = geo.userData.draw?.[0] || [0, I.length], Z = .1; let tip = -1e9; for (let i = i0; i < i0 + n; i++) tip = Math.max(tip, P[I[i] * 3 + 2]); const cut = [];
  for (let i = i0; i < i0 + n; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e] * 3, b = I[i + (e + 1) % 3] * 3, z0 = Math.min(P[a + 2], P[b + 2]), z1 = Math.max(P[a + 2], P[b + 2]); if (z1 < tip - 6 || z1 - z0 < 1e-6) continue; for (let j = Math.max(0, Math.ceil((tip - z1) / Z - .5)); j < 60 && tip - (j + .5) * Z > z0; j++) { const u = (tip - (j + .5) * Z - P[a + 2]) / (P[b + 2] - P[a + 2]), x = P[a] + u * (P[b] - P[a]), y = P[a + 1] + u * (P[b + 1] - P[a + 1]), c = cut[j] ||= [9, -9, 9, -9]; c[0] = Math.min(c[0], x); c[1] = Math.max(c[1], x); c[2] = Math.min(c[2], y); c[3] = Math.max(c[3], y); } }
  const half = []; for (const c of cut) { if (!c || c[1] - c[0] > .36) break; half.push((c[1] - c[0]) / 2); } if (half.length < 14) return null; const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1], tube = cut.slice(3, half.length);
  return { x: mid(tube.map((c) => (c[0] + c[1]) / 2)), y: mid(tube.map((c) => (c[2] + c[3]) / 2)), r: mid([...half]), tip, len: half.length * Z, half, Z };
}
// What a tank gun carries: narrow clamps that hold its thermal cover, each as thick as the tube at that place, and a mouth black from firing. The paint, the wear and the smoke drum are those of the scan
const dress = (k, g) => { let last = 0; for (let j = 6; j < g.half.length - 2; j++) { const r = g.half[j], z = g.tip - (j + .5) * g.Z; if (j - last < 9 || Math.abs(g.half[j - 1] - r) > .012 || Math.abs(g.half[j + 1] - r) > .012) continue; k.cyl(r + .010, r + .010, .045, g.x, g.y, z, 'z', CLAMP, 12); last = j; } const r = mouth(g); k.cyl(r * .66, r * .66, .02, g.x, g.y, g.tip + .004, 'z', PIT, 12); k.cyl(r + .006, r + .006, .09, g.x, g.y, g.tip - .05, 'z', SOOT, 12); }, mouth = (g) => Math.min(g.half[1], g.r * 1.15);
export const GROUP = 16; // added to the edge value of a corner for each group
export const stowed = {}; // what found its place on which vehicle, for the test
// Places picked by hand on drawings from above (tools/models/plan.mjs), where crews of the real thing keep it: name, x, z, width, depth, on the turret, turned, group. What does not lie flat there is left off, and a test says so.
// A piece with a group (1, 2, 3) is on about half of these vehicles, by the number of each (gone in kit.js): no two crews pack alike
export const LOAD = {
  tank0: [['whip', -1.10, -2.05, .16, .16, 1], ['whip', 1.10, -2.05, .16, .16, 1], ['roll', .06, -2.46, .95, .30, 1, 0, 1], ['crate', -1.02, -2.44, .58, .30, 1, 0, 2], ['links', .80, 2.95, .8, .28, 0, 0, 3]] /* the basket behind the turret; the roof belongs to the men who ride along */,
  heavy0: [['whip', -.72, -2.02, .16, .16, 1], ['whip', .72, -2.02, .16, .16, 1], ['roll', .03, -3.63, .9, .26, 0, 0, 1]],
  ifv0: [['whip', 1.05, -3.10, .16, .16], ['roll', .0, -3.12, 1.3, .30, 0, 0, 1], ['cans', -1.02, -3.10, .52, .24, 0, 0, 2]],
  ifv1: [['whip', 1.03, -1.17, .16, .16], ['roll', .72, -1.80, .9, .28, 0, 0, 1], ['crate', -.72, -1.81, .54, .27, 0, 0, 2]],
  apc0: [['whip', -1.0, -1.95, .16, .16], ['cans', 1.02, -1.74, .76, .2, 0, 90, 1], ['roll', .28, 1.37, .9, .28, 0, 0, 2]],
  td0: [['whip', 1.0, -1.95, .16, .16], ['cans', -.98, -1.3, .76, .2, 0, 90, 1]],
  apc1: [['whip', -.05, .96, .16, .16], ['roll', -.23, -2.04, .8, .26, 0, 0, 1], ['crate', .1, .32, .70, .44, 0, 0, 2]],
  arty0: [['whip', 0.95, -1.95, .16, .16, 1], ['roll', .68, -2.08, 1.0, .32, 1], ['lid', -.45, -.62, .66, .46, 1], ['rope', -.75, 2.20, 1.0, .28]],
  arty1: [['whip', -0.1, -2.45, .16, .16, 1], ['roll', .56, -2.40, 1.0, .32, 1], ['grille', 0, .62, .8, .5], ['lid', -.25, -1.05, .7, .5, 1], ['tools', .1, 3.25, .9, .26]],
  spaa0: [['whip', -0.4, -0.95, .16, .16, 1]],
  spaa1: [['whip', 1.3, -0.95, .16, .16, 1], ['lid', .92, .55, .80, .95, 1], ['lid', -.78, .62, .74, .60, 1], ['lid', .95, -1.45, .80, .42, 1]],
  tank1: [['whip', -.02, -.60, .16, .16, 1], ['tools', 1.34, .70, .95, .24, 0, 90], ['roll', 1.32, -1.5, .6, .24, 0, 90, 1]],
  heavy1: [['whip', 0.72, -0.95, .16, .16, 1], ['grille', 0, -2.78, 1.50, .46]],
  jeep0: [['whip', .86, -2.06, .16, .16]],
  jeep1: [['whip', .92, -1.66, .16, .16], ['roll', 0, -.28, 1.2, .30, 0, 0, 1], ['crate', .72, -.95, .62, .36, 0, 90, 2]],
  // the North: no aerials here, those stand in nordic.js
  tankn: [['roll', -.60, -3.03, .9, .28, 0, 0, 1], ['crate', .68, -2.87, .54, .30, 0, 0, 2]],
  heavyn: [['roll', .03, -2.79, .9, .28, 0, 0, 1], ['crate', -1.33, -3.51, .54, .30, 0, 0, 2]],
  nm116n: [['roll', -.05, -2.14, .9, .28, 0, 0, 1]],
  leo1n: [['roll', -.20, -1.68, .9, .28, 1, 0, 1], ['crate', 1.00, -3.05, .54, .30, 0, 90, 2]],
  ikvn: [['crate', -.59, -3.03, .54, .30, 0, 0, 1], ['roll', .45, -2.71, .9, .28, 0, 0, 2]],
  sav57n: [['roll', -.54, -2.04, .9, .28, 0, 0, 1], ['crate', 1.30, -2.60, .54, .30, 0, 0, 2]],
  ifvn: [['roll', -.35, -2.63, .9, .28, 0, 0, 1], ['crate', .77, -1.75, .54, .30, 0, 0, 2]],
  apcn: [['crate', -.35, -2.59, .54, .30, 0, 0, 1]],
  tdn: [['roll', .07, -2.50, .9, .28, 0, 0, 1], ['crate', -.17, .46, .54, .30, 0, 0, 2]],
  spaan: [['roll', -.25, .78, .9, .28, 0, 0, 1]],
  artyn: [['roll', .23, 2.15, .9, .28, 0, 0, 1], ['crate', -1.37, 2.39, .54, .30, 0, 0, 2]],
  fixern: [['roll', .59, 2.06, .9, .28, 0, 0, 1], ['crate', -.61, -2.74, .54, .30, 0, 0, 2]],
  mlrsn: [['crate', .87, -.98, .54, .30, 0, 0, 1], ['roll', -.81, -.42, .9, .28, 0, 0, 2]],
  scudn: [['crate', .84, -3.30, .54, .30, 0, 0, 1], ['crate', -.84, -2.74, .54, .30, 0, 0, 2]],
  scud1: [['tools', -.95, -3.20, 1.1, .24, 0, 90], ['lid', .92, 2.95, .46, 1.10], ['lid', .95, 3.95, .46, .40]],
};
// what belongs to this army: its own list, or that of its side. n: the Nordic countries, whose vehicles are the same in all four
export const loadOf = (type, army) => (army > 7 ? LOAD[type + 'n'] : LOAD[type + army] || LOAD[type + (army & 1)]) || [];
// h and t: where there is room on hull and turret (Spots of livery.js, which know what is taken)
export function stow(type, army, kh, h, kt, t, tur, own) {
  const P = stowed[type + army] = {}; let seed = army * 7 + type.length * 13 + type.charCodeAt(0) * 3 + 11; const pick = (l) => l[(seed = seed * 16807 % 2147483647) % l.length], gun = tur && army < 8 && (type === 'tank' || type === 'heavy') && barrel(tur.geo), pv = tur?.pivot || [0, 0, 0]; if (gun) { dress(kt, gun); P.gun = +gun.len.toFixed(1); P.bore = +gun.r.toFixed(3); }
  for (const [name, x, z, w, d, up, yaw = 0, group = 0] of loadOf(type, army)) { const S = up ? t : h, k = up ? kt : kh, u = x - (up ? pv[0] : 0), v = z - (up ? pv[2] : 0), f = S?.r.rest(u, v, yaw ? d : w, yaw ? w : d, .04, .10); if (!f) { (P.no ||= []).push(name + ' ' + x + ' ' + z); continue; } const from = k.e.length; k.at(u, f.d, v, 0, () => yaw ? k.at(0, 0, 0, yaw * Math.PI / 180, () => PIECE[name](k, w, d, name === 'roll' ? pick(CLOTH) : pick(WOOD))) : PIECE[name](k, w, d, name === 'roll' ? pick(CLOTH) : pick(WOOD)), ...(name === 'whip' ? [0, 0] /* an aerial stands upright on a sloping plate too */ : [-Math.atan(f.dv), Math.atan(f.du)])); if (group) for (let i = from; i < k.e.length; i++) k.e[i] += GROUP * group; P[name] = (P[name] || 0) + 1; }
}
