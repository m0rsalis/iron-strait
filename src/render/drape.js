// Sheets in the owner's colour over a wall of sandbags, a net or a parapet. The older ones were stiff trays that hovered over whatever lay under them.
// Each is laid like cloth: from its middle it runs outwards along what it finds below, sinks into every gap as far as it can and falls straight down where the wall ends.
import { Vector3 as V3 } from 'three'; import { Relief } from './fit.js'; import { lib } from './models.js';
const CLOTH = { ...lib.M.canvasT, c: lib.rgb(1, 1, 1), f: 2, r: 1, me: 0 }, OVER = .045, DEG = [82, 70, 58, 46, 34, 22, 10, 0, -12, -26, -42, -58, -74].map((d) => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)]);
export const hung = []; // what found nothing to lie on, for the test
// L: [width along the wall, depth over it, x, y, z, turned by, how far it hangs down on either side]
export function drape(k, geo, L) {
  const r = new Relief(geo, 1, 1, .05);
  for (const [w, d, x, y, z, yaw = 0, drop = .5] of L) {
    const C = Math.cos(yaw), S = Math.sin(yaw), high = (a, b) => { let m = 0; for (const e of [-.05, 0, .05]) for (const f of [-.05, 0, .05]) { const h = r.at(x + (a + e) * C + (b + f) * S, z - (a + e) * S + (b + f) * C); if (h < y + .5) m = Math.max(m, h); } return m; };
    const nx = Math.max(6, Math.round(w / .13)), ds = .11, n = Math.max(3, Math.round((d / 2 + drop) / ds)), g = []; const mid = []; for (let i = 0; i <= nx; i++) mid.push(high((i / nx - .5) * w, 0)); const sorted = [...mid].sort((a, b) => a - b); if (sorted[nx >> 1] < y - .45) { hung.push([x, y, z, sorted[nx >> 1]]); continue; }
    for (let i = 0; i <= nx; i++) { const a = (i / nx - .5) * w, row = new Array(2 * n + 1), y0 = mid[i] + OVER; row[n] = [a, 0, y0]; for (const q of [-1, 1]) { let o = 0, h = y0, len = 0; const wave = Math.sin(a * 5.3 + x * 3 + q) * .6 + Math.sin(a * 11.7 + z * 2 + q * 2) * .4, end = 1 - .14 * (1 + Math.sin(a * 4.1 + x + q * 3)) / 2; for (let j = 1; j <= n; j++) { const s = ds * (j === n ? end : 1); let k = DEG[DEG.length - 1]; for (const c of DEG) { const o2 = o + c[0] * s, h2 = h - c[1] * s; if (h2 >= high(a, q * o2) + OVER && h2 - (h2 - h) / 2 >= high(a, q * (o + c[0] * s / 2)) + OVER * .6) { k = c; break; } } o += k[0] * s; h = Math.max(.04, h - k[1] * s); len += k[1] > .7 ? s : 0; /* what hangs free falls in folds, deeper towards the hem */ row[n + q * j] = [a * (1 + len * .05), q * (o + Math.max(0, .5 + .5 * wave) * len * .16), h]; } } g.push(row); }
    const P = g.map((row, i) => row.map((p, j) => { const l = [g[Math.max(0, i - 1)][j], p, g[Math.min(nx, i + 1)][j]], h = Math.max(p[2], (l[0][2] + 2 * p[2] + l[2][2]) / 4), b = (l[0][1] + 2 * p[1] + l[2][1]) / 4; return new V3(x + p[0] * C + b * S, h, z - p[0] * S + b * C); }));
    const N = P.map((row, i) => row.map((_, j) => new V3().crossVectors(P[i][Math.min(2 * n, j + 1)].clone().sub(P[i][Math.max(0, j - 1)]), P[Math.min(nx, i + 1)][j].clone().sub(P[Math.max(0, i - 1)][j])).normalize()));
    for (let i = 0; i < nx; i++) for (let j = 0; j < 2 * n; j++) { k.tri(P[i][j], P[i][j + 1], P[i + 1][j + 1], CLOTH, 0, N[i][j], N[i][j + 1], N[i + 1][j + 1]); k.tri(P[i][j], P[i + 1][j + 1], P[i + 1][j], CLOTH, 0, N[i][j], N[i + 1][j + 1], N[i + 1][j]); }
  }
  return k;
}
