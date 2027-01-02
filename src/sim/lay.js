// Tools for landscapes that are laid out by hand (alps.js, turkey.js, moscow.js). Such a landscape is one function for the height of the ground. It gets
// told how close a base, a supply site or a village is (0 to 1), and keeps its small bumps away from there; cliffs and terraces stay where they are drawn.
import { hyp } from './dm.js';
import { fbm, vnoise, smooth } from './map.js';
export const mix = (a, b, k) => a + (b - a) * k;
// noise that is the same at a point and at its twin on the other side of the middle, and noise that has the opposite sign there; both around 0
export const noises = (S) => ({ even: (x, z, size, o = 0) => (fbm(x / size + o, z / size, S + 31, 3) + fbm(-x / size + o, -z / size, S + 31, 3)) * .5 - .5, fine: (x, z, size, o = 0) => (vnoise(x / size + o, z / size, S + 7) + vnoise(-x / size + o, -z / size, S + 7)) * .5 - .5 });
// a wall of rock d metres behind its foot: a steep lower part, a ledge, a steep upper part. The walls whose face is turned away from the camera are lower, or they would hide the valley
export const cliff = (d, h) => h * (smooth(0, 5, d) * .60 + smooth(10, 15, d) * .40);
// water k (0 to 1) deep in ground of height h; over a ford, f, it is only ankle-deep
export const pour = (h, k, f) => mix(h, mix(-1.6, -.2, f), k);
export const along = (p, q, x, z) => { const dx = q[0] - p[0], dz = q[1] - p[1], L = dx * dx + dz * dz, t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / L)); return [t, hyp(x - p[0] - dx * t, z - p[1] - dz * t)]; };
// how far a point lies along a bridge, and how far to the side of its middle
export const onBridge = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.ux + dz * b.uz, dx * b.uz - dz * b.ux]; };
export const chain = (...P) => P.slice(1).map((q, i) => [P[i], q]);
// A function of a point that keeps its last answer: one and the same point is asked about its height, its cover and its roads in a row, and the noise behind the answer costs time
export const keep = (f) => { let X = NaN, Z = NaN, v = 0; return (x, z) => { if (x !== X || z !== Z) { v = f(x, z); X = x; Z = z; } return v; }; };
