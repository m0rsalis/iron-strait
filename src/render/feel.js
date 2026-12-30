// Feels the skin of a scan with straight rays, so that windows, joints and covers can be laid exactly on it: a flat box set at a guessed height floats or drowns.
export function feel(geo) {
  const P = geo.attributes.position.array, I = geo.index?.array || Uint32Array.from({ length: P.length / 3 }, (_, i) => i), n = I.length / 3, B = new Float32Array(n * 6);
  for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) { const v = [0, 1, 2].map((k) => P[I[t * 3 + k] * 3 + e]); B[t * 6 + e] = Math.min(...v); B[t * 6 + 3 + e] = Math.max(...v); }
  // the outermost point of the skin on the line along axis a through (u, w), coming from the side s; undefined where the line meets nothing
  const cast = (a, s, u, w) => { const b = (a + 1) % 3, c = (a + 2) % 3; let best;
    for (let t = 0; t < n; t++) { const o = t * 6; if (u < B[o + b] || u > B[o + 3 + b] || w < B[o + c] || w > B[o + 3 + c]) continue; const i = I[t * 3] * 3, j = I[t * 3 + 1] * 3, k = I[t * 3 + 2] * 3, ub = P[j + b] - P[i + b], uc = P[j + c] - P[i + c], vb = P[k + b] - P[i + b], vc = P[k + c] - P[i + c], d = ub * vc - uc * vb; if (Math.abs(d) < 1e-9) continue;
      const pb = u - P[i + b], pc = w - P[i + c], q = (pb * vc - pc * vb) / d, r = (ub * pc - uc * pb) / d; if (q < -1e-6 || r < -1e-6 || q + r > 1 + 1e-6) continue; const h = P[i + a] + q * (P[j + a] - P[i + a]) + r * (P[k + a] - P[i + a]); if (best === undefined || h * s > best * s) best = h; } return best; };
  return { side: (s, y, z) => cast(0, s, y, z), top: (x, z) => cast(1, 1, z, x), under: (x, z) => cast(1, -1, z, x), front: (x, y) => cast(2, 1, x, y) };
}
import { Vector3 as V3 } from 'three';
const N = 1e-4;
// Lays covers on that skin. view: 'top' takes [x, z], 'front' [x, y], a side (1 its left, -1 its right) [z, y].
export const cover = (k, F) => {
  const eye = { top: (a, b, d) => { const h = F.top(a, b); return h === undefined ? null : new V3(a, h + d, b); }, front: (a, b, d) => { const h = F.front(a, b); return h === undefined ? null : new V3(a, b, h + d); } }, out = { top: new V3(0, 1, 0), front: new V3(0, 0, 1) };
  const at = (v) => eye[v] || ((a, b, d) => { const h = F.side(v, b, a); return h === undefined ? null : new V3(h + v * d, b, a); }), dir = (v) => out[v] || new V3(v, 0, 0), A = new V3(), B = new V3();
  const face = (v, q, m) => { if (q.some((p) => !p)) return 0; A.subVectors(q[2], q[0]).cross(B.subVectors(q[3], q[1])); if (A.lengthSq() < N * N) return 0; k.quad(...(A.dot(dir(v)) < 0 ? [q[0], q[3], q[2], q[1]] : q), m); return 1; };
  // a sheet between four corners, in order around it, cut into n by l pieces that follow the curve
  const sheet = (v, c, m, d = .02, n = 4, l = 2) => { const f = at(v), P = (i, j) => { const u = i / n, w = j / l, [a, b, e, g] = c; return f((a[0] * (1 - u) + b[0] * u) * (1 - w) + (g[0] * (1 - u) + e[0] * u) * w, (a[1] * (1 - u) + b[1] * u) * (1 - w) + (g[1] * (1 - u) + e[1] * u) * w, d); }; let s = 0;
    // a scan has holes: a ray that falls through one lands deep inside. Such a point takes the depth of its neighbours, so the sheet bridges the hole
    const ax = v === 'top' ? 'y' : v === 'front' ? 'z' : 'x', G = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= l; j++) G.push(P(i, j)); const h = G.filter(Boolean).map((p) => p[ax]).sort((p, q) => p - q), mid = h[h.length >> 1], deep = (p) => p && Math.abs(p[ax] - mid) > .7, W = l + 1;
    G.map((p, i) => { if (!deep(p)) return; const r = i / W | 0, t = i % W, near = [r > 0 && G[i - W], r < n && G[i + W], t > 0 && G[i - 1], t < l && G[i + 1]].filter((q) => q && !deep(q)); return [p, near.length ? near.reduce((x, q) => x + q[ax], 0) / near.length : mid]; }).forEach((q) => { if (q) q[0][ax] = q[1]; });
    for (let i = 0; i < n; i++) for (let j = 0; j < l; j++) s += face(v, [G[i * W + j], G[(i + 1) * W + j], G[(i + 1) * W + j + 1], G[i * W + j + 1]], m); return s; };
  const rect = (v, a0, b0, a1, b1, m, d, n, l) => sheet(v, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], m, d, n, l);
  const disc = (v, a, b, r, m, d = .02, n = 12) => { const f = at(v), P = (i) => f(a + Math.cos(i / n * Math.PI * 2) * r, b + Math.sin(i / n * Math.PI * 2) * r, d); let s = 0; const o = f(a, b, d); for (let i = 0; i < n; i += 2) s += face(v, [o, P(i), P(i + 1), P(i + 2)], m); return s; };
  // a joint: a thin dark line from point to point; ring: the outline of a sheet
  const line = (v, p, q, m, w = .05, d = .012, n = 5) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = -(q[1] - p[1]) / l * w / 2, y = (q[0] - p[0]) / l * w / 2; return sheet(v, [[p[0] + x, p[1] + y], [q[0] + x, q[1] + y], [q[0] - x, q[1] - y], [p[0] - x, p[1] - y]], m, d, n, 1); };
  const ring = (v, c, m, w, d) => c.reduce((s, p, i) => s + line(v, p, c[(i + 1) % c.length], m, w, d), 0);
  return { sheet, rect, disc, line, ring, on: (v, a, b, d = 0) => at(v)(a, b, d) };
};
