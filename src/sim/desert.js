// The desert: dunes that a wind has made, flat ground of gravel between them, table rocks, and water with palms around it. The sand is the same on every
// desert map; a plan says where rocks, ways, water and bases are. Every place has its twin on the other side of the middle.
import { hyp, sin, atan2 } from './dm.js';
import { fbm, vnoise, smooth } from './map.js';

// where the wind blows to. The steep side of every dune faces that way: away from the sun and towards the camera
const WX = .86, WZ = -.51, LONG = 58;
// rocks: x, z, radius, height. ways: low sand between neighbours and towards the middle, so that every side has more than one way out: x, z, and how far it
// goes from there. lakes: x, z, half its length and half its width. groves: x, z, radius. belt: how far from the middle the palms around the lake reach.
export const PLANS = {
  // six sides around one lake, all of them equally far from both neighbours. Mud houses by the wells and along the shore, two old forts that look over the lake
  tamar: {
    rocks: [[-146, 50, 17, 14], [-50, 146, 17, 14], [-246, -180, 16, 13], [-180, -246, 16, 13], [-210, 344, 17, 15], [-344, 210, 17, 15], [-350, -166, 15, 11], [-166, -350, 15, 11], [-130, 166, 10, 9], [-166, 130, 10, 9], [-106, -138, 11, 9], [-138, -106, 11, 9], [-216, 118, 13, 11], [-118, 216, 13, 11], [-330, 118, 11, 9], [-118, 330, 11, 9], [-196, -84, 9, 7], [-84, -196, 9, 7]],
    ways: [[-297, 297, 0, -347], [-297, 297, 347, 0], [-297, 297, 230, -230], [-297, -50, 245, 50], [50, 297, -50, -245], [-297, -50, 247, -247], [-297, 180, 330, -330]],
    starts: [[-297, 297], [297, -297], [-297, -50], [297, 50], [50, 297], [-50, -297]], lakes: [[0, 0, 44, 29]], groves: [[-210, 48, 15], [-48, 210, 15], [-188, -170, 13], [-170, -188, 13], [-180, 240, 13], [-240, 180, 13], [-300, 130, 11], [-130, 300, 11], [-320, -150, 11], [-150, -320, 11]],
    nodes: [[-271, 237, 36000], [-243, -36, 36000], [36, 243, 36000], [-318, 122, 32000], [-122, 318, 32000], [-212, -212, 32000], [-84, 126, 28000], [-126, 84, 28000], [-104, -104, 28000], [-206, 176, 28000]],
    oils: [[-176, 206], [-174, 16], [-16, 174]], hamlets: [[-80, 4], [-4, 80]], village: { x: 0, z: 0, r: 60, h: 2.6 },
    town: (both, P, rnd, c, h, close) => { close('fort', -54, -76, 9); for (const q of h.slice(0, 2)) for (let k = 0, n = 0; k < 60 && n < 7; k++) if (both(P(['mud', 'mudh', 'mud', 'mudh', 'mud']), Math.floor(c(q.x) - 5 + rnd() * 10), Math.floor(c(q.z) - 5 + rnd() * 10))) n++; for (let k = 0, n = 0; k < 80 && n < 4; k++) if (both(P(['mud', 'mudh']), Math.floor(c(0) - 21 + rnd() * 42), Math.floor(c(0) - 21 + rnd() * 21))) n++; },
    routes: (s, h, n) => [[s[0], h[0]], [s[1], h[2]], [s[2], h[0]], [s[3], h[2]], [s[4], h[1]], [s[5], h[3]], [s[0], h[1]], [s[1], h[3]], [s[0], s[2]], [s[1], s[3]], [s[0], s[4]], [s[1], s[5]], [s[2], s[5]], [s[3], s[4]], [h[0], h[1]], [h[2], h[3]], [h[0], h[3]], [h[2], h[1]], ...[0, 1, 2, 3, 4, 5].map((i) => [s[i], n[i]])],
  },
  // two sides, 448 m: a ruined fort on a flat between table rocks, two wells with palms off to the sides, a dune field in either corner
  salma: {
    rocks: [[-64, -20, 14, 13], [-24, -68, 13, 12], [-104, 26, 9, 9], [-26, 104, 9, 9], [-196, -52, 13, 11], [-52, -196, 12, 11], [-206, 32, 9, 8], [36, 206, 9, 8], [-120, -118, 10, 8]],
    ways: [[-146, 142, 146, -142], [-146, 142, -14, -262], [-146, 142, 266, 10], [-160, -120, 90, -16], [120, 152, 26, -294], [-78, -84, 78, 84]],
    starts: [[-146, 142], [146, -142]], lakes: [[84, 80, 21, 14]], groves: [[-60, 150, 12], [-150, 60, 12], [30, 150, 10], [-150, -30, 10], [150, 150, 13]],
    nodes: [[-198, 96, 36000], [-94, 194, 36000], [124, 54, 30000], [50, 122, 30000], [-176, -168, 28000]], oils: [[-56, 44], [186, 130]], hamlets: [[112, 104]], village: { x: 0, z: 0, r: 30, h: 3.4 },
    town: (both, P, rnd, c, h, close) => { close('fort', -20, -24, 8); for (let k = 0, n = 0; k < 60 && n < 7; k++) if (both(P(['mud', 'mudh', 'mud', 'mudh', 'mud']), Math.floor(c(h[0].x) - 6 + rnd() * 11), Math.floor(c(h[0].z) - 6 + rnd() * 11))) n++; },
    routes: (s, h, n, X, v) => [[s[0], v], [s[1], v], [s[0], h[0]], [h[0], s[1]], [s[1], h[1]], [h[1], s[0]], [h[0], v], [h[1], v], [s[0], n[0]], [s[1], n[1]], [s[0], n[2]], [s[1], n[3]], [n[8], h[1]], [n[9], h[0]]],
  },
  // four sides, 576 m: a caravan town in the middle where the ways cross, a spring between the northern and one between the southern neighbours
  zaghra: {
    rocks: [[-92, 26, 16, 14], [-84, -58, 13, 12], [-246, 44, 13, 12], [-196, -40, 10, 9], [-60, 226, 14, 12], [78, 236, 11, 10], [-112, 118, 11, 10], [112, 106, 11, 10], [-262, 96, 10, 8], [-140, 258, 10, 8], [-262, -110, 10, 8], [-128, -260, 10, 8]],
    ways: [[-196, 184, 196, -184], [-184, -196, 184, 196], [-196, 184, 12, -380], [-196, 184, 380, 12], [-150, 4, 150, -4], [10, 150, -10, -150], [-190, -18, -50, 0]],
    starts: [[-196, 184], [196, -184], [-184, -196], [184, 196]], lakes: [[4, 156, 26, 17]], groves: [[-150, 40, 12], [-150, -40, 12], [-100, 200, 12], [90, 180, 12], [-250, -20, 12], [-30, 90, 10], [40, 86, 10]],
    nodes: [[-248, 134, 36000], [-146, 236, 36000], [-236, -146, 36000], [-134, -248, 36000], [-150, -10, 32000], [44, 118, 32000], [-42, 116, 32000], [-236, -18, 28000], [16, 254, 28000]], oils: [[-96, 78], [-96, -98], [-196, 18]], hamlets: [[10, 206]], village: { x: 0, z: 0, r: 46, h: 3.2 },
    town: (both, P, rnd, c, h, close) => { close('fort', -34, 30, 9); for (let k = 0, n = 0; k < 90 && n < 9; k++) if (both(P(['mud', 'mudh', 'mud', 'mudh', 'mud']), Math.floor(c(0) - 11 + rnd() * 22), Math.floor(c(0) - 11 + rnd() * 11))) n++; for (let k = 0, n = 0; k < 60 && n < 5; k++) if (both(P(['mud', 'mudh', 'mud']), Math.floor(c(h[0].x) - 6 + rnd() * 11), Math.floor(c(h[0].z) - 5 + rnd() * 10))) n++; },
    routes: (s, h, n, X, v) => [...[0, 1, 2, 3].map((i) => [s[i], v]), [s[0], h[0]], [h[0], s[3]], [s[1], h[1]], [h[1], s[2]], [s[0], n[8]], [n[8], s[2]], [s[1], n[9]], [n[9], s[3]], [n[8], v], [n[9], v], [h[0], v], [h[1], v], [s[0], n[0]], [s[1], n[1]], [s[2], n[4]], [s[3], n[5]], [s[0], n[2]], [s[1], n[3]], [s[2], n[6]], [s[3], n[7]]],
  },
};

