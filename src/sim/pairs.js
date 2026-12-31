// Landscapes for two sides, 448 m across. What they are called and who fights there: docs/story.md.
import { sin } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, cliff, pour, chain } from './lay.js';

// A river from west to east between two banks of meadow. One stone bridge in the middle of a small town, and a ford on either side of it, far enough away
// that nobody can watch all three from one place.
export function rothenfurt(S) {
  const { even, fine } = noises(S), river = (x) => 22 * sin(Math.max(-224, Math.min(224, x)) / 41), FORD = 138, off = (x, z) => Math.abs(z - river(x)) + fine(x, z, 10) * 4;
  const water = (x, z) => smooth(13.5, 8, off(x, z)), ford = (x) => smooth(15, 9, Math.abs(Math.abs(x) - FORD));
  const hill = (x, z) => { const [X, Z] = z < 0 ? [x, z] : [-x, -z]; return smooth(74, 30, Math.abs(X - 116) * .8 + Math.abs(Z + 92) + even(x, z, 40, 5) * 60) ; }; // a wooded rise above the ford that lies further from the base
  const wood = (x, z) => { const n = even(x, z, 30, 9), o = off(x, z), a = Math.max(Math.abs(x), Math.abs(z)); return o > 26 && (hill(x, z) > .35 && n > -.04 || n > .055 || a > 196 && n > -.01) ? 1 : 0; };
  return {
    seats: 2, base: 52, high: 1, twins: 1, starts: [[-84, -146], [84, 146]], folk: [16, 9], village: { x: 0, z: 0, r: 20 },
    nodes: [[-146, -164, 36000], [-22, -186, 36000], [-178, -64, 30000], [66, -52, 30000], [186, -150, 28000]], oils: [[128, -196], [-58, -44]], hamlets: [[-36, -40]], wood, water, ford,
    height: (x, z, calm) => { const o = off(x, z); let h = 3.4 + (even(x, z, 34, 20) * 4.5 + fine(x, z, 9) * .8) * (1 - calm) * smooth(16, 40, o) + smooth(30, 120, Math.abs(z)) * 2.2 + hill(x, z) * 9 * (1 - calm); h = mix(h, Math.min(h, 1.5), smooth(34, 15, o)); const k = water(x, z); return k > 0 ? pour(Math.max(h, .36), k, ford(x)) : Math.max(h, .36); },
    shut: () => false,
    bridges: [{ x: 0, z: 0, ux: 0, uz: 1, len: 46, w: 13, h: 3.3, kind: 'stone' }],
    routes: (s, h, n) => { const P = (a, b) => ({ x: a, z: b }), T = (l) => l.map((p) => P(-p.x, -p.z)), all = [], add = (...l) => { const t = chain(...T(l)); chain(...l).forEach((r, i) => all.push(r, t[i])); };
      add(s[0], P(-30, -70), P(0, -40), P(0, 0)); add(s[0], P(-138, -84), P(-138, -34), P(-138, river(-138)), P(-138, 30)); add(P(0, -40), P(66, -34), P(138, -34), P(138, river(138)), P(138, 40)); add(P(-138, -34), P(-66, -44), P(0, -40)); add(s[0], n[0]); add(s[0], n[2]); add(P(138, -34), P(176, -96), n[8]); add(n[8], P(110, -176), n[2]); return all; },
    town: ({ both, close, c, P, rnd }) => { close('church', -16, -48, 7); close('inn', 17, -36, 7); for (const [t, a, b] of [['house', -34, -30], ['house2', -46, -52], ['house', 34, -52], ['house2', 14, -64], ['house', -64, -34], ['barn', 48, -30], ['house2', -20, -78], ['barn', -112, -50], ['barn', 104, -44], ['house', 154, -58]]) close(t, a, b, 8); },
  };
}

// A high moor between two walls of crag. Each wall starts at the edge of the map and ends short of the middle, so the straight way leads between their
// ends; a narrow gap in either wall is the way around.
export function klippen(S) {
  const { even, fine } = noises(S), turn = (x, z) => x < 0 ? [x, z] : [-x, -z], GAP = -134;
  // metres inside the rock of the wall in the western half, which comes from the north
  const deep = (x, z) => { const [X, Z] = turn(x, z), w = 13 + even(x, z, 34, 3) * 16 + fine(x, z, 10) * 5, c = -58 + 10 * sin(Z / 31); let d = w - Math.abs(X - c); d = Math.min(d, -22 - Z + even(x, z, 26, 8) * 12); return Math.min(d, Math.abs(Z - GAP) - 13 + fine(x, z, 12) * 4); };
  // single crags that stand about on the moor
  const CRAG = [[-118, 96, 8], [-20, -196, 8], [-176, 60, 7], [-26, 74, 7], [-122, -34, 6], [-8, -104, 6]], crag = (x, z) => { let d = -99; for (const [a, b, r] of CRAG) for (const s of [1, -1]) { const X = x - a * s, Z = z - b * s; if (Math.abs(X) < 30 && Math.abs(Z) < 30) d = Math.max(d, r - Math.sqrt(X * X + Z * Z) + fine(x, z, 9) * 7); } return d; };
  const wood = (x, z) => { const d = Math.max(deep(x, z), crag(x, z)), n = even(x, z, 32, 9); return d > 12 ? n > -.03 ? 1 : 0 : d > -2 ? 0 : d > -15 && n > -.005 || n > .05 ? 1 : 0; };
  return {
    seats: 2, base: 52, high: 1, twins: 1, starts: [[-152, -24], [152, 24]], folk: [8, 8], alpine: 1, village: { x: 0, z: 0, r: 26 },
    nodes: [[-196, -84, 36000], [-150, 58, 36000], [-6, -152, 32000], [-80, 176, 30000], [-172, -186, 28000]], oils: [[-24, -58], [-190, 158]], hamlets: [[-104, 134]], wood, deep,
    height: (x, z, calm) => { const d = deep(x, z), e = crag(x, z); let h = 4 + smooth(150, 0, Math.abs(x)) * 5 + (even(x, z, 28, 20) * 5 + fine(x, z, 8) * .8) * (1 - calm) * smooth(1, -9, Math.max(d, e)); if (d > 0) h += cliff(d, 13 + even(x, z, 40, 40) * 12); if (e > 0) h += smooth(0, 5, e) * (7 + even(x, z, 20, 60) * 6); return h; },
    shut: (x, z) => Math.max(deep(x, z), crag(x, z)) > -4, bridges: [],
    routes: (s, h, n) => { const P = (a, b) => ({ x: a, z: b }), T = (l) => l.map((p) => P(-p.x, -p.z)), all = [], add = (...l) => { const t = chain(...T(l)); chain(...l).forEach((r, i) => all.push(r, t[i])); };
      add(s[0], P(-84, 4), P(0, 0)); add(s[0], P(-132, -96), P(-88, GAP), P(-36, GAP), n[4], P(40, -110), P(96, -60), s[1]); add(s[0], n[0]); add(s[0], n[2]); add(n[2], h[0], n[6]); add(n[0], n[8]); add(P(0, 0), P(-18, -52), n[4]); return all; },
    town: ({ close }) => { close('inn', -16, -20, 7); for (const [t, a, b] of [['chalet', -22, 16], ['chalet', -108, 118], ['barn', -90, 140], ['chalet', -122, 142], ['barn', -40, 24], ['chalet', -6, -34]]) close(t, a, b, 8); },
  };
}
