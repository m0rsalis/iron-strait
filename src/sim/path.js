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
// The same search for everybody on the ground, over and over: what each square costs then stands in a list and need not be asked for, which makes it twice as quick. Finds the very same ways.
export const load = { n: 0, shores: 0 }; // n: squares looked at since somebody set this to nought: what a step spends on ways, see step in world.js. shores: how often shore() has been asked
export function trail(N, sx, sz, tx, tz, C, maxNodes, hw) {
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
      const c = C[j]; if (!c) continue;
      if (dx && dz && (!C[z * N + nx] || !C[nz * N + x])) continue;
      const ng = g[i] + c * (dx && dz ? 1.414 : 1);
      if (stamp[j] !== gen || ng < g[j]) { stamp[j] = gen; g[j] = ng; came[j] = i; push(j, ng + H(j)); }
    }
  }
  load.n += seen; if (size >= cap * 4 - 8) return null;
  if (best === start) return goal === start ? [start] : null;
  const out = []; for (let i = best; i !== -1; i = came[i]) out.push(i);
  out.reverse(); out.partial = best !== goal; return out;
}
// What every square costs, for men, tracks and wheels, and which squares hang together. Made anew when anything has been built, dug or blown up since. Lives outside of the world: it follows from
// the squares alone, so everybody in a match has the same, also who joined late
let was = null, road = null, sets = null;
export function costs(N, bl, rc, [WIRE, BAGS, DITCH, PAVE]) {
  let same = was && road === rc && was.length === bl.length; if (same) for (let i = 0; i < bl.length; i++) if (was[i] !== bl[i]) { same = false; break; } if (same) return sets;
  const n = bl.length; if (!was || was.length !== n) { was = new Uint8Array(n); sets = { foot: new Float64Array(n), track: new Float64Array(n), wheel: new Float64Array(n), own: new Float64Array(n), men: new Int32Array(n), cars: new Int32Array(n) }; } was.set(bl); road = rc; const { foot, track, wheel } = sets;
  for (let i = 0; i < n; i++) { const b = bl[i]; foot[i] = b === 0 || b === 5 || b === BAGS || b === DITCH ? 1 : b === 2 || b === PAVE ? 1.5 : b === WIRE ? 5 : 0; const c = b === DITCH ? 3 : b === WIRE || b === BAGS ? 4 : b === PAVE ? 1.6 : b ? 0 : -1; track[i] = c < 0 ? rc[i] ? .88 : 1 : c; wheel[i] = c < 0 ? rc[i] ? .72 : 1 : c; }
  parts(N, foot, sets.men); parts(N, track, sets.cars); return sets;
}
// gives every piece of land that can be crossed without leaving it a number of its own. Nobody slips through between two corners, so the four sides are enough
let line = null;
function parts(N, C, out) {
  const n = C.length; if (!line || line.length < n) line = new Int32Array(n); out.fill(0); let k = 0; for (let s = 0; s < n; s++) { if (!C[s] || out[s]) continue; out[s] = ++k; let a = 0, b = 0; line[b++] = s;
    while (a < b) { const i = line[a++], x = i % N; if (x > 0 && C[i - 1] && !out[i - 1]) { out[i - 1] = k; line[b++] = i - 1; } if (x < N - 1 && C[i + 1] && !out[i + 1]) { out[i + 1] = k; line[b++] = i + 1; } if (i >= N && C[i - N] && !out[i - N]) { out[i - N] = k; line[b++] = i - N; } if (i < n - N && C[i + N] && !out[i + N]) { out[i + N] = k; line[b++] = i + N; } } }
}
// Of the land that somebody can reach, the square nearest to a place he cannot. Of two that are equally near, the one nearer to him
export function shore(N, lab, k, sx, sz, tx, tz) {
  load.shores++; let best = -1, h = Infinity, e = Infinity; for (let i = 0; i < lab.length; i++) { if (lab[i] !== k) continue; const x = i % N, z = (i - x) / N, a = Math.abs(x - tx), b = Math.abs(z - tz), q = Math.max(a, b) + .414 * Math.min(a, b); if (q > h) continue; const f = (x - sx) * (x - sx) + (z - sz) * (z - sz); if (q < h || f < e) { h = q; e = f; best = i; } } return best;
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
