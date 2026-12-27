// Scenery without any effect on the game: telegraph lines, fences, hay, graves, tank traps, old wrecks and road ruts.
// Vehicles and explosions knock it over; new buildings clear it away.
import * as THREE from 'three';
import { Kit, mat } from './kit.js';
import { lib, model } from './models.js';
import { Batch } from './entities.js';
import { keepAlpha } from './post.js';
import { rectOf, sx, sy } from './plate.js';
import { fuse } from './real.js';
import { bridgeModel } from './bridge.js'; import { railModels, layLine } from './railway.js';
import { G, patch } from './globals.js';
import { heightAt, N, HN, HALF } from '../sim/map.js';
import { CELL, BUILDINGS } from '../sim/data.js';
import { onBridge } from '../sim/lay.js';

const M = lib.M, rgb = lib.rgb, iron = mat(1, rgb(.17, .095, .06), 1.5, 0, 6), old = mat(9, rgb(1.0, .92, .80), 1.05), straw = mat(6, rgb(.50, .37, .155), 1.6, 0, 6), strawM = mat(6, rgb(.36, .265, .12), 1.6, 0, 6), strawD = mat(6, rgb(.27, .20, .10), 1.6, 0, 6), stone = mat(2, rgb(.50, .50, .46), 1), sign = mat(0, rgb(.62, .46, .06), .7), mudM = mat(2, rgb(.62, .42, .27), 1), jar = mat(0, rgb(.30, .145, .075), .9), jarD = mat(0, rgb(.21, .115, .07), .9), hair = mat(6, rgb(.050, .040, .032), 1.4, 0, 6), hairB = mat(6, rgb(.088, .066, .048), 1.4, 0, 6), rugR = mat(0, rgb(.25, .045, .03), 1), rugY = mat(0, rgb(.36, .24, .10), 1), blue = mat(0, rgb(.05, .10, .20), .7);
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(), ax = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
const ARM = 7.3, WX = [-.85, .85];
// loose strands that break up a smooth outline
const wisps = (k, n, f) => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = r() * 6.2832, [x, y, z, b, up] = f(a, r()); const l = .28 + r() * .34; k.at(x, y, z, up ? -b + Math.PI / 2 : 0, () => k.box(.035, l, .03, 0, -l * .55, 0, i % 4 ? straw : strawM, { b: 0 }), up ? -.5 - r() * .6 : r() * 6.28, up ? (r() - .5) * .9 : (r() - .5)); } };
const iron2 = mat(0, rgb(.032, .040, .036), .6, .4), glow = mat(4, rgb(1.0, .80, .48), .4, 0, 4), taxiY = mat(0, rgb(.62, .36, .028), .42, .1), redP = mat(0, rgb(.34, .035, .025), .5, .1), chrome = mat(1, rgb(.42, .42, .42), .35, .8);
// what makes a taxi of a saloon: the lamp on the roof, the chequered band and the plate on the boot
const cabbie = (k) => { k.box(.72, .20, .24, 0, 1.42, -.30, M.white, { b: .03 }); k.box(.50, .09, .252, 0, 1.475, -.30, M.black, { b: 0 }); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) k.box(.012, .055, .11, s * .945, .70 + (i % 2) * .055, .95 - i * .11, M.black, { b: 0 }); };
// the finish of the cars, darker than a brochure would show them
const PAINTC = { r: [.150, .026, .020], w: [.33, .315, .275], b: [.036, .060, .098], g: [.048, .070, .042], s: [.165, .168, .165], t: [.180, .130, .075], k: [.022, .023, .026], o: [.235, .098, .030], y: [.42, .245, .028], c: [.105, .150, .160] };
const box20 = (k, c) => { const p = mat(1, c, 1.0, .2), d = mat(1, c.clone ? c.clone().multiplyScalar(.6) : c.map((v) => v * .6), 1.0, .2); k.box(2.44, 2.5, 6.05, 0, .08, 0, p, { b: .02 }); for (let i = 0; i < 20; i++) for (const s of [-1, 1]) k.box(.05, 2.2, .13, s * 1.235, .22, -2.8 + i * .295, i % 2 ? p : d, { b: 0 }); for (let i = 0; i < 20; i++) k.box(2.2, .035, .13, 0, 2.575, -2.8 + i * .295, d, { b: 0 }); for (const x of [-1.2, 1.2]) for (const z of [-3, 3]) k.box(.16, 2.62, .16, x, .04, z, d, { b: .01 }); for (const x of [-.6, .6]) { k.box(1.08, 2.25, .06, x, .22, 3.04, p, { b: .01 }); for (const q of [-.2, .2]) k.cyl(.025, .025, 2.3, x + q, 1.35, 3.1, 'y', chrome, 5); } };
// name: [builder, radius, how it falls: 1 tips over, 2 is flattened, 0 stays]
const MODELS = {
  pole: [(k) => { k.cyl(.17, .11, 8.6, 0, 4.1, 0, 'y', old, 8, 2); k.box(2.1, .13, .13, 0, ARM - .1, 0, old, { b: .01 }); k.box(1.5, .11, .11, 0, ARM - .85, 0, old, { b: .01 }); for (const x of [...WX, -.4, .4]) k.cyl(.06, .05, .2, x, ARM + .12, 0, 'y', M.white, 6, 2); k.at(0, 5.9, 0, 0, () => k.box(.07, 1.1, .07, 0, 0, 0, old, { b: 0 }), 0, .62); }, .3, 1],
  fence: [(k) => { for (const x of [-2, -.67, .67]) k.box(.15, 1.25, .13, x, -.1, 0, old, { b: .02, sx: x === .67 ? .05 : -.02 }); for (const [y, r] of [[.38, .012], [.86, -.02]]) k.at(0, y, .09, 0, () => k.box(4.1, .13, .05, 0, 0, 0, old, { b: .01 }), 0, r); }, 1.6, 1],
  fenceB: [(k) => { for (const x of [-2, .67]) k.box(.15, 1.2, .13, x, -.1, 0, old, { b: .02, sx: .08 }); k.at(-.7, .8, .09, 0, () => k.box(2.7, .13, .05, 0, 0, 0, old, { b: .01 }), 0, .02); k.at(1.0, .12, .5, .5, () => k.box(2.6, .13, .05, 0, 0, 0, old, { b: .01 }), 1.4, .04); }, 1.6, 1],
  picket: [(k) => { for (let i = 0; i < 15; i++) if (i !== 6 && i !== 11) k.box(.17, .98 + ((i * 7) % 5) * .05, .035, -1.9 + i * .272, .04, 0, i % 4 ? old : M.wood, { b: .005 }); for (const y of [.3, .78]) k.box(4, .09, .05, 0, y, -.05, old, { b: .01 }); }, 1.6, 1],
  // the desert: low garden walls of mud, jars, and tents of black goat hair
  fmud: [(k) => { for (let i = 0; i < 5; i++) k.box(.83, 1.0 + ((i * 7) % 4) * .07, .34, -1.64 + i * .82, -.15, 0, mudM, { b: .05, t: [1, .8] }); k.box(4.1, .3, .52, 0, -.15, 0, mudM, { b: .06 }); }, 1.6, 2],
  fmudB: [(k) => { for (const [i, h] of [[0, .95], [1, .7], [2, .3], [4, .5]]) k.box(.83, h, .34, -1.64 + i * .82, -.15, 0, mudM, { b: .07, t: [.9, .75] }); for (const [x, z, s] of [[.8, .5, .3], [.2, -.6, .22], [1.3, .7, .2], [-.4, .55, .18]]) k.at(x, 0, z, x * 5, () => k.box(s * 1.5, s, s, 0, -.03, 0, mudM, { b: .05 })); k.box(3.2, .24, .5, -.3, -.15, 0, mudM, { b: .06 }); }, 1.6, 2],
  jars: [(k) => { for (const [x, z, r, m] of [[0, 0, .28, jar], [.55, .15, .2, jar], [.2, .55, .22, jarD], [-.45, .3, .17, jar], [.65, .65, .15, jarD]]) { k.cyl(r * .55, r, r * 1.2, x, r * .6, z, 'y', m, 12); k.cyl(r, r * .5, r * .9, x, r * 1.65, z, 'y', m, 12); k.cyl(r * .5, r * .6, r * .35, x, r * 2.2, z, 'y', m, 12); k.cyl(r * .44, r * .44, .02, x, r * 2.38, z, 'y', M.black, 10); } }, .8, 2],
  btent: [(k) => { const P = [[-3.6, .55], [-1.8, 1.75], [0, 1.45], [1.8, 1.8], [3.6, .55]], q = (a, b, z0, z1, h0, h1, m) => { const n = 4; for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, sag = (t) => -Math.sin(t * Math.PI) * .12, x0 = a[0] + (b[0] - a[0]) * u, x1 = a[0] + (b[0] - a[0]) * v, y0 = a[1] + (b[1] - a[1]) * u + sag(u), y1 = a[1] + (b[1] - a[1]) * v + sag(v), L = Math.hypot(x1 - x0, y1 - y0), D = z1 - z0; k.at((x0 + x1) / 2, (y0 * h0 + y1 * h0 + y0 * h1 + y1 * h1) / 4, (z0 + z1) / 2, 0, () => k.box(L * 1.04, .045, Math.hypot(D, (h1 - h0) * y0) * 1.04, 0, 0, 0, m, { b: 0 }), Math.atan2(h0 * y0 - h1 * y0, D), Math.atan2(y1 - y0, x1 - x0)); } };
    for (let i = 0; i < 4; i++) { q(P[i], P[i + 1], -2.5, -.4, .52, 1, i % 2 ? hair : hairB); q(P[i], P[i + 1], -.4, 1.9, 1, .86, i % 2 ? hairB : hair); } k.box(7.0, .75, .04, 0, 0, -2.5, hairB, { b: 0 }); for (const s of [-1, 1]) k.box(.04, .6, 4.0, s * 3.55, 0, -.4, hair, { b: 0 }); for (const [x, y] of P.slice(1, 4)) for (const z of [-.4, 1.85]) k.cyl(.045, .04, y * (z > 0 ? .86 : 1), x, y * (z > 0 ? .43 : .5), z, 'y', old, 6); k.box(5.6, .03, 2.6, 0, .02, -.4, rugR, { b: 0 }); for (const x of [-2, 0, 2]) k.box(.5, .035, 2.6, x, .022, -.4, rugY, { b: 0 }); k.box(1.4, .28, .6, -1.9, .03, -1.7, rugR, { b: .08 }); k.box(1.4, .28, .6, 1.6, .03, -1.7, rugY, { b: .08 }); for (const [x, z] of [[-3.6, 1.9], [0, 1.9], [3.6, 1.9], [-3.6, -2.5], [3.6, -2.5]]) { const X = x + Math.sign(x) * 1.2, Z = z + Math.sign(z) * 1.3, y = x ? .5 : 1.2, L = Math.hypot(X - x, y, Z - z); k.at((x + X) / 2, y / 2, (z + Z) / 2, Math.atan2(X - x, Z - z), () => k.box(.02, .02, L, 0, 0, 0, strawD, { b: 0 }), Math.atan2(y, Math.hypot(X - x, Z - z))); } }, 3.4, 2],
  bale: [(k) => { k.cyl(.80, .80, 1.35, 0, .74, 0, 'x', straw, 16); for (const s of [-1, 1]) { k.cyl(.62, .62, .03, s * .69, .74, 0, 'x', strawD, 14); k.cyl(.36, .36, .05, s * .70, .74, 0, 'x', straw, 12); } wisps(k, 70, (a, t) => [(t - .5) * 1.3, .74 + Math.sin(a) * .8, Math.cos(a) * .8, a]); }, .9, 2],
  stackH: [(k) => { // built up in sagging layers around a pole
    const R = (y) => 1.62 * Math.pow(Math.max(0, 1 - Math.pow(y / 3.15, 2.1)), .62) + (y < .5 ? .12 : 0); for (let i = 0; i < 11; i++) { const y = i * .285, r0 = R(y) * (1 + ((i * 7) % 5 - 2) * .022), r1 = Math.max(.08, R(y + .285) * (1 + ((i * 5) % 7 - 3) * .012)); k.cyl(r0, r1, .33, ((i * 3) % 5 - 2) * .025, y + .14, ((i * 7) % 5 - 2) * .025, 'y', i % 3 ? straw : strawM, 15); }
    wisps(k, 330, (a, t) => { const y = .05 + t * 2.9, r = R(y) * 1.0; return [Math.cos(a) * r, y, Math.sin(a) * r, a, 1]; }); k.cyl(.05, .04, 1.1, 0, 3.2, 0, 'y', old, 5, 0); }, 1.8, 2],
  cross: [(k) => { k.box(.13, 1.55, .11, 0, -.1, 0, old, { b: .015 }); k.box(.78, .12, .1, 0, 1.02, 0, old, { b: .015 }); k.at(0, .52, 0, 0, () => k.box(.46, .1, .09, 0, 0, 0, old, { b: .01 }), 0, .32); k.box(.8, .16, 1.7, 0, -.05, 1.0, M.concD, { b: .06, t: [.8, .9] }); }, .5, 1],
  grave: [(k) => { k.box(.72, .95, .16, 0, -.05, 0, stone, { b: .05, t: [.9, 1] }); k.box(.95, .2, .4, 0, -.05, 0, stone, { b: .03 }); k.box(.8, .14, 1.7, 0, -.05, 1.05, stone, { b: .04 }); }, .5, 1],
  trap: [(k) => { const b = () => { k.box(.24, 2.5, .035, 0, -1.25, .1, iron, { b: 0 }); k.box(.24, 2.5, .035, 0, -1.25, -.1, iron, { b: 0 }); k.box(.035, 2.5, .2, 0, -1.25, 0, iron, { b: 0 }); }; for (let i = 0; i < 3; i++) k.at(0, .78, 0, i * 2.094, b, .955); }, 0, 0],
  sign: [(k) => { k.cyl(.05, .05, 2.5, 0, 1.2, 0, 'y', M.steel, 6); k.box(1.5, .36, .05, .35, 1.95, .05, sign, { b: .01 }); k.box(1.2, .3, .05, -.2, 1.5, .05, M.white, { b: .01 }); k.box(.8, .07, .055, .35, 2.09, .055, M.black, { b: 0 }); k.box(.6, .06, .055, -.2, 1.62, .055, M.black, { b: 0 }); }, .4, 1],
  logs: [(k) => { for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) k.cyl(.155, .15, 1.9 + ((i * 5 + r) % 3) * .08, 0, .15 + r * .27, (i - (6 - r) / 2) * .32, 'x', (i + r) % 3 ? old : M.wood, 7); for (const s of [-1, 1]) k.box(.1, 1.2, .1, .5 * s, 0, 1.15, old, { b: .01 }); }, 1, 2],
  well: [(k) => { k.cyl(.85, .8, .95, 0, .42, 0, 'y', stone, 12, 2); k.cyl(.62, .62, .04, 0, .91, 0, 'y', M.black, 12, 2); for (const s of [-1, 1]) k.box(.12, 2.1, .12, s * .75, 0, 0, old, { b: .01 }); k.cyl(.09, .09, 1.6, 0, 1.6, 0, 'x', old, 7); for (const s of [-1, 1]) k.at(0, 2.32, s * .42, 0, () => k.box(2, .06, 1.05, 0, 0, 0, old, { b: .01 }), s * .62); }, 1, 0],
  tractor: [{ n: 'tractor' }, 1.8, 0],
  // the city
  lamp: [(k) => { k.cyl(.16, .12, .7, 0, .35, 0, 'y', iron2, 8); k.cyl(.075, .055, 7.2, 0, 3.9, 0, 'y', iron2, 8); k.at(0, 7.4, 0, 0, () => { k.box(.07, .07, 1.9, 0, 0, .9, iron2, { b: 0 }); k.box(.26, .12, .7, 0, -.06, 1.9, iron2, { b: .03 }); k.box(.2, .03, .56, 0, -.09, 1.9, glow, { b: 0 }); }); k.box(.3, .42, .3, 0, 2.6, .0, iron2, { b: .03 }); }, .3, 1],
  signal: [(k) => { k.cyl(.1, .08, 5.4, 0, 2.7, 0, 'y', iron2, 8); k.box(.08, .08, 3.6, 0, 5.2, 1.8, iron2, { b: 0 }); for (const z of [1.7, 3.4]) { k.box(.34, .95, .3, 0, 4.35, z, taxiY, { b: .03 }); k.box(.02, .2, .2, .175, 5.0, z, mat(4, rgb(.9, .06, .03), .4, 0, 4), { b: 0 }); k.box(.02, .2, .2, -.175, 5.0, z, mat(4, rgb(.9, .06, .03), .4, 0, 4), { b: 0 }); } }, .3, 1],
  hydrant: [(k) => { k.cyl(.17, .15, .62, 0, .31, 0, 'y', redP, 10); k.sphere(.17, 0, .64, 0, redP, 8); k.cyl(.07, .07, .5, 0, .45, 0, 'x', redP, 7); k.cyl(.24, .24, .06, 0, .03, 0, 'y', redP, 10); }, .3, 1],
  bench: [(k) => { for (const x of [-.8, .8]) k.box(.08, .45, .5, x, 0, 0, iron2, { b: .01 }); for (let i = 0; i < 4; i++) k.box(2, .05, .1, 0, .45, -.2 + i * .13, old, { b: .01 }); for (let i = 0; i < 3; i++) k.box(2, .1, .04, 0, .6 + i * .14, -.29, old, { b: .01 }); }, .9, 2],
  bags: [(k) => { let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) k.sphere(.24 + r() * .16, (r() - .5) * 1.7, .16 + (i > 6 ? .3 : 0), (r() - .5) * .9, i % 4 ? M.black : M.canvas, 7, 1, .75); }, .8, 2],
  jersey: [(k) => { k.box(3.0, .28, .62, 0, 0, 0, M.concD, { b: .03 }); k.box(3.0, .62, .34, 0, .24, 0, M.concD, { b: .05, t: [1, .6] }); }, 1.2, 0],
  news: [(k) => { k.box(2.6, 2.3, 1.7, 0, 0, 0, M.olive, { b: .04 }); k.box(3.0, .12, 2.3, 0, 2.3, .2, iron2, { b: .02 }); k.box(2.2, .95, .06, 0, 1.0, .87, M.black, { b: 0 }); k.box(2.3, .1, .5, 0, .9, 1.05, old, { b: .01 }); for (let i = 0; i < 8; i++) k.box(.22, .28, .03, -.95 + i * .27, 1.15 + (i % 2) * .33, .91, i % 3 ? M.white : redP, { b: 0 }); }, 1.4, 2],
  taxi: [{ n: 'auto0', tint: PAINTC.y }, 2.3, 2, cabbie],
  cont0: [(k) => box20(k, rgb(.30, .075, .045)), 3.6, 0], cont1: [(k) => box20(k, rgb(.055, .115, .19)), 3.6, 0], cont2: [(k) => box20(k, rgb(.09, .15, .08)), 3.6, 0], cont3: [(k) => box20(k, rgb(.36, .33, .27)), 3.6, 0], cont4: [(k) => box20(k, rgb(.38, .22, .045)), 3.6, 0],
};
// saloons, estates, vans and small hatchbacks, each in several colours
const CARS = []; for (const [n, l] of [['auto0', 'rwbsk'], ['auto1', 'tgw'], ['auto2', 'wbo'], ['auto3', 'orcy']]) for (const c of l) { MODELS[n + c] = [{ n, tint: PAINTC[c] }, n === 'auto3' ? 1.9 : 2.3, 2]; CARS.push(n + c); } const TOWN = ['taxi', 'taxi', 'taxi', 'taxi', ...CARS], VILLAGE = CARS.filter((c) => /[13][^y]$/.test(c));
Object.assign(MODELS, railModels); const cache = {};
const geoOf = (n) => cache[n] ||= (() => { const [b, , , extra] = MODELS[n], k = new Kit(); if (typeof b !== 'function') { extra?.(k); return fuse([b], k); } b(k); return k.geo(); })();

