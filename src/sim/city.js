// The city: an island with a grid of streets, laid out in cells of 4 m so that every wall stands exactly on the grid the armies move on.
// Point-symmetric like every other map. Avenues run along z every 72 m, streets along x every 56 m, all 16 m from wall to wall:
// 12 m of asphalt and a pavement on either side. src/render/terrain.js draws kerbs and markings from the same numbers.
import { hyp } from './dm.js'; import { blocks } from './segments.js';
export const AVE = 72, STR = 56, QX = 248, QZ = 268;

const SZ = { shop: [3, 2], flats: [3, 3], office: [3, 3], high: [4, 4], row: [4, 4], church: [3, 3], oil: [2, 2] };
// whole blocks built as one: a tenement around a court. [middle of the block, plan], and the same on the other side of the town
const WHOLE = [[-108, -112, ['#=#', '#.#']], [108, -112, ['#.#', '#=#']], [36, -168, ['#=#', '#.#']], [-180, -56, ['#.#', '#=#']]];
// what stands along the north and the south side of a block, 14 cells wide and 10 deep; a number leaves that many cells free
const ROWS = {
  core: [['high', 1, 'office', 1, 'office'], ['office', 1, 'high', 1, 'flats'], ['office', 1, 'office', 1, 'high'], ['high', 2, 'high']],
  mid: [['flats', 'flats', 1, 'office', 1, 'shop'], ['office', 1, 'flats', 'flats', 'shop'], ['shop', 'flats', 1, 'flats', 'flats'], ['flats', 1, 'shop', 'shop', 'flats']],
  low: [['shop', 'shop', 1, 'flats', 'shop'], ['flats', 'shop', 1, 'shop', 'shop'], ['shop', 1, 'flats', 'flats', 2]],
};

