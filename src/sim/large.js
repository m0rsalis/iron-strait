// Landscapes for six and eight sides, 768 m across. Every place is listed once and has its twin on the other side of the middle. Used by map.js, which makes
// the ground, the coast, the woods and the roads from them; what the fields mean is told there at LAYS and SEAS.
import { sin } from './dm.js'; import { smooth } from './map.js';
// the ring of neighbours, and from everybody to the middle and to the supplies next door. ring: the numbers of the bases in the order they lie around the map
const wheel = (ring, own, hubs) => (s, h, n) => [...ring.map((a, i) => [s[a], s[ring[(i + 1) % ring.length]]]), ...own.map((k, i) => [s[i], n[k]]), ...hubs(s, h, n)];
const mid = { x: 0, z: 0 };

// Eight bases on the shore of one bay: four in the corners, each at an inlet of its own, and four on the sides. Everybody has the water in front of the
// door, and an island in the middle of it that all want
const EIGHT = [[-302, 302], [302, -302], [-302, -302], [302, 302], [-322, 0], [322, 0], [0, 322], [0, -322]], ROUND = [0, 4, 2, 7, 1, 5, 3, 6], OWN = [[-250, 344, 36000], [-250, -344, 36000], [-344, -52, 36000], [52, 344, 36000]], BETWEEN = [[-336, 158, 32000], [-336, -172, 32000], [-150, 336, 32000], [172, 336, 32000]];
export const valdemar = {
  starts: EIGHT, lake: [240, 236], square: 1, warp: 95, bays: [[-214, 236, 60], [-178, 190, 48], [-236, -204, 56], [-186, -170, 46], [-262, 34, 40]],
  land: [[0, 0, 62], [36, 22, 50], [-138, -36, 40], [-160, -8, 24], [40, -138, 42], [66, -158, 24], [114, 120, 38], [-104, 92, 24], [-246, 150, 54], [-214, 118, 34], [150, 250, 44]],
  nodes: [...OWN, ...BETWEEN, [30, 34, 36000], [-132, -40, 24000], [-40, 132, 24000], [116, 116, 24000]],
  oils: [[-30, 28], [-300, 212], [-212, -300]], hamlets: [[-300, 118], [-118, -300]],
  routes: wheel(ROUND, [0, 1, 2, 3, 4, 5, 6, 7], (s, h, n) => [[s[0], h[0]], [h[0], s[4]], [s[2], h[1]], [h[1], s[7]], [s[1], h[2]], [h[2], s[5]], [s[3], h[3]], [h[3], s[6]], [n[16], mid], [n[17], mid]]),
};
// One big island with six bays, a base on every headland and a small island with supplies in the mouth of every bay
export const ravnsoy = {
  starts: [[-248, 143], [248, -143], [-248, -143], [248, 143], [0, 286], [0, -286]], warp: 110,
  land: [[0, 0, 196], [84, 60, 142], [-60, 110, 120], [-248, 143, 106], [-196, 96, 84], [-290, 196, 48], [-248, -143, 104], [-180, -120, 90], [-282, -92, 60], [0, 286, 98], [44, 232, 84], [-42, 322, 56], [-346, 14, 40], [-322, 36, 26], [-176, 300, 44], [178, 296, 36], [196, 322, 26]],
  nodes: [[-206, 170, 36000], [-206, -170, 36000], [-46, 262, 36000], [-342, 16, 30000], [-176, 300, 30000], [178, 296, 30000], [-120, 0, 32000], [-60, 104, 32000], [60, 104, 32000]],
  oils: [[-150, 86], [-150, -86], [0, 172]], hamlets: [[-104, 52], [-104, -60]],
  routes: wheel([0, 4, 3, 1, 5, 2], [0, 1, 2, 3, 4, 5], (s, h, n) => [...[0, 1, 2, 3, 4, 5].map((i) => [s[i], mid]), [s[0], h[0]], [s[1], h[2]], [s[2], h[1]], [s[3], h[3]]]),
};
// Farmland on both banks of a river that crosses the map from corner to corner. Three bases on each bank, three causeways
const bend = (u) => 34 * sin(u / 84);
export const donauried = {
  starts: [[-262, 262], [262, -262], [-302, -58], [302, 58], [58, 302], [-58, -302]], cross: [-262, 0, 262], swing: bend, bank: (x, z, n) => smooth(30, 13, Math.abs((x - z) * .7071 - bend((x + z) * .7071)) + n * 14),
  nodes: [[-236, 202, 36000], [-248, -44, 36000], [44, 248, 36000], [-330, 110, 32000], [-110, 330, 32000], [-316, -200, 32000], [-150, 60, 28000], [-60, 150, 28000], [-200, -120, 24000]],
  oils: [[-160, 170], [-196, -20], [20, 196]], hamlets: [[-128, 128], [-300, -286]],
  routes: (s, h, n, x) => [[s[0], h[0]], [s[1], h[2]], [h[0], x[1]], [h[2], x[1]], [s[2], h[0]], [s[4], h[0]], [s[3], h[2]], [s[5], h[2]], [s[2], x[0]], [x[0], s[5]], [s[4], x[2]], [x[2], s[3]], [s[0], s[2]], [s[0], s[4]], [s[1], s[3]], [s[1], s[5]], [h[1], x[0]], [h[3], x[2]], ...[0, 1, 2, 3, 4, 5].map((i) => [s[i], n[i]])],
};
// High woods and moor: a town in the middle, villages where the roads meet
export const solling = {
  starts: EIGHT,
  nodes: [...OWN, ...BETWEEN, [-196, 60, 28000], [60, 196, 28000], [-150, -150, 28000], [-150, 150, 28000], [-66, 6, 24000]],
  oils: [[-214, 214], [-214, -214], [-62, 0], [44, 110]], hamlets: [[-186, -36], [-36, 186]],
  routes: wheel(ROUND, [0, 1, 2, 3, 4, 5, 6, 7], (s, h) => [[s[4], h[0]], [s[0], h[0]], [s[2], h[0]], [s[6], h[1]], [s[0], h[1]], [s[3], h[1]], [s[5], h[2]], [s[1], h[2]], [s[3], h[2]], [s[7], h[3]], [s[1], h[3]], [s[2], h[3]], ...[0, 1, 2, 3].map((i) => [h[i], mid])]),
};
