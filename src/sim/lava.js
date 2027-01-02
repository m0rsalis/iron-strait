// An old lava field in Iceland, 768 m across. The bases lie on black sand to the north and south of it, three on each side. Men climb over the lava anywhere. Vehicles have three roads through it, or the sands beside it,
// which are wide, flat and a long way round. What the places are called and who fights there: docs/story.md.
import { hyp, sin } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, pour, along, chain, keep } from './lay.js';
const P = (x, z) => ({ x, z }), back = (l) => l.map((p) => P(-p.x, -p.z));
// Roads through the lava: the one in the middle, one through the farm of each side, and the one that joins them. Each is drawn once and turned round for its twin
const WAYS = [[[6, 190], [-10, 128], [10, 76], [0, 0]], [[150, 196], [134, 138], [124, 92], [120, 44], [108, -12], [124, -70], [112, -126], [134, -196]], [[0, 0], [52, 16], [120, 44]], [[120, 44], [172, 30], [222, 42], [262, 34]]];
const YARDS = [[0, 0, 66, 44], [122, 46, 38, 34]]; // ground that the lava flowed around: the power station, and a farm on either half
const CONES = [[-52, 104, 19, 10], [-84, 128, 15, 8], [-26, 78, 12, 6], [204, -84, 17, 9]]; // a row of craters: where, how wide, how high
const PATCH = [[306, 96, 30, 20], [318, -118, 24, 30], [-44, 206, 30, 14]]; // lava that came further than the rest

