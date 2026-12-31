// Surf: how far every spot of the sea is from the beach and how much open water lies before that beach, and from it the rows of
// breakers that rise, turn over, run at the shore and leave their foam behind.
import { HN } from '../sim/map.js';
const FAR = 40, LEVEL = .32, RAYS = 16, REACH = 64; // metres
// Two numbers for each point of the height map: metres to the waterline (0 on land), and 0 in a harbour to 1 on an open coast.
// `lake`: 1 on ponds, which have no surf at all
export function coast(H, lake) {
  const n = HN * HN, D = new Float32Array(n), S = new Float32Array(n); for (let i = 0; i < n; i++) D[i] = H[i] < LEVEL ? 1e6 : 0;
  const go = (i, x, y, a, b, c) => { const q = x + a, r = y + b; if (q >= 0 && r >= 0 && q < HN && r < HN) { const v = D[r * HN + q] + c; if (v < D[i]) D[i] = v; } };
  for (let y = 0; y < HN; y++) for (let x = 0; x < HN; x++) { const i = y * HN + x; if (D[i]) { go(i, x, y, -1, 0, 2); go(i, x, y, 0, -1, 2); go(i, x, y, -1, -1, 2.83); go(i, x, y, 1, -1, 2.83); } }
  for (let y = HN - 1; y >= 0; y--) for (let x = HN - 1; x >= 0; x--) { const i = y * HN + x; if (D[i]) { go(i, x, y, 1, 0, 2); go(i, x, y, 0, 1, 2); go(i, x, y, 1, 1, 2.83); go(i, x, y, -1, 1, 2.83); } }
  for (let i = 0; i < n; i++) D[i] = Math.min(FAR, D[i]);
  // open water: rays in all directions, asked at every other point. The edge of the map counts as open sea
  const step = 4, dirs = Array.from({ length: RAYS }, (_, k) => [Math.cos(k / RAYS * 6.2832) * step / 2, Math.sin(k / RAYS * 6.2832) * step / 2]);
  for (let y = 0; y < HN; y += 2) for (let x = 0; x < HN; x += 2) { const i = y * HN + x; if (D[i] >= FAR || !D[i] && !near(D, x, y) || lake[i] > .5) continue; let o = 0; for (const [a, b] of dirs) { let k = 1; for (; k <= REACH / step; k++) { const q = Math.round(x + a * k), r = Math.round(y + b * k); if (q < 0 || r < 0 || q >= HN || r >= HN) { k = 99; break; } if (H[r * HN + q] >= LEVEL && k > 2) break; } if (k > REACH / step) o++; } const v = Math.min(1, Math.max(0, (o / RAYS - .12) / .26)); for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (x + a < HN && y + b < HN) S[i + a + b * HN] = v; }
  // round corners: waves bend round a cape, they do not follow every step of the shore
  for (const [F, times] of [[D, 5], [S, 6]]) for (let t = 0; t < times; t++) { const o = F.slice(); for (let y = 1; y < HN - 1; y++) for (let x = 1; x < HN - 1; x++) { const i = y * HN + x; F[i] = (o[i] * 4 + (o[i - 1] + o[i + 1] + o[i - HN] + o[i + HN]) * 2 + o[i - HN - 1] + o[i - HN + 1] + o[i + HN - 1] + o[i + HN + 1]) / 16; } }
  return [D, S];
}
const near = (D, x, y) => { for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (D[Math.min(HN - 1, Math.max(0, y + b)) * HN + Math.min(HN - 1, Math.max(0, x + a))] > 0) return true; return false; };
// LEN metres between two rows, BEAT seconds from one to the next. lap: how high the wash stands at the beach now, in metres; every row that arrives pushes it up
export const SURF_GLSL = /* glsl */`const float LEN = 9.5, BEAT = 3.9;
float beat(vec2 P) { return uTime / BEAT + texture2D(uNoise, P * .0045 + .21).r * 3.2; }
float lap(vec2 P, float open) { float a = beat(P) * 6.2832; return (sin(a) + .28 * sin(a * 2. + .7)) * .11 * open; }
// x: foam, y: slope towards the beach, z: light on the back and shade before the front. s metres from the shore, d depth, raw threads of foam (about .3 to 1)
vec3 surf(vec2 P, float s, float d, float open, float raw) {
  float wob = (texture2D(uNoise, P * .031 + .11).g - .5) * 5.5, t = (s + wob) / LEN + beat(P), id = floor(t), f = t - id, h = textureLod(uNoise, P * .0125 + id * .37, 0.).b /* from one row to the next this jumps: left to itself the chip would pick a coarse picture along that line */, tall = smoothstep(.30, .52, h) * open; // every row has stretches where it stands high and gaps between them
  float zone = smoothstep(27., 17., s) * smoothstep(9., 3.5, d), at = mix(7., 17., h), burst = smoothstep(at + 2.5, at - 2.5, s) * tall, far = smoothstep(0., 3.5, s);
  float front = smoothstep(0., .035, f), body = exp(-f * 7.5), trail = exp(-f * 2.3); // sharp towards the beach, torn towards the sea
  float lip = smoothstep(0., .03, f) * smoothstep(.13, .05, f), grain = textureLod(uNoise, P * .83, 0.).g; float need = mix(1.00, .30, body) - .16 * trail; float foam = front * smoothstep(need, need + .20, raw + .10 * burst) * (.30 + .70 * max(body, trail * .62)) * burst * mix(.75, 1., far); foam *= .90 * mix(.40 + .60 * smoothstep(.40, .85, raw * .7 + grain * .35), 1., lip * .85); /* bright where it falls over, with dark water showing through behind */
  float wash = smoothstep(4.2, .4, s) * open * smoothstep(.62 - .22 * smoothstep(-.4, 1., sin(beat(P) * 6.2832)), .95, raw) * .62; // where rock or bank drops straight into the sea there is no beach to run up: the water churns there
  // the wave itself: a hump behind the front, a trough before it, and nothing exactly at the front, where one row hands over to the next
  float g = f > .5 ? f - 1. : f, k = f > .5 ? 7.5 : 5., y = g * k * exp(.5 - g * g * k * k * .5), up = zone * tall * far * y;
  return vec3(max(foam * zone, wash), up * (g < 0. ? .45 : .8), up);
}
`;
