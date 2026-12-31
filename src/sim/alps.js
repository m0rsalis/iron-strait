// The Alps: valleys between walls of rock that nothing on the ground can climb. What they are called and who fights there: docs/story.md.
import { sin } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, cliff, pour, chain } from './lay.js';

// One valley from west to east with a saddle in the middle. In the western half a ledge runs along the northern wall and a gully along the southern one,
// in the eastern half it is the other way round: turned by half a circle, the land is the same.
export function wildenjoch(S) {
  const { even, fine } = noises(S), turn = (x, z) => x < 0 ? [x, z] : [-x, -z];
  const floor = (X) => 3 + 8 * smooth(-156, -16, X), half = (x, z, X) => mix(168, 122, smooth(-170, -50, X)) + even(x, z, 44, 3) * 46 + fine(x, z, 11) * 6;
  const shelf = (X) => smooth(-158, -112, X) * smooth(-18, -62, X), dip = (X) => smooth(-116, -92, X) * smooth(-16, -44, X), brook = (X) => 7 * sin(Math.max(-288, X) / 27);
  const deep = (x, z) => { const [X, Z] = turn(x, z); return Math.abs(Z) - half(x, z, X); };
  const ford = (x, z) => { const [X] = turn(x, z); return Math.max(smooth(15, 8, Math.abs(X + 252)), smooth(13, 7, Math.abs(X + 150))); };
  const water = (x, z) => { const [X, Z] = turn(x, z); return smooth(7.5, 3.6, Math.abs(Z - brook(X)) + fine(x, z, 9) * 3) * smooth(-108, -126, X + Math.abs(Z - brook(X)) * 2); };
  const wood = (x, z) => { const [X, Z] = turn(x, z), d = deep(x, z), n = even(x, z, 30, 9); if (d > 14) return n > -.06 ? 1 : 0; if (d > -1) return 0; const g = dip(X) * smooth(-34, -28, d) * (Z > 0 ? 1 : 0); return g > .5 ? n > -.05 ? 1 : 0 : d > -20 && shelf(X) * (Z < 0 ? 1 : 0) < .1 && n > .015 ? 1 : 0; };
  return {
    seats: 4, base: 50, high: 1, starts: [[-206, -84], [206, 84], [-206, 84], [206, -84]], folk: [8, 7], alpine: 1, village: { x: 0, z: 0, r: 30 },
    nodes: [[-258, -122, 36000], [-258, 122, 36000], [-86, -108, 32000], [-26, 62, 32000]], oils: [[-128, 34]], hamlets: [[-46, -34]], wood, deep, water, ford,
    height: (x, z, calm) => {
      const [X, Z] = turn(x, z), d = deep(x, z), f = floor(X); let h = f + (even(x, z, 26, 20) * 3.2 + fine(x, z, 8) * .7) * (1 - calm) * smooth(0, -10, d);
      if (Z < 0) h += 7.5 * shelf(X) * smooth(-30.5, -25.5, d); else h -= Math.min(4.6, f - 1.6) * dip(X) * smooth(-32, -27, d) * smooth(2, -3, d);
      if (d > 0) h += cliff(d, (z < 0 ? 27 : 14) + even(x, z, 60, 40) * 20) + Math.max(0, d - 16) * (.22 + Math.max(0, even(x, z, 70, 60)) * 1.3);
      const w = smooth(12, 4, Math.abs(Z - brook(X)) + fine(x, z, 9) * 3) * smooth(-108, -122, X); if (w > 0) h = mix(h, Math.min(h, 1.0), w * .8); const k = water(x, z); return k > 0 ? pour(Math.max(h, .34), k, ford(x, z)) : w > 0 ? Math.max(h, .34) : h;
    },
    shut: (x, z) => { const [X, Z] = turn(x, z), d = deep(x, z); return d > -4 || Z < 0 && shelf(X) > .16 && Math.abs(d + 28) < 6 || Z > 0 && dip(X) > .3 && Math.abs(d + 30) < 5; },
    bridges: [{ x: -198, z: brook(-198), ux: 0, uz: 1, len: 26, w: 12, h: 3.1, kind: 'stone' }],
    routes: (s, h, n, x, v) => { const P = (a, b) => ({ x: a, z: b }), T = (l) => l.map((p) => P(-p.x, -p.z)), all = [], add = (...l) => { all.push(...chain(...l), ...chain(...T(l))); }; const C = P(0, 0), W = (X, b) => { const Z = b < 0 ? -1 : 1; let z = Z * 140; for (let i = 0; i < 6; i++) z = Z * half(X, z, X) - b; return P(X, z); }; /* so far from the foot of the wall */
      add(s[0], P(-198, -22), P(-198, 22), s[2]); add(P(-198, -22), P(-150, -26), P(-96, -8), C); add(s[2], P(-150, 60), W(-118, 16), W(-94, 15), W(-70, 15), W(-44, 15), P(-24, 84), C); add(s[0], P(-168, -118), W(-136, -13), W(-110, -13), W(-86, -13), W(-60, -13), W(-34, -16), P(-12, -76), C); add(s[0], n[0]); add(s[2], n[2]); add(P(-150, -26), P(-150, 60)); return all; },
    town: ({ both, tryPut, close, c, P, rnd, N }) => { close('church', -20, -30, 6); close('inn', 22, -34, 6); for (const [t, a, b] of [['chalet', -46, -24], ['chalet', -34, 24], ['chalet', -64, 14], ['barn', -58, -46], ['barn', 40, -20]]) close(t, a, b, 6); for (const [a, b] of [[-172, 26], [-140, -52]]) close('barn', a, b, 6); },
  };
}