export function kaldahraun(S) {
  const { even, fine } = noises(S), W = WAYS.flatMap((l) => l.slice(1).map((q, i) => [l[i], q]));
  // metres from the edge of the lava, less than 0 on it
  const firm = keep((x, z) => {
    const n = even(x, z, 40, 3) * 74 + fine(x, z, 13) * 8, far = even(x, z, 74, 23) * 90, oval = (a, b, r, q) => (1 - hyp((x - a) / r, (z - b) / q)) * Math.min(r, q); let d = -((1 - Math.sqrt(hyp((x / 238) * (x / 238), (z / 158) * (z / 158)))) * 158) + n + far; for (const [a, b, r, q] of PATCH) for (const s of [1, -1]) if (hyp(x - a * s, z - b * s) < 60) d = Math.min(d, -oval(a * s, b * s, r, q) + n * .6);
    for (const [a, b, r, q] of YARDS) for (const s of [1, -1]) if (hyp(x - a * s, z - b * s) < 90) d = Math.max(d, oval(a * s, b * s, r, q) + n * .14);
    for (const [p, q] of W) for (const s of [1, -1]) { const X = x * s, Z = z * s; if (X < Math.min(p[0], q[0]) - 30 || X > Math.max(p[0], q[0]) + 30 || Z < Math.min(p[1], q[1]) - 30 || Z > Math.max(p[1], q[1]) + 30) continue; d = Math.max(d, 13 + fine(x, z, 10) * 5 - along(p, q, X, Z)[1]); }
    return d;
  });
  const cone = (x, z) => { let h = 0; for (const [a, b, r, up] of CONES) for (const s of [1, -1]) { const d = hyp(x - a * s, z - b * s); if (d < r + 4) { const e = d + fine(x, z, 7) * 4; h = Math.max(h, up * (smooth(r, r * .30, e) - .62 * smooth(r * .30, 0, e))); } } return h; };
  // A river from the glacier on either side, in many shallow arms that part and meet. It can be waded everywhere
  const water = (x, z) => { const a = Math.abs(x); if (a < 262) return 0; const s = x > 0 ? 1 : -1, v = z * s, f = even(x, z, 30, 12) * 16, g = smooth(-26, 0, firm(x, z) - 20); let k = 0; for (const [m, w, l, o] of [[322, 15, 47, 0], [326, 19, 61, 2.1], [338, 13, 38, 4]]) k = Math.max(k, smooth(6.2, 3.4, Math.abs(a - m - w * sin(v / l + o) - f))); return k * g; };
  const sand = (x, z) => smooth(-4, 2, firm(x, z)) * smooth(-.10, .10, even(x, z, 54, 60) + smooth(210, 300, Math.abs(x)) * .32 + smooth(30, 8, firm(x, z)) * .3 + .02);
  return {
    seats: 6, base: 50, twins: 1, starts: [[-192, 290], [192, -290], [0, 306], [0, -306], [192, 290], [-192, -290]], village: { x: 0, z: 0, r: 34, h: 2.4 }, tint: 'lava', soft: (x, z) => smooth(2, -4, firm(x, z)), cone, coal: sand, firm, water, ford: () => 1, bed: 1, wood: () => 0,
    nodes: [[-252, 250, 36000], [252, 250, 36000], [-54, 344, 36000], [-132, 334, 32000], [132, 334, 32000], [66, 232, 30000], [136, 62, 28000], [300, 40, 30000], [-296, 150, 30000]], oils: [[-96, 236], [284, -10], [-330, 300]], hamlets: [[122, 40]], vents: [[-70, 30], [-62, -44], [44, -52], [82, -22], [150, -44], [-30, 112]],
    height: (x, z, calm) => {
      const d = firm(x, z), k = water(x, z), c = cone(x, z); let h = 2.2 + (even(x, z, 60, 20) * 3.4 + fine(x, z, 10) * .5) * (1 - calm) * smooth(-4, 20, d) * smooth(300, 250, Math.abs(x));
      if (d < 0) h += smooth(0, -5, d) * (1.5 + even(x, z, 26, 31) * 3.6 + Math.abs(fine(x, z, 9)) * 2.6 + fine(x, z, 5) * 1.1); if (c > 0) h += c; const low = smooth(268, 296, Math.abs(x)) * smooth(4, 24, d) * (1 - calm); /* the plain that the river has laid down is level */ h = mix(h, 1.02 + fine(x, z, 9) * .22, low * .9); return k > 0 ? pour(Math.max(mix(h, .8, .5), .36), k, 1) : Math.max(h, .5);
    },
    shut: (x, z) => firm(x, z) < 6, men: (x, z) => firm(x, z) < 0 || cone(x, z) > 1, solid: (x, z) => cone(x, z) > 1, foot: (x, z) => firm(x, z) < 1 && cone(x, z) <= 1, bridges: [],
    routes: (s, h, n) => {
      const all = [], add = (...l) => { const t = chain(...back(l)); chain(...l).forEach((r, i) => all.push(r, t[i])); }, L = WAYS.map((l) => l.map(([x, z]) => P(x, z)));
      add(s[2], ...L[0]); add(s[4], ...L[1], s[1]); add(...L[2]); add(...L[3], P(306, 20)); add(s[0], P(-96, 262), s[2], P(96, 262), s[4]); add(s[4], P(292, 200), P(306, 20), P(296, -200), s[1]); return all;
    },
    flora: ({ i, wx, wz, rnd, block, roadCell, trees, rocks, nearFlat }) => {
      const d = firm(wx + 2, wz + 2), put = (s) => rocks.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, s, r: rnd() * 6.28, v: Math.floor(rnd() * 6) }); if (roadCell[i]) return;
      if (d < 0) { if (rnd() < (d > -7 ? .20 : .06)) put(.3 + rnd() * .8); if (rnd() < .012) trees.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, v: 6, s: .35 + rnd() * .4, m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 }); return; }
      if (block[i] || nearFlat(wx, wz, .8)) return; if (rnd() < (d < 14 ? .10 : .022)) put(.2 + rnd() * .5); if (rnd() < .02 * (1 - sand(wx, wz))) trees.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, v: 6, s: .35 + rnd() * .4, m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 });
    },
    town: ({ close }) => { for (const [t, x, z, f] of [['turb', -30, -20, 0], ['swyd', 34, -24, 0], ['hall', 34, 24, 0]]) close(t, x, z, 4, f); for (const [t, x, z] of [['pipes', -8, 26], ['pipes', 12, 26]]) close(t, x, z, 3, 0); close('column', -34, 20, 4, 3); for (const [t, x, z] of [['dacha', 104, 30], ['barn', 138, 30], ['dacha', 102, 60], ['house2', 122, 70], ['barn', 146, 48], ['dacha', 90, 46]]) close(t, x, z, 5); },
  };
}
