// Villages as they grow along a road: one house after the other on both sides, front to the street, barns behind, then kitchen gardens and orchards, and around it all the land that feeds the place.
import { hyp } from './dm.js';
import { mulberry } from './map.js';
// In metres. REACH: from the middle of the road to the nearest corner of a house at the least. LANE: how wide the way stays between a house and whatever stands on the
// other side, or a column of tanks jams there. The first number holds within WIDE metres of the middle of a village, where columns meet. GREEN: how much of the middle stays open: that is where a flag may stand. FAR: from a start to the nearest farm, out of
// range of the guns that stand there from the beginning
const REACH = [11, 9], LANE = [22, 18], WIDE = 46, GREEN = 17, FAR = 112;
// The usual mix, and that of the mountains. first: what there is once in a larger village
const LOW = { first: ['inn'], homes: ['house', 'house2', 'house', 'house2', 'house2'], barn: 'barn' }, HIGH = { first: [], homes: ['chalet', 'chalet', 'chalet', 'barn'], barn: 'barn' },
  /* mud villages have no barns: a second house stands behind the first, on the same yard */ MUD = { first: [], homes: ['mud', 'mudh', 'mud', 'mudh', 'mud'], barn: 'mud', back: .5 };
// m: what map.js knows of the map so far. one(type, cx, cz, face) puts a building, or says no. Houses have no twins here: roads are not turned round exactly, and
// a place that has to suit both sides hardly exists. A hamlet and its twin want the same number of houses instead. Returns the plots
export function settle(m, { one, open, SIZES, high, dry, inn, seed }) {
  const { N, HALF, CELL, roadLines, starts, nodes, oils, places, guns = [] } = m, r = mulberry(seed), kit = dry ? MUD : high ? HIGH : LOW, lots = [], cell = (v) => (v + HALF) / CELL;
  const shut = (x, z) => starts.some((s) => hyp(s.x - x, s.z - z) < 58) || guns.some((s) => hyp(s.x - x, s.z - z) < 74 /* nobody lives in front of a bunker */) || nodes.some((s) => hyp(s.x - x, s.z - z) < 28 /* trucks turn and queue there */) || oils.some((s) => hyp(s.x - x, s.z - z) < 13);
  // one building with its front (or its gable) to the street, as close to it as there is room. nx, nz: from the street to the house
  const put = (t, l, i, nx, nz, out, back = 0) => {
    const { x, z } = l[i];
    const [w, h] = SIZES[t], side = Math.abs(nx) > Math.abs(nz), face = side && w === h ? nx > 0 ? 3 : 1 : nz > 0 ? 2 : 0, deep = (w * Math.abs(nx) + h * Math.abs(nz)) * CELL / 2; let near = REACH[out]; for (let k = Math.max(0, i - 4); k <= Math.min(l.length - 1, i + 4); k++) for (let d = 0; d < LANE[out] - near; d += 2) if (!open(l[k].x - nx * d, l[k].z - nz * d)) near = LANE[out] - d; if (near > 17) return null; // the other side is closed there: stand further back
    for (let k = 0; k < 6; k++) { const d = near + back + deep + k * 1.5, X = x + nx * d, Z = z + nz * d; if (shut(X, Z)) return null; const cx = Math.round(cell(X) - w / 2), cz = Math.round(cell(Z) - h / 2); if (one(t, cx, cz, face)) return { t, cx, cz, w, h, dx: side ? Math.sign(nx) : 0, dz: side ? 0 : Math.sign(nz) }; } return null;
  };
  for (const v of places) {
    let left = v.goal; const first = v.goal > 19 && inn ? [...kit.first] : [], lines = []; for (const l of roadLines) { let run = []; for (const p of [...l, null]) { if (p && hyp(p.x - v.x, p.z - v.z) < v.R) run.push(p); else { if (run.length > 6) lines.push(run); run = []; } } }
    for (const l of lines) if (hyp(l[0].x - v.x, l[0].z - v.z) > hyp(l.at(-1).x - v.x, l.at(-1).z - v.z)) l.reverse(); // from the middle outwards
    for (const reach of [.55, 1]) for (const l of lines) for (const s of [1, -1]) { let run = 0, next = r() * 4; for (let i = 3; i < l.length - 3 && left > 0; i++) {
      const a = l[i - 3], b = l[i + 3], p = l[i], len = hyp(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / len * s, nz = -(b.x - a.x) / len * s, d = hyp(p.x - v.x, p.z - v.z); run += hyp(p.x - l[i - 1].x, p.z - l[i - 1].z); if (run < next) continue; if (d > v.R * reach) break; if (d < (v.green ?? GREEN)) continue;
      const t = first.length ? first[0] : kit.homes[r() * kit.homes.length | 0], out = v.goal > 5 && d < WIDE ? 0 : 1, q = put(t, l, i, nx, nz, out); if (!q) { next = run + 3; continue; } if (first[0] === t) first.shift(); left--; lots.push(q);
      const wide = (q.dx ? q.h : q.w) * CELL; if (t !== kit.barn && r() < (kit.back || .36) && left > 0 && put(kit.barn, l, i, nx, nz, out, (q.dx ? q.w : q.h) * CELL + 9)) { left--; q.yard = 1; }
      run = 0; next = wide + 4 + (r() < .25 ? 9 : r() * 2); /* now and then the way out into the fields */
    } }
  }
  return lots;
}
// Lone farms along the country roads, well away from the villages and from where anybody starts, always two that lie opposite each other
export function farms({ HALF, roadLines, starts, nodes, places }, seed) {
  const r = mulberry(seed + 5), out = [], far = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < HALF - 26 && starts.every((s) => hyp(s.x - x, s.z - z) > FAR) && nodes.every((s) => hyp(s.x - x, s.z - z) > 34) && places.every((s) => hyp(s.x - x, s.z - z) > s.R + 24) && out.every((s) => hyp(s.x - x, s.z - z) > 84);
  for (const l of roadLines) for (let i = 8 + r() * 8 | 0; i < l.length - 8; i += 5) { const { x, z } = l[i]; if (far(x, z) && far(-x, -z) && hyp(x, z) > 42) for (const s of [1, -1]) out.push({ x: x * s, z: z * s, R: 26, goal: 2 + (r() * 2.4 | 0), green: 0 }); }
  return out;
}
// Behind the houses: a kitchen garden, fruit trees in rows, or grass. free(i): nothing stands on this cell. Gives every cell to one use only
export function gardens(m, lots, { free, crop, trees, seed, bare, tree = 5 }) {
  const { N, HALF, CELL } = m, r = mulberry(seed + 9), taken = new Set(), out = [];
  for (const q of lots) {
    const { cx, cz, dx, dz } = q, k = r(), deep = 3 + (r() * 2 | 0); if (q.yard || k > .82) continue; const l = [];
    for (let d = 1; d <= deep; d++) for (let a = 0; a < (dx ? q.h : q.w) + 1; a++) { const x = dx ? (dx > 0 ? cx + q.w - 1 + d : cx - d) : cx + a, z = dx ? cz + a : dz > 0 ? cz + q.h - 1 + d : cz - d, i = z * N + x; if (x > 2 && z > 2 && x < N - 3 && z < N - 3 && free(i) && !taken.has(i)) l.push([x, z, i]); }
    if (l.length < 6) continue; for (const [, , i] of l) taken.add(i); out.push(l);
    if (k < .42 || bare) for (const [x, z] of l) for (let t = 0; t < 1; t++) trees.push({ x: (x + .5) * CELL - HALF + (r() - .5) * .8, z: (z + .5) * CELL - HALF + (r() - .5) * .8, v: tree, s: tree === 4 ? .5 + r() * .26 : .62 + r() * .3, m: r() < .5 ? 1 : 0, t: r(), c: -1 });
    else { const what = r() < .55 ? 2 : 3, way = dx ? 1 : 0; for (const [, , i] of l) { crop.kind[i] = what; crop.rows[i] = way; } }
  }
  return out;
}
// The land around a village where little rain falls: small plots of stubble and ploughed soil with a strip of stones and thorn between them, green ones only where water is
// near. green(x, z): how much water the ground holds, 0 to 1. flat(i): a plough gets there
export function acres(m, places, { crop, flat, green, seed, far = 92 }) {
  const { N, HALF, CELL } = m, r = mulberry(seed + 21), lie = (v) => (v + .5) * CELL - HALF, used = new Uint8Array(N * N); let sum = 0;
  for (const v of places) { const R = far * (.8 + r() * .4), c = [(v.x + HALF) / CELL, (v.z + HALF) / CELL], n = R / CELL;
    for (let k = 0; k < 520; k++) { const long = r() < .5, w = long ? 7 + r() * 7 | 0 : 3 + r() * 3 | 0, h = long ? 3 + r() * 3 | 0 : 7 + r() * 7 | 0, x0 = Math.round(c[0] + (r() * 2 - 1) * n - w / 2), z0 = Math.round(c[1] + (r() * 2 - 1) * n - h / 2); let ok = hyp(x0 + w / 2 - c[0], z0 + h / 2 - c[1]) < n, wet = 0, bad = 0;
      for (let z = z0 - 1; ok && z <= z0 + h; z++) for (let x = x0 - 1; x <= x0 + w; x++) { const i = z * N + x; if (x < 3 || z < 3 || x > N - 4 || z > N - 4 || used[i] || crop.kind[i]) { ok = false; break; } if (!flat(i)) bad++; wet += green(lie(x), lie(z)); }
      if (!ok || bad > w * h * .16) continue; wet /= (w + 2) * (h + 2); const kind = wet > .70 ? r() < .7 ? 3 : 2 : r() < .62 ? 1 : 2; sum++;
      for (let z = z0; z < z0 + h; z++) for (let x = x0; x < x0 + w; x++) { const i = z * N + x; used[i] = 1; if (flat(i)) { crop.kind[i] = kind; crop.rows[i] = long ? 1 : 0; } } } }
  return sum;
}
