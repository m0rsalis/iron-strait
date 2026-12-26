import { KINDS } from '../../src/render/sheet.js';
// What is thrown where. Lengths in metres, times in seconds.
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function how(seed = 11) {
  const r = rng(seed * 7919 + 13), jets = [], nj = 70; for (let i = 0; i < nj; i++) { const a = i * 2.39996 + r() * .9, u = Math.pow((i + .5) / nj, .9), th = .06 + u * 1.08, k = r(), to = Math.cos(a - Math.PI / 4) * Math.sin(th) * .743 + Math.cos(th) * .669; if (to > .93) continue; /* straight at the camera it would look like a ball */ jets.push([Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a), (100 - 66 * u) * (.45 + .75 * k), .035 + .045 * r(), .16 + .18 * r(), .7 + .5 * r(), .6]); }
  const n = jets.length; for (let i = 0; i < 18; i++) { const a = r() * 6.28, q = 3.4 + r() * 7; jets.push([Math.cos(a) * q, Math.sin(a) * q, .02 + q * .006 + r() * .05, 0, 16 + r() * 18, .35 + r() * .3, 0, 0]); }
  return { n: 8e6, size: 40, nj: n, jets, mix: [.50, .80, .90], r0: .9, core: 17, rise: 15, soot: 1, glow: .14, ring: 8.5, sweep: 15, cool: .9, curl: 6, lift: 7, load: 3500, stir: .02, area: 9000, expR: 1.1, exp: 60, expT: .05, sheet: KINDS.how, soft: (t) => .02 + .05 * Math.min(1, t / 2) };
}
// a heavy bomb: more of everything, a fireball that is sucked up into the column, a skirt of dust along the ground
export function bomb(seed = 5) {
  const r = rng(seed * 7919 + 13), jets = [], nj = 84; for (let i = 0; i < nj; i++) { const a = i * 2.39996 + r() * .9, u = Math.pow((i + .5) / nj, .8), th = .04 + u * 1.16, k = r(), to = Math.cos(a - Math.PI / 4) * Math.sin(th) * .743 + Math.cos(th) * .669; if (to > .93) continue; jets.push([Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a), (116 - 72 * u) * (.40 + .72 * k), .045 + .06 * r(), .2 + .24 * r(), .75 + .5 * r(), .8]); }
  const n = jets.length; for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = 6 + r() * 12; jets.push([Math.cos(a) * q, Math.sin(a) * q, .03 + q * .005 + r() * .05, 0, 20 + r() * 22, .16 + r() * .22, 0, 0]); }
  return { sheet: KINDS.bomb, n: 8e6, size: 62, nj: n, jets, mix: [.44, .76, .91], r0: 1.6, core: 26, rise: 26, soot: 1.1, glow: .34, ring: 15, sweep: 26, cool: 1.1, smother: .6, petal: .6, ringW: .4, curl: 7, lift: 9, load: 15000, stir: .02, area: 24000, expR: 1.8, exp: 260, expT: .06, soft: (t) => .03 + .07 * Math.min(1, t / 2) };
}
// burning fuel: fat tongues of fire that roll over one another, turn black from the outside and climb
export function fuel(seed = 3) {
  const r = rng(seed * 7919 + 29), jets = [], nj = 44; for (let i = 0; i < nj; i++) { const a = i * 2.39996 + r() * 1.2, u = Math.pow((i + .5) / nj, .8), th = .05 + u * 1.38, k = r(); jets.push([Math.sin(th) * Math.cos(a), Math.cos(th) + .05, Math.sin(th) * Math.sin(a), (62 - 26 * u) * (.25 + .85 * k * k), .10 + .15 * r(), .09 + .13 * r(), .7 + .5 * r(), .6 + .4 * r()]); }
  const n = jets.length; for (let i = 0; i < 6; i++) { const a = r() * 6.28, q = 2.5 + r() * 3.5; jets.push([Math.cos(a) * q, Math.sin(a) * q, .02 + r() * .08, 0, 9 + r() * 8, .25, 0, 0]); }
  return { sheet: KINDS.fuelA, n: 6e6, size: 30, nj: n, jets, mix: [.70, .95, .99], r0: .8, core: 11, rise: 14, soot: 1, glow: 9, hotJ: 1, petal: 0, ringW: .12, ring: 6, sweep: 11, cool: 3.4, smother: 1.6, curl: 10, lift: 60, load: 1100, stir: .03, area: 6500, expR: 1.4, exp: 30, expT: .10, soft: (t) => .02 + .04 * Math.min(1, t / 2) };
}
export const fuelA = () => fuel(3), fuelB = () => ({ ...fuel(8), sheet: KINDS.fuelB });
// a building comes down: as the walls sink, dust is pressed out all round them, and when the weight lands it rolls away along the ground
export function fall(seed = 4) {
  return { sheet: KINDS.fall, n: 6e6, size: 56, nj: 1, jets: [[0, 1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]], mix: [0, 0, 0], r0: 1, core: 0, rise: 0, soot: 1, glow: 1, ring: 1, sweep: 1, cool: .5, settle: .3, curl: 14, lift: 26, load: 9000, stir: .05, area: 30000, expR: 1, exp: 0, expT: .01, soft: (t) => .04 + .08 * Math.min(1, t / 2),
    init: `let T = 1.35; let q = a.x; let w = 5.0; // half the length of a wall
      let side = u32(b.x * 4.); let e = b.y * 2. - 1.; let j = u32(floor((e + 1.) * 4.)) + side * 8u + ${seed}u * 64u; var x = vec3f(e * w, 0., w); var d = vec3f(0., 0., 1.); if (side == 1u) { x = vec3f(w, 0., e * w); d = vec3f(1., 0., 0.); } if (side == 2u) { x = vec3f(e * w, 0., -w); d = vec3f(0., 0., -1.); } if (side == 3u) { x = vec3f(-w, 0., e * w); d = vec3f(-1., 0., 0.); }
      if (u < .15) { let q = pow(a.x, .55); let r = fract(a.z * 57.31); let t = q * T; let k = u32(floor(t * 9.)); let f = rnd(j, 100u + k); let h = 7.5 * (1. - q * q); P[i] = vec4f(x * (1.04 - r * r) + vec3f(0., .4 + h * mix(.45 + .55 * a.z, .92 + .08 * a.z, min(1., r * 3.)), 0.), .1); V[i] = vec4f(d * (3. + 11. * f.x * f.x) * a.y * (1. - r) + vec3f(g.x * 1.2, -2. - 5. * q, g.z * 1.2), .04 + .05 * b.z); B[i] = vec4f(t, .6 + .4 * f.y, .30 + 1.1 * f.z, b.z); }
      else if (u < .90) { let k = u32(floor(q * 5.)); let f = rnd(j, 200u + k); let t = T * (.60 + .75 * q * q); let y = normalize(x / w + vec3f(d.z, 0., d.x) * (f.y - .5) * .6); P[i] = vec4f(x * (.55 + .5 * a.z) + vec3f(0., .1 + 1.6 * a.y * a.y, 0.), .25 * f.z); V[i] = vec4f(y * (12. + 24. * f.x) * (.15 + .85 * a.z) + vec3f(0., 1. + 7. * f.z * a.y * a.y, 0.) + g * .8, .05 + .07 * b.z); B[i] = vec4f(t, .85 + .15 * f.y, .35 + 1.2 * f.z, b.z); }
      else { let k = u32(floor(a.z * 14.)); let f = rnd(k, 300u + ${seed}u); let t = T * (.75 + .3 * q); P[i] = vec4f((f.x - .5) * w * 1.7 + g.x * .5, .5, (f.y - .5) * w * 1.7 + g.z * .5, .5); V[i] = vec4f(g.x * 1.6, (11. + 20. * f.z) * a.y, g.z * 1.6, .08 + .12 * b.z); B[i] = vec4f(t, .25, 1.6, b.z); }` };
}
// a shell goes off in the water: a white column of thick jets, spray that rains back, and a low ring of foam and mist round its foot
export function water(seed = 6) {
  const r = rng(seed * 7919 + 41), jets = [], nj = 74; for (let i = 0; i < nj; i++) { const low = i % 4 === 3, a = i * 2.39996 + r() * 1.1, u = Math.pow((i + .5) / nj, .8), th = low ? .85 + r() * .5 : .02 + u * .50, k = r(), to = Math.cos(a - Math.PI / 4) * Math.sin(th) * .743 + Math.cos(th) * .669; if (!low && to > .95) continue; jets.push([Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a), low ? 7 + 6 * k : (31 - 17 * u) * (.45 + .65 * k), .03 + .06 * r(), low ? .5 : .5 + 1.6 * r() * r(), .5 + .4 * r(), 0]); }
  const n = jets.length; jets.push([0, 0, 0, 0, 0, 0, 0, 0]);
  return { sheet: KINDS.water, n: 5e6, size: 30, nj: n, jets, mix: [.95, 1, 1], r0: .8, core: 6, rise: 9, soot: .5, glow: 1, spread: .22, petal: .35, ringW: 0, ring: 4.6, sweep: 10, cool: 9, curl: 6, lift: 0, load: 500, stir: .05, area: 620, scat: [.76, .17, .07], expR: 1, exp: 4, expT: .05, soft: (t) => .015 + .03 * Math.min(1, t / 2) };
}
