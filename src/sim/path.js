// Grid A* with reusable typed buffers. cost(i, from) returns a positive multiplier or 0 for blocked.
let cap = 0, g, came, stamp, closed, heap, hf, gen = 0;
function ensure(n) { if (n <= cap) return; cap = n; g = new Float32Array(n); came = new Int32Array(n); stamp = new Uint32Array(n); closed = new Uint32Array(n); heap = new Int32Array(n * 4); hf = new Float32Array(n * 4); }
export function astar(N, sx, sz, tx, tz, cost, maxNodes = 9000, hw = 1) {
  ensure(N * N); gen++;
  const start = sz * N + sx, goal = tz * N + tx; let size = 0, best = start, bestH = Infinity, seen = 0;
  const H = (i) => { const dx = Math.abs(i % N - tx), dz = Math.abs((i / N | 0) - tz); return (Math.max(dx, dz) + .414 * Math.min(dx, dz)) * hw; };
  const push = (i, f) => { let k = size++; while (k > 0) { const p = k - 1 >> 1; if (hf[p] <= f) break; heap[k] = heap[p]; hf[k] = hf[p]; k = p; } heap[k] = i; hf[k] = f; };
  const pop = () => { const r = heap[0]; size--; if (size > 0) { const i = heap[size], f = hf[size]; let k = 0; for (;;) { let l = k * 2 + 1; if (l >= size) break; if (l + 1 < size && hf[l + 1] < hf[l]) l++; if (hf[l] >= f) break; heap[k] = heap[l]; hf[k] = hf[l]; k = l; } heap[k] = i; hf[k] = f; } return r; };
  g[start] = 0; stamp[start] = gen; came[start] = -1; push(start, H(start));
  while (size) {
    const i = pop(); if (closed[i] === gen) continue; closed[i] = gen;
    if (i === goal) { best = i; break; }
    const h = H(i); if (h < bestH) { bestH = h; best = i; }
    if (++seen > maxNodes) break;
    const x = i % N, z = i / N | 0;
    for (let d = 0; d < 8; d++) {
      const dx = DX[d], dz = DZ[d], nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const j = nz * N + nx; if (closed[j] === gen) continue;
      const c = cost(j, i); if (!c) continue;
      if (dx && dz && (!cost(z * N + nx, i) || !cost(nz * N + x, i))) continue;
      const ng = g[i] + c * (dx && dz ? 1.414 : 1);
      if (stamp[j] !== gen || ng < g[j]) { stamp[j] = gen; g[j] = ng; came[j] = i; push(j, ng + H(j)); }
    }
  }
  if (size >= cap * 4 - 8) return null;
  if (best === start) return goal === start ? [start] : null;
  const out = []; for (let i = best; i !== -1; i = came[i]) out.push(i);
  out.reverse(); out.partial = best !== goal; return out;
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
