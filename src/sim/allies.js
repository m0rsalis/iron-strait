// Landscapes for two against two, 576 m across: partners camp next to each other behind one line that both of them can hold. Seats 0 and 2 are in the west, 1 and 3 in the east.
// What the places are called and who fights there: docs/story.md.
import { hyp, sin } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, cliff, pour, chain } from './lay.js';
import { flora } from './turkey.js';
const P = (x, z) => ({ x, z }), back = (l) => l.map((p) => P(-p.x, -p.z)), west = (x, z) => x < 0 ? [x, z] : [-x, -z];
// the routes of the west and, turned round, those of the east
const roads = () => { const all = []; return [all, (...l) => { const t = chain(...back(l)); chain(...l).forEach((r, i) => all.push(r, t[i])); }]; };

// Two wooded walls of rock from edge to edge, each with three gates. Behind either wall lies a valley with room for two bases, between them a village on open ground.
export function dreitannen(S) {
  const { even, fine } = noises(S), line = (z) => -112 + 11 * sin(z / 39), GATE = [[-142, 15], [6, 18], [146, 15]];
  // metres inside the rock of the wall on this side
  const deep = (x, z) => { const [X, Z] = west(x, z); if (X < -170 || X > -40) return -60; let d = 15 + even(x, z, 34, 3) * 18 + fine(x, z, 10) * 5 - Math.abs(X - line(Z)); for (const [g, w] of GATE) d = Math.min(d, Math.abs(Z - g) - w + fine(x, z, 12) * 4); return d; };
  const RISE = [[-34, -92, 34], [-22, 128, 26]], rise = (x, z) => { let k = 0; for (const [a, b, r] of RISE) for (const s of [1, -1]) k = Math.max(k, smooth(r * 1.15, r * .1, hyp(x - a * s, z - b * s) + even(x, z, 30, 5) * 22)); return k; }; // wooded rises in front of the gates
  // nothing grows in the gates and in front of the guns that watch them, and the village has its fields
  const bare = (x, z) => { const [X, Z] = west(x, z); return X > -176 && X < -62 && GATE.some(([g, w]) => Math.abs(Z - g) < w + 14 + fine(x, z, 14) * 12) || hyp(x, z * .8) < 62 + even(x, z, 24, 6) * 60; };
  const wood = (x, z) => { if (bare(x, z)) return 0; const d = deep(x, z), n = even(x, z, 30, 9), a = Math.max(Math.abs(x), Math.abs(z)); return d > 12 ? n > -.03 ? 1 : 0 : d > -2 ? 0 : d > -13 && n > .0 || rise(x, z) > .4 && n > -.03 || n > .06 || a > 228 && n > -.005 ? 1 : 0; };
  return {
    seats: 4, base: 50, high: 1, twins: 1, starts: [[-214, -60], [214, 60], [-214, 60], [214, -60]], folk: [16, 10], village: { x: 0, z: 0, r: 24 },
    nodes: [[-184, -134, 36000], [-184, 134, 36000], [-160, 6, 28000], [-20, -190, 32000], [-52, 74, 28000]], oils: [[-58, -34], [-232, -170]], hamlets: [[-46, 186]], wood, deep,
    posts: [[0, 'bunker', -134, -158], [0, 'atgun', -134, -10], [2, 'bunker', -134, 22], [2, 'atgun', -134, 158]],
    height: (x, z, calm) => { const d = deep(x, z); let h = 3.6 + smooth(120, 20, Math.abs(x)) * 2.4 + rise(x, z) * 6 * (1 - calm) + (even(x, z, 30, 20) * 4.5 + fine(x, z, 8) * .8) * (1 - calm) * smooth(1, -9, d); if (d > 0) h += cliff(d, 13 + even(x, z, 40, 40) * 12); return h; },
    shut: (x, z) => deep(x, z) > -4, bridges: [],
    routes: (s, h, n) => { const [all, add] = roads(), G = GATE.map(([z]) => P(line(z), z)); add(s[0], P(-160, 6), G[1], P(-40, 8), P(0, 0)); add(s[2], P(-160, 6)); add(s[0], n[0], G[0], n[6]); add(s[2], n[2], G[2], h[0]); add(n[6], h[1]); add(P(-40, 8), n[8], h[0]); add(P(0, 0), P(12, -96), n[6]); return all; },
    town: ({ close }) => { close('church', -12, -14, 7); close('inn', 14, -20, 7); for (const [t, a, b] of [['house', -28, 14], ['house2', -30, -24], ['house', 4, -38], ['house2', -14, 32], ['barn', -50, 172], ['house', -34, 200], ['house2', -62, 196], ['barn', -84, 34]]) close(t, a, b, 8); },
  };
}

