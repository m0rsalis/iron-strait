// A raised bog in Karelia, 576 m across. Two long ridges of sand carry the bases, two on each; between them lies a bog 250 m wide that carries a man and nothing heavier.
// Vehicles cross it on causeways, from one island of firm ground to the next. What the places are called and who fights there: docs/story.md.
import { hyp } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, along, chain, keep } from './lay.js';
const P = (x, z) => ({ x, z }), back = (l) => l.map((p) => P(-p.x, -p.z));
// Causeways of the west, each as a line of points; those of the east are the same turned round. The first leads to the cuttings in the middle, the second to the near island, the third from the far island to the ridge
const WAYS = [[[-150, 4], [-112, -6], [-76, 6], [-44, 2]], [[-150, -128], [-112, -142], [-78, -160], [-48, -162]], [[-150, 132], [-112, 128], [-66, 142], [-20, 158], [16, 162]], [[-36, -130], [-22, -100], [-30, -70], [-20, -44]]];
const ISLES = [[0, 0, 62, 48], [-24, -164, 42, 34]]; // the cuttings in the middle; the island of each side
export const HALFWAY = 12.5; // half the width of a causeway: two columns pass each other on it

export function karelia(S) {
  const { even, fine } = noises(S), W = WAYS.flatMap((l) => l.slice(1).map((q, i) => [l[i], q]));
  // metres from the edge of firm ground, more than 0 on it
  const firm = keep((x, z) => {
    let d = -99; const n = even(x, z, 34, 3) * 30 + fine(x, z, 11) * 5; d = Math.max(d, Math.abs(x) - 140 + n + even(x, z, 62, 50) * 84 * smooth(8, 40, Math.abs(z)));
    for (const [a, b, r, q] of ISLES) for (const s of [1, -1]) { const u = (x - a * s) / r, v = (z - b * s) / q, e = hyp(u, v); if (e < 2) d = Math.max(d, (1 - e) * Math.min(r, q) + n * .5); }
    for (const [p, q] of W) for (const s of [1, -1]) { const X = x * s, Z = z * s; if (X < Math.min(p[0], q[0]) - 30 || X > Math.max(p[0], q[0]) + 30 || Z < Math.min(p[1], q[1]) - 30 || Z > Math.max(p[1], q[1]) + 30) continue; d = Math.max(d, HALFWAY + fine(x, z, 9) * 3 - along(p, q, X, Z)[1]); }
    return d;
  });
  // Black pools. Small ones, drawn out across the slope of the bog with strings of moss between them, and two lakes on either half; near firm ground there are none
  const LAKE = [[66, -86, 21, 30], [-80, -222, 26, 17]], pool = (x, z) => { const d = firm(x, z); if (d > -7) return 0; let k = even(x, z * .42, 12, 41) + even(x, z, 52, 9) * .5; for (const [a, b, r, q] of LAKE) for (const s of [1, -1]) k = Math.max(k, (1.12 - hyp((x - a * s) / r, (z - b * s) / q)) * .6 + fine(x, z, 9) * .12); return smooth(.10, .22, k) * smooth(-7, -13, d); };
  const cut = (x, z) => { const u = Math.abs(x), v = Math.abs(z); return smooth(3, -2, Math.max(u - 47, v - 34) + fine(x, z, 10) * 5); }; // the milled peat around the works
  const wood = (x, z) => { const d = firm(x, z), a = Math.abs(x), n = even(x, z, 30, 9); if (d < 5) return 0; if (a < 128) return hyp(Math.abs(x), Math.abs(z)) < 90 || d < 9 ? 0 : n > .02 ? 1 : 0; return a > 262 && n > -.06 || n > .05 ? 1 : 0; };
  return {
    seats: 4, base: 50, twins: 1, tint: 'bog', soft: (x, z) => smooth(1.5, -2.5, firm(x, z)), starts: [[-214, -60], [214, 60], [-214, 60], [214, -60]], village: { x: 0, z: 0, r: 30, h: 2 },
    nodes: [[-196, -138, 36000], [-196, 138, 36000], [-166, 0, 28000], [-40, -176, 32000], [-34, 24, 28000]], oils: [[-4, -186], [-244, 4]], hamlets: [[-22, -152]], wood, coal: cut, firm, pool,
    posts: [[0, 'bunker', -152, -118], [0, 'atgun', -152, -14], [2, 'bunker', -152, 22], [2, 'atgun', -152, 122]],
    height: (x, z, calm) => { const d = firm(x, z), up = smooth(-3, 4, d), ridge = smooth(0, 26, Math.abs(x) - 142), k = pool(x, z); let h = mix(.86 + fine(x, z, 7) * .22, 1.75 + ridge * (2.2 + (even(x, z, 34, 20) * 6 + fine(x, z, 9) * .8) * (1 - calm)) + fine(x, z, 8) * .3 * (1 - calm), up); return k > 0 ? mix(h, -1.3, k) : Math.max(h, .5); },
    shut: (x, z) => firm(x, z) < 5, men: (x, z) => firm(x, z) < 0, bridges: [],
    routes: (s, h, n) => {
      const all = [], add = (...l) => { const t = chain(...back(l)); chain(...l).forEach((r, i) => all.push(r, t[i])); }, L = WAYS.map((l) => l.map(([x, z]) => P(x, z)));
      add(s[0], n[4], ...L[0], P(0, 0)); add(s[2], n[4]); add(s[0], n[0], ...L[1], h[0]); add(s[2], n[2], ...L[2], h[1]); add(h[0], ...L[3], P(0, 0)); return all;
    },
    flora: ({ i, wx, wz, rnd, block, roadCell, trees, rocks, nearFlat }) => {
      const X = wx + 2, Z = wz + 2, d = firm(X, Z), put = (v, s, c = -1) => trees.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, v, s, m: rnd() < .5 ? 1 : 0, t: rnd(), c }), one = (l) => l[Math.floor(rnd() * l.length)]; if (roadCell[i]) return;
      if (block[i] === 2) { const fir = even(X, Z, 40, 70) > -.05; for (let k = 0; k < 3; k++) { const v = fir ? one([0, 1, 2, 0, 1, 3]) : one([5, 5, 6, 4, 2]); put(v, (v >= 5 ? 1.7 : v >= 3 ? 1 : .72) * (.78 + rnd() * .45), i); } return; }
      // The bog starves whatever grows on it: pines as high as a man, dead birches, and more of them towards firm ground. None on the lawns in its middle
      if (d < 0) { if (pool(X, Z) > .1) return; const n = smooth(-46, -4, d) * .10 + smooth(.02, .14, even(X, Z, 26, 77)) * .15; if (rnd() < n) put(one([0, 1, 3, 3, 4, 2]), .16 + rnd() * .24); if (rnd() < n * .5) put(6, .35 + rnd() * .4); if (rnd() < n * .10) put(5, .6 + rnd() * .4); return; }
      if (block[i] || nearFlat(wx, wz, .86)) return; if (rnd() < (d < 12 ? .10 : .02)) put(6, .5 + rnd() * .6); if (rnd() < (d < 12 ? .035 : .014)) { const v = one([5, 5, 4, 0, 1]); put(v, (v === 5 ? 1.5 : .6) * (.75 + rnd() * .5)); } if (d > 20 && rnd() < .008) rocks.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, s: .25 + rnd() * .5, r: rnd() * 6.28, v: Math.floor(rnd() * 6) });
    },
    town: ({ close }) => { close('mag', 18, -18, 4); close('wtower', -20, -22, 4); close('barn', -46, -186, 6); close('barn', 4, -170, 6); for (const [x, z] of [[-4, -148], [-44, -148], [-8, -172], [-30, -184], [-56, -164]]) close('dacha', x, z, 5); },
  };
}
