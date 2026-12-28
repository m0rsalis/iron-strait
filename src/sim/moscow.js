// Around Moscow: flat land, birch and fir, wet snow, and railways. What the places are called and who fights there: docs/story.md.
import { hyp } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, chain } from './lay.js';
const P = (x, z) => ({ x, z }), back = (l) => l.map((p) => P(-p.x, -p.z));

// A railway on a bank from west to east, 768 m long. Vehicles pass it over the level crossing in the middle or through one of four gaps with bridges; men climb it.
export function kilometre(S) {
  const { even, fine } = noises(S), UP = 6, GAP = [-262, -132, 132, 262], START = [[-302, -204], [302, 204], [302, -204], [-302, 204], [0, -292], [0, 292]];
  const ramp = (x) => smooth(27, 9, Math.abs(x)), gap = (x) => Math.max(...GAP.map((g) => smooth(12, 8.6, Math.abs(x - g)))), slope = (z) => Math.max(0, Math.min(1, (12.5 - Math.abs(z)) / 7.5));
  // two rows of summer houses between a base in a corner and the one in the middle
  const ROWS = [[-152, -212], [152, -212]], plots = (x, z) => { for (const [a, b] of ROWS) for (const s of [1, -1]) if (Math.abs(x - a * s) < 34 && Math.abs(z - b * s) < 68) return true; return false; };
  const open = (x, z) => START.some(([a, b]) => hyp(x - a, z - b) < 66 + even(x, z, 26, 3) * 26) || plots(x, z) || Math.abs(z) < 26 || Math.abs(Math.abs(z) - 84) < 15 || Math.abs(x) < 17 || hyp(Math.abs(x) - 46, Math.abs(z) - 34) < 34 || GAP.some((g) => Math.abs(x - g) < 20 && Math.abs(z) < 92) || FIELDS.some(([a, b, r]) => [1, -1].some((s) => hyp(x - a * s, z - b * s) < r + even(x, z, 22, 14) * 22));
  // clearings to fight over between the woods
  const FIELDS = [[-226, -96, 34], [226, -96, 34], [-70, -124, 32], [70, -124, 32], [-196, -330, 26], [196, -330, 26], [-346, -110, 26], [346, -110, 26]];
  const wood = (x, z) => !open(x, z) && even(x, z, 38, 9) + fine(x, z, 9) * .10 > -.035 ? 1 : 0;
  return {
    seats: 6, base: 50, starts: START, village: { x: 0, z: 0, r: 8 }, nodes: [[-354, -238, 36000], [354, -238, 36000], [48, -336, 36000], [-330, -44, 32000], [330, -44, 32000], [114, -48, 32000], [-196, -48, 28000], [196, -48, 28000], [-198, -330, 30000], [198, -330, 30000]], oils: [[-74, -132], [226, -112], [-350, -120]], hamlets: ROWS.slice(0, 1), wood, birch: 1, water: () => 0,
    height: (x, z, calm) => { let h = 3.2 + (even(x, z, 46, 20) * 3.0 + fine(x, z, 9) * .5) * (1 - calm) * smooth(14, 34, Math.abs(z)); const g = gap(x), b = slope(z); h = mix(h, 3.2, g * smooth(76, 34, Math.abs(z))); if (b > 0) h += UP * b * (1 - g); const r = ramp(x); if (r > 0) h = mix(h, Math.max(h, 3.2 + UP * Math.max(0, Math.min(1, (58 - Math.abs(z)) / 50))), r); return h; },
    shut: (x, z) => Math.abs(z) < 17 && Math.abs(x) > 8 && GAP.every((g) => Math.abs(x - g) > 6.5), men: (x, z) => Math.abs(z) < 12 && Math.abs(x) > 10 && GAP.every((g) => Math.abs(x - g) > 8), foot: (x, z) => Math.abs(z) < 16, bridges: [], line: { z: 0, h: 3.2 + UP, gaps: GAP, cross: [0], stops: [{ x: 38, s: -1 }, { x: -38, s: 1 }], train: [['coach', 28, -1], ['cab', 47.8, -1], ['coach', -28, 1], ['cab', -47.8, 1], ...[1, -1].flatMap((s) => [['gwag', 178 * s, -s], ['gtank', 192.6 * s, -s], ['gflat', 207.2 * s, -s], ['gwag', 221.8 * s, -s]])] }, solid: (x, z) => (Math.abs(x) > 18 && Math.abs(x) < 58 || Math.abs(x) > 170 && Math.abs(x) < 230) && x * z < 0 && Math.abs(z) < 4,
    routes: (s) => { const all = [], add = (...l) => { all.push(...chain(...l), ...chain(...back(l))); }; add(P(-376, -84), P(-262, -84), P(-152, -84), P(0, -84), P(152, -84), P(262, -84), P(376, -84)); add(P(0, -84), P(0, 0)); for (const x of GAP) add(P(x, -84), P(x, 0)); add(s[0], P(-262, -84)); add(s[2], P(262, -84)); add(s[4], P(0, -84)); for (const [a] of ROWS) add(P(a, -84), P(a, -276)); add(s[0], P(-152, -276), s[4], P(152, -276), s[2]); return all; },
    town: ({ close, both, c, tryPut }) => { close('halt', 28, -24, 3); close('mag', 68, -46, 3); close('wtower', 86, -26, 3); close('t34', -16, -34, 3); for (const [a, b] of ROWS) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) both('dacha', c(a + s * 15) - 1, c(b - 58 + i * 24) - 1); },
  };
}