export function desert(S, plan = 'tamar') {
  const Q = PLANS[plan];
  const far = (x, z, k) => fbm(x * k, z * k, S + 61, 3), odd = (x, z, k, o) => fbm(x * k + o, z * k, S + 7, 3) - fbm(-x * k + o, -z * k, S + 7, 3), even = (x, z, k, o) => (fbm(x * k + o, z * k, S + 31, 3) + fbm(-x * k + o, -z * k, S + 31, 3)) * .5;
  // how much sand lies here: 0 bare gravel, 1 the middle of a dune field
  const sand = (x, z) => { let k = smooth(.44, .53, even(x, z, 1 / 105, 3.7)); for (const [a, b, c, d] of Q.ways) for (const s of [1, -1]) { const X = x * s - a, Z = z * s - b, L = c * c + d * d, t = Math.min(1, Math.max(0, (X * c + Z * d) / L)); k *= .22 + .78 * smooth(9, 30, hyp(X - c * t, Z - d * t) + (vnoise(x / 26, z / 26, S + 3) - .5) * 16); } return k; };
  // One dune: a long rise before the wind, a sharp crest, a steep fall behind it. The crests wander, but in such a way that the one at P has a twin at -P.
  const wave = (x, z, L, bend, o) => { const u = (x * WX + z * WZ + odd(x, z, 1 / (L * 1.7), o) * bend) / L, p = u - Math.floor(u); return p < .74 ? (1 - (1 - p / .74) * (1 - p / .74) * .55 - .45 * (1 - p / .74)) : 1 - (p - .74) / .26; };
  const dune = (x, z) => { const a = sand(x, z); if (a <= 0) return 0; const big = .55 + .9 * smooth(.40, .62, even(x, z, 1 / 60, 19)); return a * (wave(x, z, LONG, 44, 0) * 12.5 * big + wave(x + 40, z, 21, 13, 8) * 1.1); };
  const rock = (x, z) => { let w = 0; for (const [a, b, r, h] of Q.rocks) for (const s of [1, -1]) { const dx = x - a * s, dz = z - b * s; if (Math.abs(dx) > r * 2 || Math.abs(dz) > r * 2) continue; const d = hyp(dx, dz) / r + (vnoise(dx * s * .13 + a, dz * s * .13 + b, S + 5) - .5) * .75 + (vnoise(dx * s * .31 + a, dz * s * .31, S + 6) - .5) * .3; w = Math.max(w, h * (smooth(1.12, .94, d) * .62 + smooth(.72, .56, d) * .38)); } return w; };
  // water: 1 where it is deep. Longer than wide, with bays. round: how many times as far from its middle as the shore a place lies
  const LAKES = Q.lakes.flatMap(([a, b, l, w]) => a || b ? [[a, b, l, w], [-a, -b, l, w]] : [[a, b, l, w]]), polar = ([a, b, l, w], x, z) => { const X = a > 0 || !a && b > 0 ? a - x : x - a, Z = a > 0 || !a && b > 0 ? b - z : z - b, u = (X + Z) * .7071, v = (X - Z) * .7071; return [hyp(u / l, v / w), atan2(v, u)]; };
  const lake = (x, z) => { let k = 0; for (const q of LAKES) { const [d, a] = polar(q, x, z); if (d < 2) k = Math.max(k, smooth(1.0, .62, d + sin(a * 2 + .6) * .07 + (even(x, z, 1 / 17, 5) - .5) * .5)); } return k; };
  // palms: a belt around the water with gaps to drive through, and a few small groves further out
  const grove = (x, z) => { const n = even(x, z, 1 / 20, 40); let w = 0; for (const q of LAKES) { const [d] = polar(q, x, z), e = 29 / q[3]; w = Math.max(w, smooth(1.10, 1.24, d) * smooth(1 + 1.05 * e, 1 + .65 * e, d) * smooth(.47, .55, n)); } for (const [a, b, r] of Q.groves) for (const s of [1, -1]) w = Math.max(w, smooth(r, r * .5, hyp(x - a * s, z - b * s) + (n - .5) * 22)); return w; };
  // where the ground is green: close to the water
  const green = (x, z) => { let g = 0; for (const q of LAKES) g = Math.max(g, smooth(1 + .95 * 29 / q[3], 1.125, polar(q, x, z)[0])); return g; };
  return {
    ...Q, sand, dune, rock, lake, grove, green, rich: 1,
    dist: (x, z) => { let m = 999; for (const [a, b, l] of LAKES) m = Math.min(m, hyp(x - a, z - b) * 44 / l); return m; }, // from the water, measured in sizes of the first lake
    // the land without bases and roads
    height: (x, z) => { const g = 3 + (far(x, z, 1 / 130) - .5) * 2.2 + (vnoise(x / 13, z / 13, S + 2) - .5) * .35; return g + dune(x, z) + rock(x, z); },
  };
}