export class Dressing {
  constructor(world, ents, fx, scene, theme) {
    this.w = world; this.en = ents; this.fx = fx; this.theme = theme; this.group = new THREE.Group(); scene.add(this.group); this.items = []; this.grid = new Map(); this.hulks = []; this.spans = []; this.anim = new Set(); this.bat = {};
    let s = world.map.def.seed * 7919 + 17; this.r = () => (s = (s * 16807) % 2147483647) / 2147483647; this.occ = new Uint8Array(N * N); for (const b of world.map.neutral) { const { w, h } = BUILDINGS[b.t]; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) this.occ[(b.cz + z) * N + b.cx + x] = 1; }
    this.steam = []; for (const b of world.map.bridges || []) { const n = `bridge ${b.kind} ${b.len} ${b.w} ${b.h}`; MODELS[n] ||= [(k) => bridgeModel[b.kind](k, b), b.len / 2, 0]; this.put(n, b.x, b.z, Math.atan2(b.ux, b.uz), 1, { y: 0 }); } if (world.map.own?.line) layLine(this, world.map.own.line);
    if (world.map.city) { this.streets(); this.wires(); } else { this.poles(); if (fx.lamps?.night >= 1 || fx.lamps?.turns) this.village(); if (world.map.arid) this.oasis(); else { this.yards(); this.fields(); } this.roadside(); this.wires(); this.ruts(); }
  }
  cell(x, z) { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return i < 2 || j < 2 || i > N - 3 || j > N - 3 ? -1 : j * N + i; }
  road(x, z) { const i = Math.round((x + HALF) / 2), j = Math.round((z + HALF) / 2); return this.w.map.road[Math.max(0, Math.min(HN - 1, j)) * HN + Math.max(0, Math.min(HN - 1, i))]; }
  inBase(x, z, k = 1) { return this.w.map.starts.some((p) => Math.hypot(x - p.x, z - p.z) < 44 * k) || this.w.map.nodes.some((p) => Math.hypot(x - p.x, z - p.z) < 11); }
  free(x, z, rd = .12) { const c = this.cell(x, z), m = this.w.map; return c >= 0 && !m.block[c] && !this.occ[c] && this.road(x, z) < rd && heightAt(m.H, x, z) > 1.0 && !(m.bridges || []).some((b) => { const [a, s] = onBridge(b, x, z); return Math.abs(a) < b.len / 2 + 1 && Math.abs(s) < b.w / 2 + 3; }); }
  put(n, x, z, ry, s = 1, o = {}) { const [, r, f] = MODELS[n], H = this.w.map.H, it = { n, x, z, y: heightAt(H, x, z), ry, s, r: r * s, f, d: this.r() * .3, t: 0, ...o }; if (n[0] === 'f' || n === 'picket') { const dx = Math.cos(ry) * 2, dz = -Math.sin(ry) * 2; it.tl = Math.atan2(heightAt(H, x + dx, z + dz) - heightAt(H, x - dx, z - dz), 4); } this.items.push(it); const k = ((x + HALF) >> 3) * 1000 + ((z + HALF) >> 3); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(it); return it; }
  // telegraph poles follow the roads at a steady distance, linked by wires
  poles() {
    const all = []; for (const pts of this.w.map.roadLines) {
      let d = 0, last = null, chain = []; const side = this.r() < .5 ? 1 : -1; for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i - 1], b = pts[i + 1]; d += Math.hypot(pts[i].x - a.x, pts[i].z - a.z); if (d < 21) continue; const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, x = pts[i].x + dz * 6.4 * side, z = pts[i].z - dx * 6.4 * side;
        if (!this.free(x, z) || this.inBase(x, z, .95) || all.some((p) => !chain.includes(p) && Math.hypot(p.x - x, p.z - z) < 17)) { if (d > 30) { last = null; chain = []; } continue; } d = 0; const it = this.put('pole', x, z, Math.atan2(dx, dz) + (this.r() - .5) * .1, 1, { lean: (this.r() - .5) * .09 }); all.push(it); chain.push(it); if (last && Math.hypot(last.x - x, last.z - z) < 34) this.spans.push([last, it]); last = it;
      }
    }
  }
  edge(cx, cz, vert, kind) { // one fence section on a cell edge
    const k = (vert ? 'v' : 'h') + cx + '_' + cz; if ((this.edges ||= new Set()).has(k)) return; const x = cx * CELL - HALF + (vert ? 0 : 2), z = cz * CELL - HALF + (vert ? 2 : 0); if (!this.free(x + (vert ? .5 : 0), z + (vert ? 0 : .5)) || !this.free(x - (vert ? .5 : 0), z - (vert ? 0 : .5)) || this.inBase(x, z)) return; this.edges.add(k); this.put(kind === 'fmud' ? this.r() < .2 ? 'fmudB' : 'fmud' : kind === 'picket' ? 'picket' : this.r() < .16 ? 'fenceB' : 'fence', x, z, vert ? Math.PI / 2 : this.r() < .5 ? 0 : Math.PI);
  }
  rect(x0, z0, x1, z1, kind, keep) { for (let x = x0; x < x1; x++) { if (this.r() < keep) this.edge(x, z0, false, kind); if (this.r() < keep) this.edge(x, z1, false, kind); } for (let z = z0; z < z1; z++) { if (this.r() < keep) this.edge(x0, z, true, kind); if (this.r() < keep) this.edge(x1, z, true, kind); } }
  // lamps along the village street, and light from the windows on the ground in front of the houses
  village() {
    const m = this.w.map, L = this.fx.lamps, at = []; for (const v of [m.village, ...m.hamlets]) for (const l of m.roadLines) { let run = 9, side = 1; for (let i = 1; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z); run += d; if (run < 21 || Math.hypot(a.x - v.x, a.z - v.z) > (v.r || 26) + 14) continue; const nx = (b.z - a.z) / d * side, nz = -(b.x - a.x) / d * side; for (const k of [5.4, 6.4, 7.6]) { const x = a.x + nx * k, z = a.z + nz * k; if (!this.free(x, z, .3) || at.some((q) => Math.hypot(q.x - x, q.z - z) < 17)) continue; at.push(this.put('lamp', x, z, Math.atan2(-nx, -nz), 1)); run = 0; side = -side; break; } } }
    L.street = at; L.fronts = []; for (const b of this.w.blds) if (b.d.neutral && b.type !== 'oil' && b.type !== 'barn' && b.id % 4) for (const s of [1, -1]) L.fronts.push({ b, x: b.x + (b.id * 37 % 5 - 2), z: b.z + s * (b.d.h * 2 + 1.4), c: [[.42, .27, .14], [.36, .27, .17], [.42, .24, .12]][b.id % 3] });
  }
  // the same for mud houses: broken garden walls, jars, wells and a car now and then; and the tents of people who are only passing through
  oasis() {
    const m = this.w.map, near = (n, x, z, a, d, s) => { for (let t = 0; t < 9; t++) { const px = x + Math.cos(a + t * .8) * d, pz = z + Math.sin(a + t * .8) * d; if (this.free(px, pz)) return this.put(n, px, pz, this.r() * 6.28, s); } };
    for (const b of m.neutral) { if (b.t === 'oil') continue; const { w, h } = BUILDINGS[b.t], x = (b.cx + w / 2) * CELL - HALF, z = (b.cz + h / 2) * CELL - HALF; if (b.t === 'fort' || b.t === 'han') { for (let i = 0; i < 5; i++) near('jars', x, z, this.r() * 6, 9 + this.r() * 3, 1.1); near('well', x, z, 2, 11, 1); continue; }
      if (this.r() < .7) this.rect(b.cx - 1, b.cz - 1, b.cx + w + 1, b.cz + h + 2, 'fmud', .5); near('jars', x, z, this.r() * 6, 4.6 + w, 1); if (this.r() < .5) near('jars', x, z, this.r() * 6, 6 + w, .9); if (this.r() < .22) near('well', x, z, 4, 6 + w, 1); if (this.r() < .22) near(VILLAGE[this.r() * VILLAGE.length | 0], x, z, 3, 8 + w, 1.05); }
    for (const p of [...m.hamlets, ...m.oils || []]) for (let i = 0, n = 0; i < 30 && n < 3; i++) { const a = this.r() * 6.28, d = 14 + this.r() * 20, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (![[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, -3], [3, -3], [-3, 3]].every(([i, j]) => this.free(x + i, z + j) && Math.abs(heightAt(m.H, x + i, z + j) - heightAt(m.H, x, z)) < .5) || this.inBase(x, z) || this.items.some((t) => Math.hypot(t.x - x, t.z - z) < 7)) continue; this.put('btent', x, z, .5 + (this.r() - .5) * 1.4, 1.05); near('jars', x, z, this.r() * 6, 5.5, .9); n++; }
  }
  yards() {
    for (const b of this.w.map.neutral) {
      const x = b.cx * CELL - HALF, z = b.cz * CELL - HALF, near = (n, a, d, s) => { for (let t = 0; t < 8; t++) { const px = x + 5 + Math.cos(a + t) * d, pz = z + 4 + Math.sin(a + t) * d; if (this.free(px, pz)) { this.put(n, px, pz, this.r() * 6.28, s); return; } } };
      if (/^(oil|halt|shop|wtower|t34)$/.test(b.t)) continue; if (b.t === 'church') { // graveyard on the first free side
        for (const [ox, oz] of [[-10, 0], [14, 0], [0, 14], [0, -10]]) { let n = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = x + ox + i * 2.5 + (this.r() - .5) * .5, pz = z + oz + j * 2.9 + (this.r() - .5) * .5; if (this.free(px, pz) && this.r() < .85) { this.put(this.r() < .55 ? 'cross' : 'grave', px, pz, (this.r() - .5) * .3, .85 + this.r() * .3, { lean: (this.r() - .5) * .22 }); n++; } } if (n > 7) break; }
        this.rect(b.cx - 3, b.cz - 3, b.cx + 6, b.cz + 6, 'picket', .7); continue; }
      const w = b.t === 'house' || b.t === 'dacha' ? 2 : 3; this.rect(b.cx - 2, b.cz - 1, b.cx + w + 1, b.cz + 4, b.t === 'barn' ? 'fence' : 'picket', .72);
      if (b.t === 'barn') { for (let i = 0; i < 4; i++) near('bale', this.r() * 6, 9 + this.r() * 3, 1); near('stackH', 2, 11, .9 + this.r() * .3); if (this.r() < .45) near('tractor', -4, 10, 1.1); } else { near('logs', 1, 8, 1); if (this.r() < .4) near('well', 4, 9, 1); if (this.r() < .35) near(VILLAGE[this.r() * VILLAGE.length | 0], 3, 10, 1.05); }
    }
  }
  // street furniture: lamps, signals at the junctions, parked and burnt cars along the kerb, what people left on the pavement
  streets() {
    const L = this.fx.lamps; if (L) { L.fronts = []; for (const b of this.w.blds) if (b.d.neutral && b.type !== 'oil' && b.type !== 'church') { const s = b.face === 2 ? -1 : 1, d = b.d.h * 2 + 1.6; if (b.id % 4) L.fronts.push({ b, x: b.x + ((b.id * 37) % 5 - 2), z: b.z + s * d, c: [[1, .66, .34], [1, .74, .46], [.62, .86, 1], [1, .58, .28]][(b.id * 13) & 3] }); } }
    const m = this.w.map, r = this.r, on = (x, z) => this.road(x, z) > .5, open = (x, z) => { const c = this.cell(x, z); return c >= 0 && !m.block[c] && !this.occ[c]; }, far = (x, z) => !m.starts.some((s) => Math.hypot(s.x - x, s.z - z) < 54) && !m.nodes.some((s) => Math.hypot(s.x - x, s.z - z) < 16);
    for (const p of m.props) { const y = Math.round(r()) * Math.PI; this.put('cont' + p.c, p.x, p.z, y + (r() - .5) * .04, 1); if (p.up) this.put('cont' + (p.c + 2) % 5, p.x + (r() - .5) * .3, p.z + (r() - .5) * .3, y + (r() - .5) * .06, 1, { lift: 2.62 }); }
    const A = [-216, -144, -72, 0, 72, 144, 216], Q = [-252, -196, -140, -84, -28, 28, 84, 140, 196, 252], cross = (v, l) => Math.min(...l.map((c) => Math.abs(v - c)));
    const walk = (fix, lines, others, vert) => { for (const c of lines) for (let t = -262; t < 262; t += 3) { const at = (o, tt = t) => vert ? [c + o, tt] : [tt, c + o]; const [mx, mz] = at(0); if (!on(mx, mz) || !far(mx, mz)) continue; const d = cross(t, others); if (d < 12.5) continue; const n = Math.round(t / 3), yaw = vert ? 0 : Math.PI / 2;
      for (const s of [-1, 1]) { const [px, pz] = at(s * 6.8), [kx, kz] = at(s * 4.75), q = r(); if (!open(px, pz)) continue; const face = yaw + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
        if ((n + (s > 0 ? 3 : 0)) % 6 === 0) this.put('lamp', px, pz, face, 1); else if (q < .035) this.put('hydrant', px, pz, r() * 6); else if (q < .085) this.put('bags', ...at(s * 7.3), r() * 6, .8 + r() * .5); else if (q < .10) this.put('news', ...at(s * 7.1), face, 1); else if (q < .115) this.put('bench', ...at(s * 7.2), face + Math.PI, 1);
        if (n % 2 === 0 && d > 15 && r() < .30) { const wreck = r() < .16; this.put(TOWN[r() * TOWN.length | 0], kx, kz, yaw + (s > 0 ? 0 : Math.PI) + (r() - .5) * (wreck ? .9 : .06), 1.05, { f: 2, d: wreck ? .62 + r() * .3 : r() * .12 }); } } } };
    walk(0, A, Q, true); walk(0, Q, A, false); if (L) L.street = this.items.filter((p) => p.n === 'lamp');
    // behind the houses: car parks, bins, heaps of rubbish
    for (let z = -224; z <= 224; z += 56) for (let x = -180; x <= 180; x += 72) { if (!far(x, z) || r() < .25 || !z && Math.abs(x) < 72) continue; const k = r(); for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { const X = x + i * 3.1 + 1, Z = z + s * 3.4; if (!open(X, Z) || !open(X, Z + s * 2) || !open(X - 1, Z) || !open(X + 1, Z)) continue; const q = r(); if (k < .7 && q < .5) this.put(CARS[r() * CARS.length | 0], X, Z, (s > 0 ? 0 : Math.PI) + (r() - .5) * .08, 1.05, { f: 2, d: r() < .12 ? .7 : r() * .15 }); else if (q > .90) this.put('bags', X, Z, r() * 6, 1.2); else if (q > .86) this.put('jersey', X, Z, r() * .4, 1); } }
    for (const a of A) for (const b of Q) { if (!on(a, b) || !far(a, b)) continue; for (const [x, z, y] of [[7, 7, Math.PI], [-7, -7, 0]]) if (open(a + x, b + z)) this.put('signal', a + x, b + z, y); if (r() < .34) this.steam.push([a + (r() - .5) * 8, b + (r() - .5) * 8]); if (r() < .16) { const y = r() < .5; for (let i = -1; i <= 1; i++) if (i || r() < .5) this.put('jersey', a + (y ? i * 3.6 : 12), b + (y ? 12 : i * 3.6), (y ? 0 : Math.PI / 2) + (r() - .5) * .2, 1); } }
    for (let i = 0; i < 26; i++) { const x = (r() - .5) * 116, z = (r() - .5) * 34; if (Math.abs(Math.abs(z) - 11) < 1.6 && this.free(x, z)) this.put('bench', x, z > 0 ? 11.5 : -11.5, z > 0 ? 0 : Math.PI); }
  }
  fields() { // fenced meadows with rows of bales, away from roads and bases
    const m = this.w.map; let n = 0; for (let t = 0; t < 900 && n < 9; t++) { const w = 7 + this.r() * 6 | 0, h = 6 + this.r() * 5 | 0, cx = 4 + this.r() * (N - w - 8) | 0, cz = 4 + this.r() * (N - h - 8) | 0; let bad = 0; for (let z = cz; z < cz + h; z++) for (let x = cx; x < cx + w; x++) { const i = z * N + x; if (m.block[i] || m.roadCell[i] || this.occ[i] || m.nobuild[i]) bad++; } if (bad > w * h * .07) continue; const X = (cx + w / 2) * CELL - HALF, Z = (cz + h / 2) * CELL - HALF; if (this.inBase(X, Z, 1.5) || (this.fl ||= []).some((f) => Math.hypot(f[0] - X, f[1] - Z) < 52)) continue; this.fl.push([X, Z]); n++; this.rect(cx, cz, cx + w, cz + h, 'fence', .8); if (n % 3 === 0) continue;
      for (let j = 1; j < h; j += 3) for (let i = 1; i < w; i += 2) { const px = (cx + i + this.r() * .8) * CELL - HALF, pz = (cz + j + this.r() * .8) * CELL - HALF; if (this.r() < .6 && this.free(px, pz)) this.put('bale', px, pz, 1.57 * (this.r() < .8 ? 0 : 1) + (this.r() - .5) * .5, .95 + this.r() * .12); } }
  }
  roadside() {
    const L = this.w.map.roadLines, off = (p, a, b, k) => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [p.x + (b.z - a.z) / l * k, p.z - (b.x - a.x) / l * k, Math.atan2(b.x - a.x, b.z - a.z)]; };
    L.forEach((pts, n) => { if (pts.length < 14) return;
      if (n < 8) { const i = pts.length - 5 - (this.r() * 4 | 0), [x, z, a] = off(pts[i], pts[i - 1], pts[i + 1], 5.2); if (this.free(x, z)) this.put('sign', x, z, a + 1.4); }
      if (n % 2 === 0) { const i = pts.length * (.35 + this.r() * .3) | 0; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const j = Math.min(pts.length - 2, i + k), [x, z] = off(pts[j], pts[j - 1], pts[j + 1], s * (5.6 + (k & 1) * 1.8)); if (this.free(x, z) && !this.inBase(x, z)) this.put('trap', x, z, this.r() * 6, .95 + this.r() * .15); } }
      if (n % 3 === 1) { const i = pts.length * (.25 + this.r() * .5) | 0, [x, z, a] = off(pts[i], pts[i - 1], pts[i + 1], (this.r() < .5 ? -1 : 1) * 5.6); if (this.free(x, z) && !this.inBase(x, z)) this.put(VILLAGE[n * 3 % VILLAGE.length], x, z, a + (this.r() - .5) * 1.4, 1.05, n % 5 % 3 ? {} : { d: .5 + this.r() * .3 }); }
    });
    // burnt-out vehicles at the forest edge, where nothing drives
    const m = this.w.map, c = []; for (let z = 3; z < N - 3; z++) for (let x = 3; x < N - 3; x++) { const i = z * N + x; if (m.block[i] === 2 && [1, -1, N, -N].some((d) => !m.block[i + d])) { const X = (x + .5) * CELL - HALF, Z = (z + .5) * CELL - HALF; if (!this.inBase(X, Z, 1.1) && !m.trees.some((t) => Math.hypot(t.x - X, t.z - Z) < 1.7)) c.push([X, Z]); } }
    const K = [['tank', 1], ['truck', 1], ['ifv', 0], ['jeep', 1], ['truck', 0], ['tank', 0], ['ifv', 1]]; for (let n = 0, t = 0; n < 9 && t < 200 && c.length; t++) { const [x, z] = c[this.r() * c.length | 0]; if (this.hulks.some((h) => Math.hypot(h.x - x, h.z - z) < 50)) continue; const [type, f] = K[n % K.length], H = m.H, M = new THREE.Matrix4(), nr = new THREE.Vector3(heightAt(H, x - 2, z) - heightAt(H, x + 2, z), 4, heightAt(H, x, z - 2) - heightAt(H, x, z + 2)).normalize(); q.setFromUnitVectors(Y, nr).multiply(q2.setFromAxisAngle(Y, this.r() * 6.28)); M.compose(v.set(x, heightAt(H, x, z) - .22, z), q, one.set(1, 1, 1)); this.hulks.push({ type, f, x, z, M, tur: this.r() * 6 }); this.near(x, z, 3, (p) => { p.gone = 1; }); n++; }
  }
  wires() {
    const S = 7; this.wp = new Float32Array(this.spans.length * 2 * S * 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.wp, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const m = keepAlpha(new THREE.LineBasicMaterial({ color: 0x0b0c0c, transparent: true, opacity: .62, depthWrite: false })); patch(m, { key: 'wire', blend: 1 }); this.wm = new THREE.LineSegments(g, m); this.wm.frustumCulled = false; this.wm.layers.set(1); this.group.add(this.wm);
    this.spans.forEach((_, i) => this.span(i));
  }
  span(i, gone) {
    const S = 7, [a, b, c] = this.spans[i], o = i * 2 * S * 6, P = this.wp; if (gone || a.t || b.t || a.gone || b.gone) { P.fill(-999, o, o + 2 * S * 6); this.wm.geometry.attributes.position.needsUpdate = true; return; }
    WX.forEach((wx, w) => { const e = c ? (p) => [p.x, p.y + c[w][1], p.z + c[w][0]] /* the wires over a railway */ : (p) => [p.x + Math.cos(p.ry) * wx, p.y + ARM + .2, p.z - Math.sin(p.ry) * wx], A = e(a), B = e(b), sag = Math.hypot(A[0] - B[0], A[2] - B[2]) * (c ? w * .02 : .035), at = (k, d) => { const y = A[1] + (B[1] - A[1]) * k - sag * 4 * k * (1 - k); P[d] = A[0] + (B[0] - A[0]) * k; P[d + 1] = y; P[d + 2] = A[2] + (B[2] - A[2]) * k; }; for (let s = 0; s < S; s++) { at(s / S, o + (w * S + s) * 6); at((s + 1) / S, o + (w * S + s) * 6 + 3); } }); this.wm.geometry.attributes.position.needsUpdate = true;
  }
  ruts() { // years of lorries: two worn lines along every road
    for (const pts of this.w.map.roadLines) for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; for (let k = 0; k < 2; k++) for (const s of [-1, 1]) { const o = s * 1.15 + (this.r() - .5) * .1, f = k * .5; this.fx.stamp(pts[i].x + (b.x - pts[i].x) * f + dz / l * o, pts[i].z + (b.z - pts[i].z) * f - dx / l * o, Math.atan2(dx, dz), .75, 2.6, .2, .30 + this.r() * .14); } if (this.fx.stamps.length > 1500) while (this.fx.stamps.length) this.fx.flushStamps(); }
    while (this.fx.stamps.length) this.fx.flushStamps();
  }
  near(x, z, r, f) { for (let i = (x + HALF - r - 2) >> 3; i <= (x + HALF + r + 2) >> 3; i++) for (let j = (z + HALF - r - 2) >> 3; j <= (z + HALF + r + 2) >> 3; j++) for (const p of this.grid.get(i * 1000 + j) || []) if (!p.gone && !p.t && Math.hypot(p.x - x, p.z - z) < r + p.r) f(p); }
  // knocked over: the kept landscape lets go of it, it falls live, then it lies there for good
  fell(p, a) { if (!p.f || p.t) return; p.t = .001; p.dir = a; const wire = p.n === 'pole'; this.en.plate.change(wire ? this.reach(p) : this.box(p), () => { p.live = 1; if (wire) this.cut(p); }, () => this.anim.add(p)); }
  box(p) { return rectOf(p.x, p.z, p.r + 1.2, p.r + 1.2, p.y, p.y + (p.lift || 0) + (p.n === 'pole' || p.n === 'lamp' || p.n === 'signal' ? 9 : 3.5)); }
  // a telegraph pole takes its wires along
  reach(p) { let r = this.box(p); for (const s of this.spans) if (s.includes(p)) for (const e of s) { const b = this.box(e); r = [Math.min(r[0], b[0]), Math.min(r[1], b[1]), Math.max(r[2], b[2]), Math.max(r[3], b[3])]; } return r; }
  cut(p) { this.spans.forEach((s, i) => { if (s.includes(p)) this.span(i, s.includes(p)); }); }
  blast(x, z, r) { this.near(x, z, r, (p) => this.fell(p, Math.atan2(p.x - x, p.z - z))); }
  clear(b) { const q = b.d.bed ? 4 : 1.6, hw = b.d.w * 2 + q, hh = b.d.h * 2 + q; for (const p of this.items) if (!p.gone && Math.abs(p.x - b.x) < hw + p.r * .4 && Math.abs(p.z - b.z) < hh + p.r * .4) { if (this.ready) this.en.plate.change(p.n === 'pole' ? this.reach(p) : this.box(p), () => { p.gone = 1; if (p.n === 'pole') this.cut(p); }); else { p.gone = 1; if (p.n === 'pole') this.cut(p); } } }
  update(dt) {
    for (const s of this.steam) if (Math.random() < dt * 5 && this.en.inView(s[0], s[1], 4)) this.fx.p(0, s[0] + Math.random() * .4, heightAt(this.w.map.H, s[0], s[1]) + .1, s[1] + Math.random() * .4, 0, 1.6 + Math.random(), 0, 2.6 + Math.random() * 1.6, .35, 1.9 + Math.random(), [.62, .64, .66], .20);
    for (const u of this.w.units) if (u.moving && !u.d.alt && !u.inside && u.d.cls !== 'inf') this.near(u.x, u.z, u.r * .8, (p) => this.fell(p, u.hd));
    this.ready = true; const E = this.en; for (const p of this.anim) { p.t = Math.min(1, p.t + dt * (p.n === 'pole' ? .75 : 2.2)); if (p.t >= 1 && !p.end) { p.end = 1; E.plate.change(this.box(p), () => { p.live = 0; p.M = null; }, () => this.anim.delete(p)); } if (E.inView(p.x, p.z, 16)) this.batch(p, 0).add(this.pose(p, m4), p.d, 1, 12, 0, E.neutral); }
    for (const n in this.bat) if (!this.bat[n].still) this.bat[n].flush();
  }
  batch(p, still) { return this.bat[p.n + (still ? '#' : '')] ||= new Batch(geoOf(p.n), this.en.mats[0].b, false, this.group, still); }
  pose(p, M) { q.setFromAxisAngle(Y, p.ry); if (p.tl) q.multiply(q2.setFromAxisAngle(ax.set(0, 0, 1), p.tl)); if (p.lean) q.multiply(q2.setFromAxisAngle(ax.set(.6, 0, .8), p.lean)); one.set(p.s, p.s, p.s); let y = p.y + (p.lift || 0); if (p.t) { const k = p.t * p.t; if (p.f === 1) { q.premultiply(q2.setFromAxisAngle(ax.set(Math.cos(p.dir), 0, -Math.sin(p.dir)), k * 1.5)); y += .08 * k; } else { one.y *= 1 - k * .72; one.x *= 1 + k * .3; one.z *= 1 + k * .3; } } return M.compose(v.set(p.x, y, p.z), q, one); }
  // everything of a region that stands still, handed over when its tiles are drawn (see plate.js)
  still(test) {
    const E = this.en; for (const h of this.hulks) if (test(sx(h.x, h.z), sy(h.x, h.M.elements[13], h.z), 6)) { const m = model(h.type, h.f); m.parts.forEach((p, i) => { if (p.load || p.spin === 'rotor') return; E.batch(h.type, h.f, i, false, 1).add(p.pivot ? E.partM(h, p, p.spin === 'tur' ? h.tur : 0, m4) : h.M, .97, 0, 0, 0, E.neutral); }); }
    for (const p of this.items) { if (p.gone || p.live) continue; if (p.X === undefined) { p.X = sx(p.x, p.z); p.Y = sy(p.x, p.y, p.z); } if (test(p.X, p.Y, p.r + 8)) this.batch(p, 1).add(p.M ||= this.pose(p, new THREE.Matrix4()), p.d, 1, 12, 0, E.neutral); }
    for (const n in this.bat) if (this.bat[n].still) this.bat[n].flush();
  }
}
