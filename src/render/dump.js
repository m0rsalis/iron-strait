// A supply dump: pallets in rows with a lane between them, each one loaded with one kind of goods in two layers, some of them under
// tarpaulin. The trucks empty it from one end, top layer first, and leave the bare pallets behind.
import * as THREE from 'three';
import { Kit, mat } from './kit.js';
import { extra, lib } from './models.js';

const { M, rgb, jerry } = lib, ROWS = 4, COLS = 5, UP = .15; // UP: thickness of a pallet
export const ALL = ROWS * COLS * 2; // loads in a full dump
const olive = mat(0, rgb(.135, .150, .072), .85, .1), oliveD = mat(0, rgb(.082, .094, .046), .85, .1), pine = mat(9, rgb(1.35, 1.16, .84), 1), paint = mat(0, rgb(.52, .47, .30), .8), red = mat(0, rgb(.34, .045, .028), .7, .1), blue = mat(0, rgb(.055, .115, .165), .7, .1), rope = mat(6, rgb(.34, .28, .17), 1.2), net = mat(6, rgb(.150, .165, .085), 1.2);
const loose = (n) => { let s = n * 7919 + 17; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const kit = (f) => { const k = new Kit(); f(k); return k.geo(); };

const pallet = (k) => { for (const x of [-.72, 0, .72]) k.box(.12, .09, 1.36, x, 0, 0, M.woodD, { b: .01 }); for (let i = 0; i < 6; i++) k.box(1.62, .045, .18, 0, .095, -.59 + i * .236, pine, { b: .008 }); };
// one layer of goods, .9 m high, standing on y = 0
const LOADS = [
  // ammunition boxes with battens, rope handles and a painted stripe
  (k, r) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { if (j === 2 && r() < .22) continue; const x = s * .40 + (r() - .5) * .05, z = -.33 + i * .66 + (r() - .5) * .05, m = r() < .75 ? olive : oliveD; k.at(x, j * .29, z, (r() - .5) * .07, () => { k.box(.74, .275, .58, 0, 0, 0, m, { b: .025 }); for (const q of [-.25, .25]) k.box(.065, .295, .60, q, 0, 0, oliveD, { b: .01 }); k.box(.22, .09, .60, 0, .10, 0, paint, { b: .004 }); for (const q of [-1, 1]) k.box(.03, .05, .22, q * .385, .15, 0, rope, { b: .01 }); }); } },
  // drums: fuel, oil and now and then a red or a blue one
  (k, r) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = -.52 + j * .52, z = -.33 + i * .64, q = r(), m = q < .62 ? olive : q < .76 ? red : q < .88 ? blue : M.rust; k.cyl(.245, .245, .86, x, .43, z, 'y', m, 14); for (const y of [.02, .30, .58, .85]) k.cyl(.26, .26, .035, x, y, z, 'y', m, 14, 0); k.cyl(.045, .045, .03, x + .13, .875, z, 'y', M.dark, 6); } },
  // shells in crates of bare wood, the long ones of the artillery
  (k, r) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { if (j && r() < .15) continue; k.at((r() - .5) * .08, j * .43, -.46 + i * .46, (r() - .5) * .05, () => { k.box(1.58, .40, .42, 0, 0, 0, pine, { b: .02 }); for (const q of [-.6, 0, .6]) k.box(.09, .42, .44, q, -.004, 0, M.wood, { b: .01 }); for (const q of [-1, 1]) k.box(.03, .05, .2, q * .80, .22, 0, rope, { b: .01 }); }); } },
  // jerrycans, shoulder to shoulder
  (k, r) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) if (r() > .06) { jerry(k, -.57 + i * .38, .02, -.52 + j * .21); k.box(.07, .06, .07, -.57 + i * .38 + .11, .49, -.52 + j * .21, M.dark, { b: .01 }); } },
];
// a tarpaulin over the whole stack, hanging lower at the corners and tied down; h: how high the goods under it stand
const sheet = (k, h, r) => { const N = 9, W = 1.86, D = 1.62, y = (u, v) => { const a = Math.max(Math.abs(u), Math.abs(v)); return (a > .72 ? h * (1 - (a - .72) / .28 * (.80 + .12 * Math.sin(u * 9 + v * 11))) : h + .05) + Math.sin(u * 5.1 + v * 3.7) * .035 + Math.sin(u * 13 - v * 9) * .02; }, P = (i, j) => { const u = i / N * 2 - 1, v = j / N * 2 - 1, e = Math.max(Math.abs(u), Math.abs(v)) > .72 ? 1 : 1.12; return new THREE.Vector3(u * W / 2 * e, y(u, v), v * D / 2 * e); };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) k.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), net); for (const z of [-.38, .36]) { k.box(1.44, .03, .035, 0, h + .07, z, rope, { b: 0 }); } if (r() < .7) k.box(.5, .1, .34, .2, h + .06, 0, M.sand, { b: .05 }); };

const bare = LOADS.length * 2, tarp = bare + 1;
// parts: every load as lower and as upper layer (they are not stacked the same way), then the bare pallet and the two tarpaulins
extra.dump = () => ({ h: 4, parts: [...LOADS.flatMap((f, i) => [0, 1].map((u) => kit((k) => { if (u && i === 1) { k.box(1.56, .03, 1.3, 0, 0, 0, M.woodD, { b: .005 }); } k.at(0, u && i === 1 ? .03 : 0, 0, 0, () => f(k, loose(i * 2 + u + 1))); }))), kit(pallet), kit((k) => sheet(k, .92, loose(31))), kit((k) => sheet(k, 1.80, loose(32)))].map((geo) => ({ geo })) });

// where everything stands in a dump, in the order in which it is carried off: [x, z, turn, load, layer, under tarpaulin]
export function plan(id) {
  const r = loose(id + 3), q = (id * 2.4 + .3) % 3.14, c = Math.cos(q), s = Math.sin(q), l = [];
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const u = (i - (COLS - 1) / 2) * 2.12 + (r() - .5) * .26, v = (j - (ROWS - 1) / 2) * 1.74 + (j < ROWS / 2 ? -.62 : .62) + (r() - .5) * .22, at = [u * c + v * s, v * c - u * s], turn = q + (r() - .5) * .16 + (r() < .5 ? Math.PI : 0), load = [0, 0, 0, 1, 1, 2, 2, 2, 3][r() * 9 | 0], over = load !== 1 && r() < .34, when = i + r() * 1.5; for (const up of [1, 0]) l.push({ x: at[0], z: at[1], turn, load, up, over, when: when + (up ? 0 : .7), stack: i * ROWS + j }); }
  return l.sort((a, b) => a.when - b.when || b.up - a.up);
}
// calls put(part, x, z, height above the ground, turn) for all that is left when n loads are still there
export function lay(l, n, put) { if (n <= 0) return; const up = new Set(); for (let i = l.length - n; i < l.length; i++) if (l[i].up) up.add(l[i].stack); for (const [i, p] of l.entries()) { const y = UP + (p.up ? .90 : 0), left = i >= l.length - n; if (!p.up) put(bare, p.x, p.z, 0, p.turn); if (!left) continue; put(p.load * 2 + p.up, p.x, p.z, y, p.turn); if (p.over && p.up === (up.has(p.stack) ? 1 : 0)) put(tarp + p.up, p.x, p.z, UP, p.turn); } }