export function generateCity(def, { N, HN, HALF, CELL, mulberry, smooth, heightAt }) {
  const rnd = mulberry(def.seed * 7919), SIZE = N * CELL, cell = (v) => Math.min(N - 2, Math.max(1, Math.floor((v + HALF) / CELL)));
  const starts = [{ x: -186, z: 170 }, { x: 186, z: -170 }, { x: -186, z: -170 }, { x: 186, z: 170 }];
  const nodes = [], pair = (x, z, amt) => nodes.push({ x, z, amt }, { x: -x, z: -z, amt });
  pair(-132, 150, 36000); pair(-132, -150, 36000); pair(-108, 56, 32000); pair(-36, 224, 32000); pair(108, 56, 32000);
  const oils = [{ x: -180, z: 0 }, { x: -36, z: 112 }], village = { x: 0, z: 0, r: 40, h: 3 };
  const near = (l, x, z, r) => l.some((p) => hyp(p.x - x, p.z - z) < r), sym = (l) => [...l, ...l.map((p) => ({ x: -p.x, z: -p.z }))];
  const inPark = (x, z, m = 0) => Math.abs(x) < 64 + m && Math.abs(z) < 20 + m;

  // the island: level ground behind a quay wall, corners cut off, five piers on either side
  const H = new Float32Array(HN * HN), road = new Float32Array(HN * HN), paved = new Float32Array(HN * HN);
  const inside = (x, z) => Math.min(QX - Math.abs(x), QZ - Math.abs(z), (462 - Math.abs(x) - Math.abs(z)) * .7071);
  const pier = (x, z) => Math.abs(x) < QX + 9 && Math.abs(x) > QX - 8 && [-112, -56, 0, 56, 112].some((c) => Math.abs(z - c) <= 7);
  const street = (x, z) => { const a = Math.abs(((x + AVE / 2) % AVE + AVE) % AVE - AVE / 2), s = Math.abs((z % STR + STR) % STR - STR / 2); return Math.min(a, s); };
  const lawn = (x, z) => starts.some((p) => { const a = (p.x - x) * (p.x - x) / 2809, b = (p.z - z) * (p.z - z) / 2500; return a * a * a + b * b * b < 1; }); // the green of a base has the shape of the blocks around it, not of a coin
  const lot = (x, z) => lawn(x, z) || near(nodes, x, z, 15);
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
    const x = i * 2 - HALF, z = j * 2 - HALF, k = j * HN + i, d = inside(x, z), land = d >= 0 || pier(x, z);
    H[k] = land ? 3 : -6.5; if (!land) continue;
    const st = street(x, z) <= 8 && !near(starts, x, z, 48) && !near(nodes, x, z, 11) && !inPark(x, z) && d > 4; road[k] = st ? 1 : 0;
    paved[k] = lot(x, z) && !st || inPark(x, z) ? 0 : 1;
  }

  const n2 = N * N, block = new Uint8Array(n2), nobuild = new Uint8Array(n2), forest = new Float32Array(n2), roadCell = new Uint8Array(n2);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = z * N + x, k = z * 2 * HN + x * 2; let lo = 1e9; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) lo = Math.min(lo, H[k + a * HN + b]);
    if (lo < .25 || x < 1 || z < 1 || x > N - 2 || z > N - 2) block[i] = nobuild[i] = 1; if (road[(z * 2 + 1) * HN + x * 2 + 1] > .4) roadCell[i] = 1;
  }

  const neutral = [], used = new Uint8Array(n2);
  const fits = (t, cx, cz) => { const [w, h] = SZ[t]; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = (cz + z) * N + cx + x; if (used[i] || nobuild[i] || roadCell[i]) return false; } const X = (cx + w / 2) * CELL - HALF, Z = (cz + h / 2) * CELL - HALF; return !near(starts, X, Z, 64) && (t === 'oil' || !near(nodes, X, Z, 24)); };
  const mark = (t, cx, cz, rot, face, f) => { const [w, h] = SZ[t]; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) used[(cz + z) * N + cx + x] = 1; neutral.push(f === undefined ? { t, cx, cz, rot, face } : { t, cx, cz, rot, face, f }); };
  const both = (t, cx, cz, face) => { const [w, h] = SZ[t], mx = N - cx - w, mz = N - cz - h; if (!fits(t, cx, cz) || !fits(t, mx, mz)) return; mark(t, cx, cz, 0, face); mark(t, mx, mz, 1, (face + 2) & 3); };
  oils.forEach((o) => both('oil', cell(o.x) - 1, cell(o.z) - 1, 0));
  both('church', N / 2 - 13, N / 2 - 1, 0);
  for (const [x, z, plan] of WHOLE) blocks('row', plan, cell(x) - 6, cell(z) - 4, SZ.row, N, fits, mark);
  for (const bz of [-224, -168, -112, -56, 0]) for (const bx of [-180, -108, -36, 36, 108, 180]) {
    if (bz === 0 && bx > 0 || inPark(bx, bz)) continue; if (near(sym(oils), bx, bz, 10)) continue;
    const c = hyp(bx * .9, bz), kind = c < 135 ? 'core' : c < 215 && rnd() < .8 ? 'mid' : 'low', x0 = cell(bx) - 7, z0 = cell(bz) - 5;
    for (const south of [0, 1]) { const row = ROWS[kind][rnd() * ROWS[kind].length | 0], L = row.reduce((s, t) => s + (typeof t === 'number' ? t : SZ[t][0]), 0); let x = x0 + (14 - L >> 1); for (const t of rnd() < .5 ? row : row.slice().reverse()) { if (typeof t === 'number') { x += t; continue; } const [w, h] = SZ[t]; both(t, x, south ? z0 + 10 - h : z0, south ? 0 : 2); x += w; } }
  }
  for (const n of nodes) { const x = cell(n.x), z = cell(n.z); for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) nobuild[(z + q) * N + x + p] = 1; }

  // containers stacked along the quays: solid, so they give cover and narrow the way between avenue and water
  const props = []; for (let z = -232; z < 0; z += 11) { if (Math.abs(Math.abs(z) % 56) < 13 || Math.abs(Math.abs(z) % 56) > 43 || rnd() < .3) continue; for (const x of [-236, 236]) { if (near(starts, x, z, 66) || inside(x, z) < 8) continue; for (const q of [1, -1]) { const cx = cell(x * q), cz = cell(z * q); if (q > 0 ? cx < 0 : 0) continue; props.push({ n: 'cont', x: x * q, z: z * q, c: rnd() * 5 | 0, up: rnd() < .45 }); for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const X = cell(x * q + 2 + a * 4), Z = cell(z * q + 2 + b * 4), i = Z * N + X; if (b === 0 || true) block[i] = nobuild[i] = 1; } } } }

  // a park in the middle and a tree here and there along the pavements
  const trees = [], tree = (x, z, s) => { if (used[cell(z) * N + cell(x)]) return; for (const q of [1, -1]) trees.push({ x: x * q, z: z * q, v: rnd() < .6 ? 5 : 6, s: s * (.8 + rnd() * .4), m: rnd() < .5 ? 1 : 0, t: rnd(), c: -1 }); };
  for (let k = 0; k < 42; k++) { const x = -62 + rnd() * 124, z = -18 + rnd() * 18; if (Math.abs(x) > 5 && hyp(x, z) > 12) tree(x, z, 1.7); }
  for (let z = -240; z < 0; z += 14) for (const a of [-216, -144, -72, 0, 72, 144, 216]) for (const s of [-7.1, 7.1]) { const x = a + s, q = Math.abs((z % STR + STR) % STR - STR / 2); if (q < 13 || rnd() < .55 || inPark(x, z, 4) || near(starts, x, z, 58) || near(nodes, x, z, 20) || inside(x, z) < 6) continue; tree(x, z, 1.05); }
  neutral.sort((a, b) => b.cx + b.cz - a.cx - a.cz || b.cx - a.cx); // nearest to the camera first: walls behind walls are then never painted
  return { def, city: true, paved, crop: null, N, SIZE, HN, HALF, H, road, roadLines: [], roadCell, block, nobuild, forest, trees, props, rocks: [], neutral, nodes, starts, village, hamlets: [], flats: [...starts.map((s) => ({ ...s, r: 52, h: 3 })), village] };
}
