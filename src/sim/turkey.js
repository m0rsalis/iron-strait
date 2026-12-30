// The highlands of eastern Turkey: bare rock, gravel and yellow grass. What the places are called and who fights there: docs/story.md.
import { hyp, sin } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, pour, chain } from './lay.js';
const Q = Math.SQRT1_2, P = (x, z) => ({ x, z }), back = (l) => l.map((p) => P(-p.x, -p.z));
// thorn on the gravel, an acacia here and there, stones below every wall
export const flora = (rock, green) => ({ i, wx, wz, rnd, block, roadCell, trees, rocks, nearFlat, span }) => {
  if (span(wx + 2, wz + 2, 5)) return;
  const put = (v, s) => trees.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, v, s, m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 }), g = green(wx + 2, wz + 2), r = rock(wx + 2, wz + 2);
  if (!block[i] && !roadCell[i] && !nearFlat(wx, wz, .7)) { if (rnd() < .03 + g * .03) put(6, .5 + rnd() * .6); if (rnd() < .003 + g * .005) put(4, .8 + rnd() * .5); } if (!roadCell[i] && rnd() < (block[i] === 1 ? .10 : r > .4 ? .2 : .02)) rocks.push({ x: wx + rnd() * 4, z: wz + rnd() * 4, s: (block[i] === 1 ? .5 : .2) + rnd() * (block[i] === 1 ? 1.1 : .5), r: rnd() * 6.28, v: Math.floor(rnd() * 6) });
};

// A gorge from corner to corner between two high tables. u runs along it, v across. One bridge in the middle; the rubble under its arches parts the floor in two.
export function kurudere(S) {
  const { even, fine } = noises(S), uv = (x, z) => [(x - z) * Q, (x + z) * Q], at = (u, v) => P((u + v) * Q, (v - u) * Q), TOP = 16, LOW = 1.7;
  const half = (x, z, u) => 31 + (even(x, z, 40, 3) * 34 + fine(x, z, 10) * 6) * smooth(18, 60, Math.abs(u)), gap = (a) => smooth(174, 186, a) * smooth(276, 262, a), stream = (u) => 8 * sin(u / 36);
  const low = (a) => LOW + (TOP - LOW) * Math.min(1, Math.max(0, (250 - a) / 66));
  // walls of rock on the tables: [u, v, half its length, runs across the table]
  const FIN = [[-4, -168, 30, 1], [-74, -84, 17, 0], [74, -92, 15, 0], [-222, -104, 24, 0], [214, -108, 22, 0], [-66, -238, 15, 1], [82, -246, 19, 0], [-262, -178, 14, 1]];
  const fin = (x, z) => { const [u, v] = uv(x, z); let w = 0; for (const [a, b, l, t] of FIN) for (const s of [1, -1]) { const p = u - a * s, q = v - b * s, e = t ? Math.max(0, Math.abs(q) - l) : Math.max(0, Math.abs(p) - l), far = hyp(e, t ? p : q); if (far > 11) continue; /* the noise below costs time */ const d = far + even(x, z, 13, 30) * 7; w = Math.max(w, (5.5 + even(x, z, 22, 8) * 7) * (smooth(6.4, 4.2, d) * .7 + smooth(3.4, 1.8, d) * .3)); } return w; };
  const deep = (x, z) => { const [u, v] = uv(x, z); return Math.abs(v) - half(x, z, u) - 16 * gap(Math.abs(u)); }, rock = (x, z) => { const d = deep(x, z); return Math.max(fin(x, z), d > -1 && d < 11 ? 3 : 0); };
  const green = (x, z) => { const [u, v] = uv(x, z), d = Math.abs(v - stream(u)); return Math.max(smooth(15, 6, d) * .9, .28 + even(x, z, 34, 14) * 1.1); }, water = (x, z) => { const [u, v] = uv(x, z); return smooth(5.6, 2.8, Math.abs(v - stream(u)) + fine(x, z, 9) * 3); };
  const ends = [-1, 1].flatMap((k) => [[k * 178, 12], [k * 200, 8], [k * 226, 8], [k * 252, 7]].map(([u, o]) => { const v = -(half(at(u, -38).x, at(u, -38).z, u) + o); return at(u, v); }));
  return {
    seats: 4, base: 50, arid: 1, starts: [[-198, -14], [198, 14], [-14, -198], [14, 198]], village: { x: 0, z: 0, r: 8 }, nodes: [[-252, -48, 36000], [-48, -252, 36000], [-76, 76, 32000], [-207, -207, 32000]], oils: [[-88, -88]], hamlets: [[-48, -48]],
    rock, green, sand: (x, z) => Math.max(0, even(x, z, 50, 60)) * .5, flora: flora(rock, green), water, ford: () => 1, deep,
    height: (x, z, calm) => {
      const [u, v] = uv(x, z), a = Math.abs(u), d = deep(x, z), g = Math.abs(v) - half(x, z, u), out = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - 296), top = TOP + (even(x, z, 60, 20) * 5 + fine(x, z, 8) * .8) * (1 - calm) * smooth(12, 34, d) * smooth(20, 50, a);
      let h = LOW + (fine(x, z, 12) + .15) * .9; const k = water(x, z); if (k > 0) h = pour(Math.max(h, .36), k, 1); if (gap(a) > .3 && g > 1 && d < 0) h = Math.max(h, low(a) * smooth(.5, 3, g)); if (d > 0) h = Math.max(h, mix(h, top, smooth(0, 4, d) * .62 + smooth(6.5, 9.5, d) * .38));
      return h + (d > 9 ? fin(x, z) * (1 - calm) : 0) + (d > 20 ? out * (.18 + Math.max(0, even(x, z, 80, 60)) * 1.6) * smooth(20, 60, d) : 0);
    },
    shut: (x, z) => { const [u, v] = uv(x, z), a = Math.abs(u), g = Math.abs(v) - half(x, z, u); if (fin(x, z) > .15) return true; if (a > 246 && a < 260 && g < 11) return false; if (gap(a) > .5) return Math.abs(g) < 4.5 || g > 12 && g < 30; return g > -5 && g < 13; },
    bridges: [{ x: 0, z: 0, ux: Q, uz: Q, len: 76, w: 14, h: TOP, kind: 'lime' }],
    routes: (s) => { const all = [], add = (...l) => { all.push(...chain(...l), ...chain(...back(l))); }, B = at(0, -62), E = at(0, -36), A = ends.slice(0, 4), Z = ends.slice(4); add(s[0], at(-62, -112), B, E, at(0, 0)); add(s[2], at(62, -118), B); add(s[0], ...A, at(-256, -14), at(-190, -10), at(-108, -14), at(-46, 0)); add(s[2], ...Z, at(256, -14), at(190, -10)); add(s[0], at(-60, -205), at(-20, -270)); add(s[2], at(48, -205), at(20, -270)); return all; },
    town: ({ close }) => { for (const [t, u, v] of [['mudh', -17, -56], ['mud', 17, -54], ['mudh', 20, -72], ['mud', -20, -74], ['mud', -38, -60], ['mudh', 40, -64], ['mud', -34, -90]]) { const p = at(u, v); close(t, p.x, p.z, 5); } },
  };
}

