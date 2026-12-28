// The desert: dunes that a wind has made, flat ground of gravel between them, table rocks, and one lake with palms around it.
// Six sides start here, all of them equally far from both neighbours. Every place has its twin on the other side of the middle.
import { hyp, sin, atan2 } from './dm.js';
import { fbm, vnoise, smooth } from './map.js';

// where the wind blows to. The steep side of every dune faces that way: away from the sun and towards the camera
const WX = .86, WZ = -.51, LONG = 58;
// rocks: x, z, radius, height; each of them twice
const ROCKS = [[-146, 50, 17, 14], [-50, 146, 17, 14], [-246, -180, 16, 13], [-180, -246, 16, 13], [-210, 344, 17, 15], [-344, 210, 17, 15], [-350, -166, 15, 11], [-166, -350, 15, 11], [-130, 166, 10, 9], [-166, 130, 10, 9], [-106, -138, 11, 9], [-138, -106, 11, 9], [-216, 118, 13, 11], [-118, 216, 13, 11], [-330, 118, 11, 9], [-118, 330, 11, 9], [-196, -84, 9, 7], [-84, -196, 9, 7]];
// low sand between neighbours and towards the middle, so that every side has more than one way out: x, z, and how far it goes from there
const WAYS = [[-297, 297, 0, -347], [-297, 297, 347, 0], [-297, 297, 230, -230], [-297, -50, 245, 50], [50, 297, -50, -245], [-297, -50, 247, -247], [-297, 180, 330, -330]];
const START = [[-297, 297], [297, -297], [-297, -50], [297, 50], [50, 297], [-50, -297]];

export function desert(S) {
  const far = (x, z, k) => fbm(x * k, z * k, S + 61, 3), odd = (x, z, k, o) => fbm(x * k + o, z * k, S + 7, 3) - fbm(-x * k + o, -z * k, S + 7, 3), even = (x, z, k, o) => (fbm(x * k + o, z * k, S + 31, 3) + fbm(-x * k + o, -z * k, S + 31, 3)) * .5;
  // how much sand lies here: 0 bare gravel, 1 the middle of a dune field
  const sand = (x, z) => { let k = smooth(.44, .53, even(x, z, 1 / 105, 3.7)); for (const [a, b, c, d] of WAYS) for (const s of [1, -1]) { const X = x * s - a, Z = z * s - b, L = c * c + d * d, t = Math.min(1, Math.max(0, (X * c + Z * d) / L)); k *= .22 + .78 * smooth(9, 30, hyp(X - c * t, Z - d * t) + (vnoise(x / 26, z / 26, S + 3) - .5) * 16); } return k; };
  // One dune: a long rise before the wind, a sharp crest, a steep fall behind it. The crests wander, but in such a way that the one at P has a twin at -P.
  const wave = (x, z, L, bend, o) => { const u = (x * WX + z * WZ + odd(x, z, 1 / (L * 1.7), o) * bend) / L, p = u - Math.floor(u); return p < .74 ? (1 - (1 - p / .74) * (1 - p / .74) * .55 - .45 * (1 - p / .74)) : 1 - (p - .74) / .26; };
  const dune = (x, z) => { const a = sand(x, z); if (a <= 0) return 0; const big = .55 + .9 * smooth(.40, .62, even(x, z, 1 / 60, 19)); return a * (wave(x, z, LONG, 44, 0) * 12.5 * big + wave(x + 40, z, 21, 13, 8) * 1.1); };
  const rock = (x, z) => { let w = 0; for (const [a, b, r, h] of ROCKS) for (const s of [1, -1]) { const dx = x - a * s, dz = z - b * s; if (Math.abs(dx) > r * 2 || Math.abs(dz) > r * 2) continue; const d = hyp(dx, dz) / r + (vnoise(dx * s * .13 + a, dz * s * .13 + b, S + 5) - .5) * .75 + (vnoise(dx * s * .31 + a, dz * s * .31, S + 6) - .5) * .3; w = Math.max(w, h * (smooth(1.12, .94, d) * .62 + smooth(.72, .56, d) * .38)); } return w; };
  // the lake: 1 where it is deep. Longer than wide, with bays
  const lake = (x, z) => { const u = (x + z) * .7071, v = (x - z) * .7071, a = atan2(v, u); return smooth(1.0, .62, hyp(u / 44, v / 29) + sin(a * 2 + .6) * .07 + (even(x, z, 1 / 17, 5) - .5) * .5); };
  // palms: a belt around the lake with gaps to drive through, and a few small groves further out
  const grove = (x, z) => { const u = (x + z) * .7071, v = (x - z) * .7071, d = hyp(u / 44, v / 29), n = even(x, z, 1 / 20, 40); let w = smooth(1.10, 1.24, d) * smooth(2.05, 1.65, d) * smooth(.47, .55, n); for (const [a, b, r] of [[-210, 48, 15], [-48, 210, 15], [-188, -170, 13], [-170, -188, 13], [-180, 240, 13], [-240, 180, 13], [-300, 130, 11], [-130, 300, 11], [-320, -150, 11], [-150, -320, 11]]) for (const s of [1, -1]) w = Math.max(w, smooth(r, r * .5, hyp(x - a * s, z - b * s) + (n - .5) * 22)); return w; };
  return {
    starts: START, sand, dune, rock, lake, grove, rich: 1,
    nodes: [[-271, 237, 36000], [-243, -36, 36000], [36, 243, 36000], [-318, 122, 32000], [-122, 318, 32000], [-212, -212, 32000], [-84, 126, 28000], [-126, 84, 28000], [-104, -104, 28000], [-206, 176, 28000]],
    oils: [[-176, 206], [-174, 16], [-16, 174]], hamlets: [[-80, 4], [-4, 80]], village: { x: 0, z: 0, r: 60, h: 2.6 },
    // the land without bases and roads
    height: (x, z) => { const g = 3 + (far(x, z, 1 / 130) - .5) * 2.2 + (vnoise(x / 13, z / 13, S + 2) - .5) * .35; return g + dune(x, z) + rock(x, z); },
    // mud houses by the wells and along the shore, and two old forts that look over the lake from either end
    town: (both, P, rnd, c, h, close) => { close('fort', -54, -76, 9); for (const q of h.slice(0, 2)) for (let k = 0, n = 0; k < 60 && n < 7; k++) if (both(P(['mud', 'mudh', 'mud', 'mudh', 'mud']), Math.floor(c(q.x) - 5 + rnd() * 10), Math.floor(c(q.z) - 5 + rnd() * 10))) n++; for (let k = 0, n = 0; k < 80 && n < 4; k++) if (both(P(['mud', 'mudh']), Math.floor(c(0) - 21 + rnd() * 42), Math.floor(c(0) - 21 + rnd() * 21))) n++; },
    routes: (s, h, n) => [[s[0], h[0]], [s[1], h[2]], [s[2], h[0]], [s[3], h[2]], [s[4], h[1]], [s[5], h[3]], [s[0], h[1]], [s[1], h[3]], [s[0], s[2]], [s[1], s[3]], [s[0], s[4]], [s[1], s[5]], [s[2], s[5]], [s[3], s[4]], [h[0], h[1]], [h[2], h[3]], [h[0], h[3]], [h[2], h[1]], ...[0, 1, 2, 3, 4, 5].map((i) => [s[i], n[i]])],
  };
}
