// Krasny Val: a Moscow district in a bend of the river, on the same net of streets as the other city (city.js), so that kerbs and paint fit.
// Four bases on either bank, three bridges, rows of panel flats between the avenues, a square with a tower at both ends of the middle bridge
// and the ring railway along the two outer edges. Point-symmetric like every other map.
import { hyp, sin } from './dm.js';
import { AVE, STR } from './city.js';

const SZ = { panel: [5, 3], point: [4, 4], mag: [4, 3], stal: [5, 5], oil: [2, 2], wtower: [2, 2], t34: [2, 2], halt: [4, 2] };
// one side of a block, 14 cells wide; a number leaves that many cells free
const ROWS = [['panel', 1, 'panel'], ['panel', 'mag', 'panel'], ['point', 2, 'panel', 1], ['panel', 3, 'point'], ['mag', 1, 'panel', 1], ['point', 5, 'point']];
export const BRIDGES = [-216, 0, 216], RAIL = 279;
export const river = (x) => 24 * sin(x * .0145444); // where its middle runs: straight through under all three bridges
const HW = 17;

export function krasnyVal(def, { N, HN, HALF, CELL, mulberry, smooth }) {
  const rnd = mulberry(def.seed * 7919), SIZE = N * CELL, cell = (v) => Math.min(N - 2, Math.max(1, Math.floor((v + HALF) / CELL)));
  const starts = [], start = (x, z) => starts.push({ x, z }, { x: -x, z: -z }); start(-222, -176); start(222, -176); start(-72, -206); start(72, -206);
  const nodes = [], pair = (x, z, amt) => nodes.push({ x, z, amt }, { x: -x, z: -z, amt });
  pair(-258, -128, 36000); pair(258, -128, 36000); pair(-112, -244, 36000); pair(112, -244, 36000); pair(-252, -50, 32000); pair(252, -50, 32000); pair(0, -56, 32000);
  const oils = [{ x: -180, z: -112 }, { x: 180, z: -112 }], village = { x: 0, z: 0, r: 20, h: 3 };
  const near = (l, x, z, r) => l.some((p) => hyp(p.x - x, p.z - z) < r), wet = (x, z) => HW - Math.abs(z - river(x)) * .96; // metres into the water
  const deck = (x, z, m = 0) => BRIDGES.some((b) => Math.abs(x - b) <= 8 + m) && Math.abs(z) < 24, square = (x, z, m = 0) => Math.abs(x) < 38 + m && Math.abs(Math.abs(z) - 56) < 21 + m, tower = (x, z, m = 0) => Math.abs(x) < 22 + m && Math.abs(Math.abs(z) - 112) < 20 + m;

  const bed = (w) => 3 - 9.5 * smooth(-1, 1.6, w), H = new Float32Array(HN * HN), road = new Float32Array(HN * HN), paved = new Float32Array(HN * HN);
  const street = (x, z) => { const a = Math.abs(((x + AVE / 2) % AVE + AVE) % AVE - AVE / 2), s = Math.abs((z % STR + STR) % STR - STR / 2); return Math.min(a, s); };
  const lawn = (x, z) => starts.some((p) => { const a = (p.x - x) * (p.x - x) / 2601, b = (p.z - z) * (p.z - z) / 2209; return a * a * a + b * b * b < 1; }), yard = (x, z) => { const a = Math.abs(((x % AVE) + AVE) % AVE - AVE / 2), b = Math.abs(((z + STR / 2) % STR + STR) % STR - STR / 2); return a < 25 && b < 7; }; // the green between two rows of flats
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
    const x = i * 2 - HALF, z = j * 2 - HALF, k = j * HN + i, w = wet(x, z), over = deck(x, z), rail = Math.abs(z) > RAIL - 9;
    H[k] = over ? 3 : bed(w); if (w > -1 && !over) continue;
    const st = street(x, z) <= 8 && Math.abs(x) < 282 && !near(starts, x, z, 46) && !near(nodes, x, z, 11) && !tower(x, z) && !rail && !(Math.abs(x) > 264 && x * z > 0 && Math.abs(Math.abs(z) - 176) < 40) && (w < -5 || over); road[k] = st ? 1 : 0;
    paved[k] = !st && (lawn(x, z) || i < 2 || i > HN - 3 /* the edge is repeated for ever outside: snow, no paving */ || near(nodes, x, z, 13) && !square(x, z) || rail || yard(x, z) && !square(x, z) && !tower(x, z) && w < -9) ? 0 : 1;
  }

  const n2 = N * N, block = new Uint8Array(n2), nobuild = new Uint8Array(n2), forest = new Float32Array(n2), roadCell = new Uint8Array(n2);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = z * N + x, k = z * 2 * HN + x * 2, X = (x + .5) * CELL - HALF, Z = (z + .5) * CELL - HALF; let lo = 1e9; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) lo = Math.min(lo, H[k + a * HN + b]);
    if (lo < 2.4 || Math.abs(Z) > RAIL - 7 || x < 1 || z < 1 || x > N - 2 || z > N - 2) block[i] = nobuild[i] = 1; if (deck(X, Z, 4)) nobuild[i] = 1; if (road[(z * 2 + 1) * HN + x * 2 + 1] > .4) roadCell[i] = 1;
  }

  const neutral = [], used = new Uint8Array(n2);
  const fits = (t, cx, cz, far = 62) => { const [w, h] = SZ[t]; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = (cz + z) * N + cx + x; if (used[i] || nobuild[i] || roadCell[i] || wet((cx + x + .5) * CELL - HALF, (cz + z + .5) * CELL - HALF) > -9) return false; } const X = (cx + w / 2) * CELL - HALF, Z = (cz + h / 2) * CELL - HALF; return !near(starts, X, Z, far) && (t === 'oil' || !near(nodes, X, Z, 23)); };
  const mark = (t, cx, cz, rot, face) => { const [w, h] = SZ[t]; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) used[(cz + z) * N + cx + x] = 1; neutral.push({ t, cx, cz, rot, face }); };
  const both = (t, cx, cz, face, far) => { const [w, h] = SZ[t], mx = N - cx - w, mz = N - cz - h; if (!fits(t, cx, cz, far) || !fits(t, mx, mz, far)) return false; mark(t, cx, cz, 0, face); mark(t, mx, mz, 1, (face + 2) & 3); return true; };
  const at = (t, x, z, face, far) => both(t, Math.round((x + HALF) / CELL - SZ[t][0] / 2), Math.round((z + HALF) / CELL - SZ[t][1] / 2), face, far);
  oils.forEach((o) => at('oil', o.x, o.z, 0)); at('stal', 2, -110, 0); at('mag', 52, -70, 0); at('mag', -52, -70, 0); at('mag', 52, -42, 2); at('mag', -52, -42, 2); at('t34', 156, -124, 0, 40); at('wtower', 20, -212, 0, 40); at('halt', 24, -228, 0, 40);
  // what is solid but no building: floodlights and terraces of the stadium, chimneys and wall of the factory, garages
  const props = [], solid = (n, x, z, ry, w, h) => { const c = []; for (const q of [1, -1]) for (let Z = -h / 2 + 2; Z < h / 2; Z += 4) for (let X = -w / 2 + 2; X < w / 2; X += 4) { const i = cell(z * q + Z) * N + cell(x * q + X); if (used[i] || roadCell[i]) return; c.push(i); } for (const i of c) { block[i] = nobuild[i] = 1; used[i] = 1; } for (const q of [1, -1]) props.push({ n, x: x * q, z: z * q, ry: ry + (q < 0 ? 3.14159 : 0) }); };
  for (const [x, z, ry] of [[-266, -226, .8], [-178, -226, -.8], [-266, -150, 2.4], [-178, -150, -2.4]]) solid('flood', x, z, ry, 4, 4); for (let z = -206; z <= -146; z += 12) solid('stand', -276, z, 0, 8, 12);
  for (const z of [-216, -232]) solid('chimney', -20, z, 0, 8, 8); for (let x = -108; x < -30; x += 8) solid('wall', x, -262, 0, 8, 4); for (const x of [118, 130]) for (const [z, ry] of [[-176, 0], [-156, 3.14159]]) solid('garage', x, z, ry, 12, 8);
  for (const bz of [-224, -168, -112, -56]) for (const bx of [-252, -180, -108, -36, 36, 108, 180, 252]) {
    if (bz === -56 && Math.abs(bx) === 36) continue; const x0 = cell(bx) - 7, z0 = cell(bz) - 5;
    for (const south of [0, 1]) { const row = ROWS[rnd() * ROWS.length | 0]; let x = x0; for (const t of rnd() < .5 ? row : row.slice().reverse()) { if (typeof t === 'number') { x += t; continue; } const [w, h] = SZ[t], z = south ? z0 + 10 - h : z0; if (!tower((x + w / 2) * CELL - HALF, (z + h / 2) * CELL - HALF, w * 2 - 4)) both(t, x, z, south ? 0 : 2); x += w; } }
  }
  for (const n of nodes) { const x = cell(n.x), z = cell(n.z); for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) nobuild[(z + q) * N + x + p] = 1; }

  // poplars along the pavements, birches in the yards, a park behind the third base
  const trees = [], tree = (x, z, s) => { for (const q of [1, -1]) if (used[cell(z * q) * N + cell(x * q)] || road[Math.round((z * q + HALF) / 2) * HN + Math.round((x * q + HALF) / 2)] || wet(x * q, z * q) > -5) return; for (const q of [1, -1]) trees.push({ x: x * q, z: z * q, v: rnd() < .55 ? 5 : 6, s: s * (.8 + rnd() * .4), m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 }); };
  for (let k = 0; k < 420; k++) { const x = -284 + rnd() * 568, z = -266 + rnd() * 250; if (yard(x, z) && !square(x, z) && !tower(x, z) && !near(starts, x, z, 50) && !near(nodes, x, z, 17)) tree(x, z, 1.25); }
  for (let k = 0; k < 70; k++) { const a = rnd() * 6.2832, r = 50 + rnd() * 16, x = 222 + r * sin(a), z = -176 + r * .92 * sin(a + 1.5708); if (x < 284 && z > -266 && !near(nodes, x, z, 17)) tree(x, z, 1.6); }
  for (let z = -258; z < 0; z += 13) for (const a of [-216, -144, -72, 0, 72, 144, 216]) for (const s of [-7.1, 7.1]) { const x = a + s, q = Math.abs((z % STR + STR) % STR - STR / 2); if (q < 13 || rnd() < .5 || square(x, z, 4) || tower(x, z, 2) || near(starts, x, z, 56) || near(nodes, x, z, 18)) continue; tree(x, z, 1.05); }
  neutral.sort((a, b) => b.cx + b.cz - a.cx - a.cz || b.cx - a.cx); // nearest to the camera first: walls behind walls are then never painted
  const bridges = BRIDGES.map((x) => ({ x, z: 0, ux: 0, uz: 1, len: 38, w: 16, h: 3, kind: 'beton' }));
  const lines = [-1, 1].map((s) => ({ z: s * RAIL, h: 3, gaps: [], cross: [], train: [-250, -231, -212, -193, -60, -41, -22, 40, 61, 82, 103, 190, 209].map((x, i) => [['gwag', 'gwag', 'gtank', 'gflat'][(i * 7 + (i > 6)) % 4], x * -s, i % 3 === 2 ? s : -s]) }));
  return { def, city: true, krasny: true, beyond: (x, z) => bed(wet(Math.max(-HALF, Math.min(HALF, x)), z)), /* the river goes straight on past the edge */ bridges, lines, paved, crop: null, N, SIZE, HN, HALF, H, road, roadLines: [], roadCell, block, nobuild, forest, trees, props, rocks: [], neutral, nodes, starts, village, hamlets: [], flats: [...starts.map((s) => ({ ...s, r: 50, h: 3 })), village] };
}