// A plain with mountains around it, 768 m across. Spurs of rock part its edge into eight bays, one base in each. Four lie in the corners: a gap leads out of
// them into the plain and a pass into the bay on either side. The other four are open to the plain, with a flat hill in front of them.
// The river comes in two arms and leaves an island in the middle, on which the caravan inn stands.
export function demirhan(S) {
  const { even, fine } = noises(S), L = 122, PASS = 236, arm = (z) => 62 + 9 * sin(z / 42) + 22 * smooth(170, 260, Math.abs(z)), HILL = [[172, 0, 34], [0, 172, 27]];
  // a ridge that winds, thick in one place and thin in another
  const spur = (x, z) => { const a = Math.abs(x), b = Math.abs(z), far = Math.min(a, b); if (far > L + 60 || Math.max(a, b) < L) return -99; /* the noise below costs time */ const bend = L + even(x, z, 72, 50) * 86, n = even(x, z, 34, 5) * 16 + fine(x, z, 10) * 5, d = Math.min(b > L ? Math.abs(a - bend) : 1e3, a > L ? Math.abs(b - bend) : 1e3), e = hyp(a - L, b - L); return Math.min(10 + n * .8 + even(x, z, 46, 33) * 34 - d, e - 34 + n * .8, Math.abs(Math.max(a, b) - PASS) - 20 + n * .7); };
  const hill = (x, z) => { let d = -99; for (const [a, b, r] of HILL) for (const s of [1, -1]) d = Math.max(d, r - hyp((x - a * s) * (a ? .9 : 1), (z - b * s) * (b ? .9 : 1)) + even(x, z, 26, 9) * 34); return d; };
  // the mountains come forward where a spur leaves them and in the corners, and stay back behind the bases
  const rim = (x, z) => { const a = Math.max(Math.abs(x), Math.abs(z)), t = Math.min(Math.abs(x), Math.abs(z)); if (a < 300) return -99; return Math.max(a - 372 + 38 * smooth(74, 8, Math.abs(t - 142)), hyp(x, z) - 486) + even(x, z, 50, 21) * 30 + fine(x, z, 13) * 6; };
  const deep = (x, z) => Math.max(spur(x, z), rim(x, z));
  const river = (x, z) => Math.min(Math.abs(x - arm(z)), Math.abs(x + arm(-z))), wide = (z) => 9 + 3 * sin(Math.abs(z) / 17), water = (x, z) => smooth(wide(z), wide(z) - 4, river(x, z) + fine(x, z, 10) * 4);
  const pool = (x, z) => { let k = 0; for (const [a, b] of [[arm(-128), -128], [-arm(28), -28], [arm(-226), -226], [-arm(-310), -310]]) for (const s of [1, -1]) k = Math.max(k, smooth(18, 9, hyp(x - a * s, z - b * s))); return k; }, rock = (x, z) => Math.max(deep(x, z), hill(x, z)) > -1 ? 3 : 0;
  const green = (x, z) => Math.max(smooth(24, 10, river(x, z)) * .75, .52 + even(x, z, 42, 14) * 1.3);
  return {
    seats: 8, base: 46, arid: 1, starts: [[-304, 304], [304, -304], [-304, -304], [304, 304], [-318, 0], [318, 0], [0, 318], [0, -318]], village: { x: 0, z: 0, r: 30 },
    nodes: [[-252, 346, 36000], [-252, -346, 36000], [-340, -56, 36000], [40, 352, 36000], [-196, 172, 32000], [-172, -196, 32000], [-222, 64, 28000], [-222, -64, 28000], [-32, -240, 28000], [32, -240, 28000], [6, -92, 36000]], oils: [[-232, 0], [0, -214], [-344, 236], [-236, -290]], hamlets: [[-4, -38], [-104, -30]],
    rock, green, sand: (x, z) => Math.max(0, even(x, z, 60, 60)) * .4, flora: flora(rock, green), water, ford: (x, z) => 1 - pool(x, z), deep,
    height: (x, z, calm) => {
      const a = Math.max(Math.abs(x), Math.abs(z)), d = deep(x, z), q = hill(x, z), out = Math.max(0, a - 380), base = 3.1 + 2.2 * smooth(130, 190, Math.min(Math.abs(x), Math.abs(z))); let h = base + (even(x, z, 30, 20) * 2.6 + fine(x, z, 8) * .7) * (1 - calm);
      if (q > 0) h = Math.max(h, base + 9 * (smooth(0, 3.6, q) * .7 + smooth(5, 8, q) * .3)); if (d > 0) h = Math.max(h, base + (12 + even(x, z, 40, 40) * 14) * (smooth(0, 4, d) * .68 + smooth(6, 10, d) * .32) + Math.max(0, d - 12) * .3);
      const w = smooth(wide(z) + 11, wide(z), river(x, z) + fine(x, z, 10) * 4); if (w > 0) h = mix(h, Math.min(h, 1.1), w); const k = water(x, z); if (k > 0) h = pour(Math.max(h * .5, .36), k, 1 - pool(x, z)); return h + (w > 0 ? 0 : out * (.15 + Math.max(0, even(x, z, 80, 60)) * 1.5));
    },
    shut: (x, z) => Math.max(deep(x, z), hill(x, z)) > -5 || pool(x, z) > .1, bridges: [],
    // from every corner through the gap to the inn and through both passes to the neighbours, from the other four past the hills
    routes: (s) => {
      const all = [], add = (...l) => { all.push(...chain(...l), ...chain(...back(l))); }, C = [P(-28, 26), P(-28, -26)];
      for (const [i, k] of [[0, 1], [2, -1]]) { add(s[i], P(-196, 196 * k), P(-L, L * k), P(-90, 90 * k), C[k > 0 ? 0 : 1]); add(s[i], P(-PASS, L * k), P(-PASS, 70 * k), s[4]); add(s[i], P(-L, PASS * k), P(-52, PASS * k), s[k > 0 ? 6 : 7]); add(P(-90, 90 * k), P(-PASS, 70 * k)); }
      add(s[4], P(-216, 52), P(-116, 0), C[0]); add(P(-116, 0), P(-90, -90)); add(s[7], P(38, -214), P(34, -120), P(26, -26)); add(P(-90, -90), P(0, -118), P(90, -90)); add(...C, P(28, -26)); return all;
    },
    town: ({ tryPut, close, N }) => { tryPut('han', N / 2 - 2, N / 2 - 2, 0); for (const [t, a, b] of [['mudh', -14, -40], ['mud', 14, -42], ['mudh', 22, -58], ['mud', -22, -56], ['mud', -38, 14], ['mudh', -108, -44], ['mud', -92, -40], ['mudh', -118, -26], ['mud', -98, -18]]) close(t, a, b, 5); },
  };
}