// Two tables of pale rock, one at either end, and a basin of dust between them. Three ramps lead up to each table, and both partners camp on top of it.
export function akkaya(S) {
  const { even, fine } = noises(S), TOP = 13, LOW = 2.2, RAMP = [[-150, 12], [-2, 14], [138, 12]], rim = (x, z) => -118 + 12 * sin(west(x, z)[1] / 33) + even(x, z, 36, 3) * 26 + fine(x, z, 10) * 5;
  const deep = (x, z) => { const [X, Z] = west(x, z); return rim(x, z) - X; }, ramp = (x, z) => { const Z = west(x, z)[1]; let k = 0; for (const [g, w] of RAMP) k = Math.max(k, smooth(w + 4, w - 1, Math.abs(Z - g))); return k; };
  const MESA = [[-52, -104, 17], [-40, 96, 15], [-14, -54, 9]], mesa = (x, z) => { let d = -99; for (const [a, b, r] of MESA) for (const s of [1, -1]) { const e = hyp(x - a * s, z - b * s); if (e < r + 24) d = Math.max(d, r - e + even(x, z, 20, 9) * 22); } return d; }; // table rocks that stand about in the basin
  const bed = (x, z) => Math.abs(x - 26 * sin(z / 46)), water = (x, z) => smooth(5, 2.4, bed(x, z) + fine(x, z, 9) * 3), rock = (x, z) => { const d = deep(x, z); return mesa(x, z) > -1 || d > -1 && d < 11 && ramp(x, z) < .3 ? 3 : 0; }, green = (x, z) => Math.max(smooth(18, 6, bed(x, z)) * .8, .3 + even(x, z, 38, 14) * 1.1);
  return {
    seats: 4, base: 50, arid: 1, twins: 1, starts: [[-214, -60], [214, 60], [-214, 60], [214, -60]], village: { x: 0, z: 0, r: 22 },
    nodes: [[-186, -134, 36000], [-186, 134, 36000], [-160, 0, 28000], [-36, -188, 32000], [-70, 44, 28000]], oils: [[-74, -44], [-232, 170]], hamlets: [[-34, 186]], posts: [[0, 'bunker', -146, -166], [0, 'atgun', -146, -18], [2, 'bunker', -146, 14], [2, 'atgun', -146, 154]],
    rock, green, sand: (x, z) => Math.max(0, even(x, z, 50, 60)) * .5, flora: flora(rock, green), water, ford: () => 1, deep,
    height: (x, z, calm) => {
      const d = deep(x, z), m = mesa(x, z), r = ramp(x, z), wall = smooth(0, 4, d) * .64 + smooth(6.5, 10, d) * .36, way = Math.min(1, Math.max(0, (d + 26) / 52)); let h = mix(LOW, TOP, mix(wall, way, r)) + (even(x, z, 30, 20) * 4 + fine(x, z, 8) * .8) * (1 - calm) * smooth(10, 26, Math.abs(d)) * (1 - r);
      if (m > 0) h += 8 * (smooth(0, 3.6, m) * .7 + smooth(5, 8, m) * .3); const k = water(x, z); return k > 0 ? pour(Math.max(h * .7, .36), k, 1) : Math.max(h, .36);
    },
    shut: (x, z) => { const d = deep(x, z); return mesa(x, z) > -4 || d > -5 && d < 14 && ramp(x, z) < .9; }, bridges: [],
    routes: (s, h, n) => { const [all, add] = roads(), R = RAMP.map(([z]) => [P(-158, z), P(-80, z)]); add(s[0], ...R[1], P(0, 0)); add(s[2], R[1][0]); add(s[0], R[0][0], R[0][1], n[6]); add(s[2], R[2][0], R[2][1], h[0]); add(n[6], h[1]); add(R[1][1], n[8], h[0]); return all; },
    town: ({ tryPut, close, N }) => { tryPut('han', N / 2 - 2, N / 2 - 2, 0); for (const [t, a, b] of [['mudh', -20, -18], ['mud', 14, -26], ['mudh', -28, 14], ['mud', -6, -34], ['mud', -40, -8], ['mudh', -40, 176], ['mud', -22, 198], ['mud', -54, 194]]) close(t, a, b, 6); },
  };
}
