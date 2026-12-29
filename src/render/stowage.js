// What a crew hangs on its vehicle, and what steel looks like next to paint: grilles over the engine, rolled canvas, crates, cans, spare track, a sleeve round
// the barrel and soot at its mouth. A hull is a hundred pixels long on the screen. A bolt or a weld is lost at that size; a thing of its own, of another stuff
// than the armour it lies on, is not. Like the owner's pieces (livery.js) it goes where the surface has room.
import { lib } from './models.js';
import { SEATS, hatchOf } from './seats.js';
const { M, rgb } = lib, stuff = (r, g, b, rough = 1) => ({ ...M.white, c: rgb(r, g, b), r: rough });
const CLOTH = [stuff(.205, .168, .098), stuff(.078, .094, .062), stuff(.128, .084, .050), stuff(.150, .146, .112)], WOOD = [stuff(.190, .128, .066), stuff(.088, .098, .052)], CAN = stuff(.062, .074, .040, .8), STEEL = stuff(.105, .098, .090, .6), PIT = stuff(.010, .010, .010), SLEEVE = stuff(.058, .062, .046, .7), SOOT = stuff(.014, .013, .012, .8);
const lay = (k, s, fn) => { if (s) k.at(s.u, s.f.d, s.v, 0, fn, -Math.atan(s.f.dv), Math.atan(s.f.du)); return !!s; };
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
// h and t: where there is room on hull and turret (Spots of livery.js, which know what is taken)
export function stow(type, army, kh, h, kt, t, tur) {
  const L0 = h.r.v0, L1 = h.r.v1, len = L1 - L0, wide = h.r.u1 - h.r.u0, P = stowed[type + army] = {}; let seed = army * 7 + type.length * 13 + type.charCodeAt(0) * 3 + 11; const pick = (l) => l[(seed = seed * 16807 % 2147483647) % l.length];
  const pv = tur?.pivot || [0, 0, 0], H = hatchOf(type, army & 1); // where soldiers sit and where the gunner stands nothing is tied down
  for (const [x, , z, , , up] of [...(SEATS[type]?.[army & 1] || []), ...(H ? [H] : [])]) { h.used.push([x, z, .66, .66]); if (t && (up || !SEATS[type] || H && x === H[0] && z === H[2])) t.used.push([x - pv[0], z - pv[2], .66, .66]); }
  const put = (name, k, S, u, v, sizes, reach, low, tol, slope, m) => { for (const [w, d] of sizes) if (lay(k, S.near(u, v, w, d, reach, low, tol, slope), () => PIECE[name](k, w, d, m))) { P[name] = (P[name] || 0) + 1; return true; } return false; };
  const gun = tur && (type === 'tank' || type === 'heavy') && barrel(tur.geo); if (gun) { sleeve(kt, gun); P.gun = +gun.len.toFixed(1); }
  if (t && t.r.v1 - t.r.v0 > 1.4 && !(type === 'spaa' && army & 1)) { // not on the Shilka: dish, cupola and air box fill its roof
    // the back of the turret is where a crew keeps what it owns
    const zb = t.r.v0, top = t.r.top(0, zb + .8, 1.4, 1.4); put('roll', kt, t, pick([-.25, .25]), zb + .25, [[1.5, .42], [1.15, .38], [.85, .34]], .8, top - 1.3, .10, .7, pick(CLOTH)); const s = pick([-1, 1]); put('crate', kt, t, s * .75, zb + .55, [[.72, .44], [.56, .38]], .8, top - 1.3, .09, .6, pick(WOOD)); put('roll', kt, t, -s * .8, zb + .7, [[.72, .32], [.56, .28]], .7, top - 1.3, .10, .7, pick(CLOTH));
  }
  for (const e of [-1, 1]) put('grille', kh, h, e * wide * .17, L0 + 1.25, [[1.0, .84], [.8, .64], [.6, .5]], 1.3, .8, .06, .5); // behind, or beside, the engine lid
  const f = pick([-1, 1]); put('links', kh, h, f * wide * .2, L1 - .75, [[1.3, .32], [.95, .30], [.7, .28]], 1.0, .5, .08, .95); put('cans', kh, h, -f * wide * .40, L0 + len * .3, [[.76, .22], [.5, .22]], 1.3, .8, .08, .5); put('crate', kh, h, f * wide * .38, L0 + len * .42, [[.66, .42], [.5, .34]], 1.5, .8, .08, .5, pick(WOOD)); put('roll', kh, h, 0, L0 + .4, [[1.7, .36], [1.2, .32]], .7, .8, .10, .7, pick(CLOTH));
}