// A wide bed of white gravel from north to south with a river winding in it, and three short side valleys on either bank.
export function brenada(S) {
  const { even, fine } = noises(S), river = (z) => 13 * sin(Math.max(-288, Math.min(288, z)) / 52), FORD = [84, 196], side = (z) => Math.min(Math.abs(z), Math.abs(z - 190), Math.abs(z + 190));
  const deep = (x, z) => { const a = Math.abs(x), n = even(x, z, 40, 3) * 44 + fine(x, z, 11) * 6; return Math.max(Math.min(side(z) - 66 + n + (Math.abs(z) < 95 ? 26 * smooth(134, 108, a) * smooth(74, 92, a) : 0), /* the middle valleys have neighbours on both sides: they get a narrow gate */ (a - 92 + n) * .9), a - 262 + n * .6); };
  const bed = (x, z) => smooth(54, 43, Math.abs(x) + even(x, z, 36, 12) * 26);
  const water = (x, z) => smooth(11, 5, Math.abs(x - river(z)) + fine(x, z, 10) * 5), ford = (x, z) => Math.max(...FORD.map((f) => smooth(14, 8, Math.abs(Math.abs(z) - f))));
  const ledge = (x, z) => { const [X, Z] = x > 0 ? [x, z] : [-x, -z]; return smooth(-243, -248, Z) * smooth(46, 51, X) * smooth(98, 92, X); }, ramp = (x, z) => { const [X, Z] = x > 0 ? [x, z] : [-x, -z]; return smooth(66, 70, X) * smooth(90, 86, X) * smooth(-204, -246, Z) * (Z > -250 ? 1 : 0); };
  const wood = (x, z) => { const d = deep(x, z), n = even(x, z, 28, 9); return d > 14 ? n > -.05 ? 1 : 0 : d > -1 ? 0 : d > -17 && ledge(x, z) < .1 && ramp(x, z) < .05 && Math.abs(x) > 58 && n > -.01 ? 1 : 0; };
  return {
    seats: 6, base: 50, high: 1, starts: [[-170, -190], [170, 190], [-170, 0], [170, 0], [-170, 190], [170, -190]], folk: [8, 7], alpine: 1, village: { x: 0, z: 0, r: 26 },
    nodes: [[-226, -156, 36000], [-226, 34, 36000], [-226, 224, 36000], [-228, -36, 32000], [34, -58, 32000], [-44, -228, 32000], [68, -266, 32000]], oils: [[-74, -95], [-74, 95]], hamlets: [[-64, 0]], wood, deep, water, ford, bed,
    height: (x, z, calm) => {
      const a = Math.abs(x), d = deep(x, z), b = bed(x, z); let h = 3.5 + smooth(90, 250, a) * 2.4 + (even(x, z, 26, 20) * 3 + fine(x, z, 8) * .7) * (1 - calm) * smooth(0, -10, d);
      h = mix(h, .95 + fine(x, z, 13) * 1.1 * (1 - calm), b); h = Math.max(h, mix(h, 11, ledge(x, z)), mix(h, 11, ramp(x, z))); if (d > 0) h = Math.max(h, 3.5 + smooth(90, 250, a) * 2.4 + cliff(d, (z < 0 && x < 0 || side(z) > 60 && fine(x, z, 40) > -9 && (z + 400) % 190 > 113 ? 26 : 24) + even(x, z, 60, 40) * 20) + Math.max(0, d - 16) * (.22 + Math.max(0, even(x, z, 70, 60)) * 1.3));
      const k = water(x, z); if (k > 0) h = pour(Math.max(h, .36), k, ford(x, z)); else if (b > .5) h = Math.max(h, .36); return h;
    },
    shut: (x, z) => { const l = ledge(x, z), r = ramp(x, z); return deep(x, z) > -4 && l < .9 || l > .02 && l < .98 && r < .5 || r > .1 && r < .9 && (Math.abs(x) < 72 || Math.abs(x) > 84); },
    bridges: [{ x: 0, z: 0, ux: 1, uz: 0, len: 72, w: 16, h: 3.6, kind: 'stone' }],
    routes: (s) => { const P = (a, b) => ({ x: a, z: b }), T = (l) => l.map((p) => P(-p.x, -p.z)), all = [], add = (...l) => { all.push(...chain(...l), ...chain(...T(l))); };
      add(P(-62, -276), P(-64, -190), P(-66, -95), P(-62, 0), P(-66, 95), P(-64, 190), P(-60, 276)); for (const i of [0, 2, 4]) add(s[i], P(-66, s[i].z)); add(P(-62, 0), P(-30, 0), P(0, 0)); for (const f of FORD) add(P(-64, f), P(river(f), f), P(64, f)); add(P(62, -200), P(78, -206), P(78, -248), P(68, -264)); return all; },
    town: ({ close }) => { close('church', -72, -22, 6); for (const [t, a, b] of [['inn', -76, 22], ['chalet', -88, -6], ['chalet', -84, 40], ['chalet', -68, -46], ['chalet', -92, -32], ['barn', -98, 16], ['barn', -118, -150], ['barn', -118, 48], ['barn', -118, 148]]) close(t, a, b, 7); },
  };
}
