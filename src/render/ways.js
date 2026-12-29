// How roads look on the ground. The rules keep theirs as a string of discs four metres apart (src/sim/map.js), good enough to tell who drives
// on one, but drawn like that every edge is scalloped. Here the road is measured from its line, and an end that leads nowhere peters out.
import { onBridge } from '../sim/lay.js';
export const FADE = 22; // metres over which a loose end narrows and thins
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// is this end of a line joined to another line, or to an early part of its own?
export function loose(lines, l, first) {
  const p = first ? l[0] : l.at(-1); for (const o of lines) { if (o === l) continue; for (let i = 0; i + 1 < o.length; i++) if (off(p.x, p.z, o[i], o[i + 1])[0] < 3) return false; } return true;
}
// how far a point is from a piece of road, and how far along that piece
function off(x, z, a, b) { const dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz, t = q ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / q)) : 0; return [Math.hypot(x - a.x - dx * t, z - a.z - dz * t), t]; }
// n by n points, two metres apart; 1 in the middle of a road, 0 beside it
export function ways(lines, n, half) {
  const out = new Float32Array(n * n);
  for (const l of lines) {
    const len = [0]; for (let i = 1; i < l.length; i++) len.push(len[i - 1] + Math.hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z)); const all = len.at(-1), A = l.length > 1 && loose(lines, l, true), B = l.length > 1 && loose(lines, l, false);
    for (let i = 0; i + 1 < l.length; i++) {
      const a = l[i], b = l[i + 1], c = (v) => Math.max(0, Math.min(n - 1, v)), i0 = c(Math.floor((Math.min(a.x, b.x) - 5 + half) / 2)), i1 = c(Math.ceil((Math.max(a.x, b.x) + 5 + half) / 2)), j0 = c(Math.floor((Math.min(a.z, b.z) - 5 + half) / 2)), j1 = c(Math.ceil((Math.max(a.z, b.z) + 5 + half) / 2));
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const [d, t] = off(k * 2 - half, j * 2 - half, a, b); if (d > 4.7) continue; const s = len[i] + (len[i + 1] - len[i]) * t, e = Math.min(1, (A ? s : 1e9) / FADE, (B ? all - s : 1e9) / FADE), v = smooth(4.7, 2.3, d + (1 - e) * 1.7) * (.25 + .75 * e) * smooth(0, .3, e); const id = j * n + k; if (v > out[id]) out[id] = v; }
    }
  }
  return out;
}
// How far every spot is from the middle of the nearest road, in steps of WIDE / 255 metres and one metre apart: where the wheels go, what is thrown
// to the side of them and how the grass comes back in from the edge is all drawn by this. A loose end counts as farther and farther away
export const WIDE = 6;
export function middle(lines, n, half) {
  const N = n * 2, out = new Uint8Array(N * N).fill(255);
  for (const l of lines) {
    const len = [0]; for (let i = 1; i < l.length; i++) len.push(len[i - 1] + Math.hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z)); const all = len.at(-1), A = l.length > 1 && loose(lines, l, true), B = l.length > 1 && loose(lines, l, false);
    for (let i = 0; i + 1 < l.length; i++) {
      const a = l[i], b = l[i + 1], c = (v) => Math.max(0, Math.min(N - 1, v)), i0 = c(Math.floor(Math.min(a.x, b.x) - WIDE + half)), i1 = c(Math.ceil(Math.max(a.x, b.x) + WIDE + half)), j0 = c(Math.floor(Math.min(a.z, b.z) - WIDE + half)), j1 = c(Math.ceil(Math.max(a.z, b.z) + WIDE + half));
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const [d, t] = off(k - half, j - half, a, b); if (d >= WIDE) continue; const s = len[i] + (len[i + 1] - len[i]) * t, e = Math.min(1, (A ? s : 1e9) / FADE, (B ? all - s : 1e9) / FADE), v = Math.min(255, (d + (1 - e) * 3.4) / WIDE * 255); if (v < out[j * N + k]) out[j * N + k] = v; }
    }
  }
  return out;
}
// the bridge that covers this spot of the ground, if any: there the ground is not broken up into rock
export const spanOver = (bridges, x, z) => bridges?.find((b) => { const [l, s] = onBridge(b, x, z), lime = b.kind === 'lime'; return Math.abs(s) < b.w / 2 + (lime ? 3 : 1.9) && Math.abs(l) < b.len / 2 - (lime ? .8 : -1); });
