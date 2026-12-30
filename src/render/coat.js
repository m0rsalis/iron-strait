// The owner's colour is paint on parts the vehicle really has: its hatches, louvres, bins, skirts, doors. Nothing is stuck on, so nothing can hang in the air or be pierced.
// The parts were picked by hand on drawings of the models (tools/models/plan.mjs). A region is cut out of the surface with straight edges, and what lies inside keeps its texture, its dents and its dirt.
//
//   ['t', x0, z0, x1, z1]    seen from above           ['c', x, z, r]    a round lid          ['s', z0, y0, z1, y1]    on both flanks
// A last entry of 1 means: on the turret. Metres in the axes of the model, z ahead.
import * as THREE from 'three'; import { lib } from './models.js'; import { Relief } from './fit.js'; import { Kit } from './kit.js';
export const COAT = {
  tank0: [['t', -.72, -1.92, -.04, -.93, 1], ['t', -.02, -1.92, .66, -.93, 1], ['c', .5, -.27, .43, 1], ['s', 2.35, .68, 3.55, 1.30], ['s', -2.55, .68, -1.35, 1.30]],
  tank1: [['t', -.96, -1.88, .93, -1.24], ['c', -.52, -.03, .33, 1], ['c', .50, -.20, .28, 1], ['t', -1.16, -3.66, -.05, -3.12], ['t', .06, -3.66, 1.16, -3.12], ['s', 1.45, 1.12, 2.45, 1.44], ['s', -2.0, 1.12, -1.1, 1.44]],
  heavy0: [['c', -.55, -.02, .37, 1], ['c', .52, -.10, .37, 1], ['t', -.70, -1.68, .70, -.92, 1], ['s', 1.62, .78, 3.35, 1.28], ['s', -1.75, .92, -.55, 1.24]],
  heavy1: [['c', -.45, -.06, .36, 1], ['c', .45, -.24, .31, 1], ['t', -1.50, -1.57, -1.02, -.27, 1], ['t', 1.02, -1.57, 1.50, -.27, 1], ['t', -.88, -2.04, .90, -1.50, 1], ['s', 2.09, .72, 3.08, 1.24], ['s', -2.13, .72, -1.14, 1.24]],
  ifv0: [['t', -1.02, -2.30, 1.02, -1.42], ['t', -1.18, -3.22, -.62, -2.66], ['t', .60, -3.22, 1.18, -2.66], ['s', 1.1, .82, 2.7, 1.26], ['s', -2.7, 1.50, -1.1, 1.86], ['c', -.42, -.05, .30, 1]],
  ifv1: [['t', -.98, -2.95, -.06, -2.0], ['t', .06, -2.95, .98, -2.0], ['c', -.48, -.42, .34, 1], ['c', .50, -.62, .30, 1], ['s', .9, 1.06, 2.3, 1.42], ['s', -2.7, 1.06, -1.5, 1.42]],
  apc0: [['t', -.67, -1.92, .69, -.74], ['t', -.92, 1.03, -.10, 1.57], ['s', .62, 1.04, 1.50, 1.50]],
  td0: [['t', -.67, -1.92, .69, -.74], ['t', -.92, 1.03, -.10, 1.57], ['c', .70, 1.18, .30], ['s', .62, 1.04, 1.50, 1.50]],
  apc1: [['t', -.87, -1.42, -.08, -.60], ['t', .08, -1.42, .87, -.60], ['c', .60, 1.03, .25], ['t', .96, -.76, 1.32, .28], ['s', .2, 1.0, 1.35, 1.30], ['s', -2.3, 1.0, -1.1, 1.30]],
  td1: [['t', -.62, -2.62, -.02, -2.05], ['t', .02, -2.62, .62, -2.05], ['s', -.75, .95, .55, 1.46], ['t', -.42, 1.06, -.20, 1.46]],
  arty0: [['c', -.56, -1.75, .42, 1], ['c', .62, -.50, .24, 1], ['t', .55, -1.52, 1.12, -.80, 1], ['t', .10, 1.72, 1.25, 2.34], ['s', -1.75, 1.88, -.75, 2.42, 1], ['s', -2.4, 1.14, -1.1, 1.56]],
  arty1: [['c', -.56, -2.06, .42, 1], ['c', .70, -.86, .23, 1], ['t', .58, -1.86, 1.10, -1.12, 1], ['c', .72, 1.55, .30], ['t', .90, -.18, 1.30, 1.10], ['s', -2.05, 1.95, -1.05, 2.40, 1], ['s', -.1, 1.14, 1.3, 1.48]],
  mlrs0: [['t', -1.12, -3.10, -.05, -1.95, 1], ['t', .05, -3.10, 1.12, -1.95, 1], ['t', -1.42, 2.02, -.22, 3.0], ['s', 2.05, 1.58, 3.15, 2.38]],
  mlrs1: [['t', -.76, 1.0, .78, 1.68], ['s', 1.02, 1.16, 1.86, 1.86]],
  spaa0: [['t', -.60, -.90, .60, -.12, 1], ['t', .50, 2.90, .96, 3.26], ['t', -.86, -3.02, .86, -2.52], ['t', -1.62, .72, -1.36, 1.9], ['t', 1.36, .72, 1.62, 1.9], ['s', -3.0, 1.34, -2.05, 1.74]],
  spaa1: [['t', -1.50, -1.14, -.84, .10, 1], ['c', .74, -.60, .34, 1], ['t', -.72, -.82, .20, -.24, 1], ['t', -1.25, -2.66, 1.25, -2.12], ['s', 1.66, 1.20, 2.02, 1.56], ['s', .72, 1.20, 1.10, 1.56], ['s', -2.3, 1.16, -1.2, 1.54]],
  tos1: [['t', -.95, .13, -.07, .72, 1], ['t', .07, .13, .95, .72, 1], ['t', -.95, -2.40, -.07, -1.78, 1], ['t', .07, -2.40, .95, -1.78, 1], ['t', -1.76, 1.24, -1.22, 2.24], ['t', 1.22, 1.24, 1.76, 2.24], ['s', 1.24, 1.50, 2.24, 1.84], ['s', -2.14, 1.50, -1.44, 1.84]],
  arv4: [['t', -.32, -1.02, 1.40, -.42], ['t', 1.28, -3.42, 1.72, -2.48], ['t', 1.28, -2.44, 1.72, -1.34], ['t', -1.72, -1.48, -1.28, -.46], ['t', -1.72, -.16, -1.28, .76], ['s', 1.62, .78, 3.35, 1.28]],
  jeep0: [['t', -.36, 1.62, .36, 2.36], ['t', -1.0, -.98, 1.0, -.55], ['s', .02, .72, .94, 1.28]],
  jeep1: [['t', -.86, -3.52, -.02, -2.62], ['t', .02, -3.52, .86, -2.62], ['c', 0, .87, .36, 1], ['s', -.27, .74, .30, 1.30], ['s', -3.5, 1.46, -2.6, 1.86]],
  truck0: [['t', -.72, 1.86, .84, 3.28], ['s', .82, 1.02, 1.66, 1.90], ['s', -3.26, 1.44, -1.56, 1.78]],
  truck1: [['t', -.66, 2.12, .66, 3.18], ['s', .82, 1.08, 1.62, 1.85], ['s', -3.28, 1.36, -1.56, 1.78]],
  mcv0: [['t', -.72, 2.32, .78, 3.52], ['t', -.78, -1.35, .78, -.35], ['s', .85, 1.12, 1.78, 2.02], ['s', -2.75, 1.78, -1.55, 2.48]],
  mcv1: [['t', -.52, 2.45, .54, 3.86], ['t', .22, -1.56, .78, .20], ['t', .22, -3.37, .78, -1.58], ['s', 1.0, 1.32, 1.92, 1.98], ['s', -3.5, 1.80, -2.3, 2.50]],
  dana3: [['c', -.63, -.20, .40, 1], ['c', .72, -.32, .34, 1], ['c', -.62, 2.60, .33], ['c', .64, 2.60, .33], ['t', -.98, -3.04, -.12, -2.02], ['t', .12, -3.04, .98, -2.02], ['s', -.52, 1.92, .34, 2.60, 1], ['s', -3.88, 1.46, -3.12, 1.96]],
  fixer0: [['t', -.52, 1.98, .52, 3.06], ['t', -1.13, -1.72, -.67, -.60], ['t', .67, -1.72, 1.13, -.60], ['s', .72, 1.0, 1.62, 1.72]],
  fixer1: [['t', -.50, 1.74, .52, 2.94], ['t', -.88, .74, .92, 1.42], ['t', -.86, -3.12, .80, -2.68], ['s', .82, 1.0, 1.58, 1.72]],
  ambu0: [['t', -.80, 1.10, .80, 2.18], ['t', -1.02, -2.46, 1.02, -2.02], ['s', -.12, .72, .68, 1.36]],
  ambu1: [['t', -.72, 1.22, .72, 1.76], ['t', -.72, -1.88, .72, -1.30], ['s', .74, .72, 1.42, 1.28]],
  scud0: [['t', -1.22, -2.32, -.86, -1.52], ['t', .86, -2.32, 1.22, -1.52], ['t', -1.14, 1.06, -.34, 1.92], ['t', .34, 1.06, 1.14, 1.92], ['s', -.1, .72, 1.3, 1.12], ['s', -2.3, .72, -1.2, 1.12]],
  scud1: [['t', -1.26, -2.12, -.74, -1.18], ['t', -1.26, -.96, -.74, -.06], ['t', .74, -2.12, 1.26, -1.18], ['t', .74, -.96, 1.26, -.06], ['t', -1.16, 2.05, -.64, 3.32], ['t', -1.42, 4.36, -.54, 5.28], ['t', .54, 4.36, 1.42, 5.28], ['s', 4.42, 1.18, 5.32, 2.12], ['s', -.98, 1.46, -.1, 1.88]],
  mlay0: [['t', -.27, -.42, .27, .12], ['t', -.27, -1.62, .27, -1.08], ['t', -1.02, .74, -.14, 1.40], ['t', -1.06, -2.56, -.60, -1.3], ['t', .60, -2.56, 1.06, -1.3], ['s', -1.4, .80, .4, 1.20]],
  mlay1: [['t', -1.06, -.83, -.08, .47], ['t', .08, -.83, 1.06, .47], ['t', -1.06, -2.26, -.08, -.98], ['s', .36, 1.36, 1.46, 1.84], ['s', -2.6, 1.36, -1.5, 1.84]],
};
const WHITE = { ...lib.M.white, c: lib.rgb(.44, .43, .40), r: .9 };
const RED = { ...lib.M.white, c: lib.rgb(.34, .030, .028), r: .85 };
const attrs = new Map(); // what a corner carries when it is painted with a plain stuff of the kit
const wearing = (m) => { let c = attrs.get(m); if (!c) { const k = new Kit(); k.box(1, 1, 1, 0, 0, 0, m, { b: 0 }); const a = k.geo().attributes; attrs.set(m, c = { col: Array.from(a.aCol.array.slice(0, 3)), mat: Array.from(a.aMat.array.slice(0, 4)) }); } return c; };
const ring = (x, z, r) => Array.from({ length: 16 }, (_, i) => [x + Math.cos((i + .5) * Math.PI / 8) * r, z + Math.sin((i + .5) * Math.PI / 8) * r]);
const SKIN = new Set([0, 4, 6]); // paint, metal and bare parts take colour. Tracks, rubber, glass and cloth do not
// the regions of a list that lie on the hull, or on the turret, as polygons in the axes of that part
export const regions = (list, tur, pv = [0, 0, 0]) => list.flatMap((r) => { const side = r[0] === 's', round = r[0] === 'c'; if (!!(round ? r[4] : r[5]) !== !!tur) return []; const [U, V] = side ? [2, 1] : [0, 2], poly = (round ? ring(r[1], r[2], r[3]) : [[r[1], r[2]], [r[3], r[2]], [r[3], r[4]], [r[1], r[4]]]).map(([u, v]) => [u - pv[U], v - pv[V]]); return (side ? [-1, 1] : [1]).flatMap((s) => side ? [{ ax: 0, s, m: 'gap', poly: grow(poly, .03) }, { ax: 0, s, poly }] /* a plate or a door has a seam around it */ : [{ ax: 1, s, poly }]); });
const grow = ([a, , c], e) => { const x = Math.sign(c[0] - a[0]) * e, y = Math.sign(c[1] - a[1]) * e; return [[a[0] - x, a[1] - y], [c[0] + x, a[1] - y], [c[0] + x, c[1] + y], [a[0] - x, c[1] + y]]; };
// the red cross: [seen from, middle, middle, half the arm's length], painted over what the bake smeared
export const cross = (ax, u, v, r) => (ax ? [1] : [-1, 1]).flatMap((s) => { const q = (a, b, m) => ({ ax, s, m, any: 1, poly: [[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]] }); return [q(r * 1.4, r * 1.4, WHITE), q(r * 1.05, r * .36, RED), q(r * .36, r * 1.05, RED)]; });
export const shade = (x, z, r) => ({ ax: 1, s: 1, m: 'gap', poly: ring(x, z, r) }); // the dark gap around a turning part
// Cuts convex polygons out of a finished mesh and paints them. Each: { ax: 1 from above or 0 from the side, s: from which side, poly, m: a plain stuff, 'gap' for a dark seam, or nothing for the owner's colour, any: also on what is no metal }.
// Gives back the mesh, and the square metres of the owner's colour from above and from the sides
export function coat(G, list) {
  if (!list.length) return [G, [0, 0]]; const [[i0, n], [j0, m]] = G.userData.draw, tail = G.userData.fine || 0, I = G.index.array, at = G.attributes, keys = Object.keys(at), A = {}; for (const k of keys) A[k] = Array.from(at[k].array); const Z = keys.map((k) => at[k].itemSize), P = A.position, area = [0, 0]; let T = [], far = [];
  const box = (q) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [u, v] of q) { a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); } return [a, b, c, d]; }, B = list.map((r) => box(r.poly)), all = [1, 0].map((ax) => { const l = B.filter((_, i) => list[i].ax === ax); return l.length ? [Math.min(...l.map((b) => b[0])), Math.max(...l.map((b) => b[1])), Math.min(...l.map((b) => b[2])), Math.max(...l.map((b) => b[3]))] : null; });
  const away = (t, ax, [a, b, c, d]) => { const U = ax ? 0 : 2, V = ax ? 2 : 1, u = [P[t[0] * 3 + U], P[t[1] * 3 + U], P[t[2] * 3 + U]], v = [P[t[0] * 3 + V], P[t[1] * 3 + V], P[t[2] * 3 + V]]; return Math.max(...u) <= a || Math.min(...u) >= b || Math.max(...v) <= c || Math.min(...v) >= d; };
  for (let i = i0; i < i0 + n; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; (i < i0 + n - tail && all.some((b, k) => b && !away(t, 1 - k, b)) ? T : far).push(t); }
  const mix = (a, b, t) => { const v = P.length / 3; keys.forEach((k, q) => { for (let e = 0; e < Z[q]; e++) { const x = A[k][a * Z[q] + e], y = A[k][b * Z[q] + e]; A[k].push(k === 'aMat' && e === 3 || k === 'aEdge' ? x : x + (y - x) * t); } }); return v; };
  const under = new Map(), own = new Map(), dyed = new Set(), dye = (v, w) => { const key = v + (w === 'gap' ? w : w ? w.c.r + ',' + w.c.g + ',' + w.c.b : ''); let o = own.get(key); if (o !== undefined) return o; o = mix(v, v, 0); own.set(key, o); if (w === 'gap') { if (Math.round(A.aMat[o * 4 + 3]) === 9) A.aEdge[o] = 8; else for (let e = 0; e < 3; e++) A.aCol[o * 3 + e] *= .25; return o; } if (!w) dyed.add(o); if (!w && Math.round(A.aMat[o * 4 + 3]) === 9) A.aEdge[o] = 7; else { const c = wearing(w || lib.M.team); c.col.forEach((x, e) => A.aCol[o * 3 + e] = x); c.mat.forEach((x, e) => A.aMat[o * 4 + e] = x); A.aEdge[o] = 0; if (A.aUv) A.aUv[o * 3 + 2] = -1; } return o; };
  const R = {}; list.forEach((r, ri) => { const { ax, s, poly } = r, U = ax ? 0 : 2, V = ax ? 2 : 1, b = B[ri], sf = R[ax + ',' + s] ||= new Relief(G, ax, s, .05), next = [], turn = Math.sign((poly[1][0] - poly[0][0]) * (poly[2][1] - poly[1][1]) - (poly[1][1] - poly[0][1]) * (poly[2][0] - poly[1][0]));
    for (const t of T) { if (away(t, ax, b)) { next.push(t); continue; }
      const F = Math.round(A.aMat[t[0] * 4 + 3]), kd = Math.floor(A.aEdge[t[0]] + .001), a = [0, 1, 2].map((e) => P[t[1] * 3 + e] - P[t[0] * 3 + e]), c = [0, 1, 2].map((e) => P[t[2] * 3 + e] - P[t[0] * 3 + e]), N = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], l = Math.hypot(...N) || 1; if (N[ax] * s / l < (ax ? .45 : .55) || !r.any && (F === 9 ? !SKIN.has(kd) && kd !== 7 && kd !== 8 : F > 6 && F !== 10) || A.aUv && A.aUv[t[0] * 3 + 2] < -1.1) { next.push(t); continue; }
      // cut along each edge: what falls outside stays as it was
      let in_ = t.map((v) => ({ v, u: P[v * 3 + U], w: P[v * 3 + V], d: P[v * 3 + ax] * s })); const out = [];
      for (let e = 0; e < poly.length && in_.length; e++) { const p = poly[e], d = poly[(e + 1) % poly.length], f = (q) => ((d[0] - p[0]) * (q.w - p[1]) - (d[1] - p[1]) * (q.u - p[0])) * turn, x = [], y = []; for (let i = 0; i < in_.length; i++) { const g = in_[i], h = in_[(i + 1) % in_.length], fg = f(g), fh = f(h); (fg >= 0 ? x : y).push(g); if (fg >= 0 !== fh >= 0) { const k = fg / (fg - fh), o = { v: mix(g.v, h.v, k), u: g.u + (h.u - g.u) * k, w: g.w + (h.w - g.w) * k, d: g.d + (h.d - g.d) * k }; x.push(o); y.push(o); } } in_ = x; if (y.length > 2) out.push(y); }
      if (in_.length < 3) { next.push(t); continue; } let mu = 0, mw = 0, md = 0; for (const q of in_) { mu += q.u / in_.length; mw += q.w / in_.length; md += q.d / in_.length; } if (md < sf.at(mu, mw) - .10) { next.push(t); continue; } // something lies over it
      if (!t.laid) /* a sheet a finger's breadth below, or the ground winks through where three cuts meet */ { const o = t.map((v) => { let k = under.get(v); if (k === undefined) { k = mix(v, v, 0); for (let e = 0; e < 3; e++) P[k * 3 + e] -= A.normal[v * 3 + e] * .012; under.set(v, k); } return k; }); far.unshift(o); }
      const fan = (q, c) => { for (let i = 2; i < q.length; i++) next.push(Object.assign([c(q[0].v), c(q[i - 1].v), c(q[i].v)], { laid: 1 })); }, was = dyed.has(t[0]); for (const q of out) fan(q, (v) => v); fan(in_, (v) => dye(v, r.m)); let ar = 0; for (let i = 2; i < in_.length; i++) ar += Math.abs((in_[i - 1].u - in_[0].u) * (in_[i].w - in_[0].w) - (in_[i].u - in_[0].u) * (in_[i - 1].w - in_[0].w)) / 2; if (!r.m && !was) area[ax ? 0 : 1] += ar; }
    T = next; });
  const cut = far.length - tail / 3, L = [...far.slice(0, cut), ...T, ...far.slice(cut)] /* the tail of kit pieces stays the tail */, nv = P.length / 3, H = new THREE.BufferGeometry(); keys.forEach((k, q) => H.setAttribute(k, new THREE.BufferAttribute(new at[k].array.constructor(A[k]), Z[q], at[k].normalized))); const X = new (nv < 65536 ? Uint16Array : Uint32Array)(L.length * 3 + m); L.forEach((t, i) => X.set(t, i * 3)); for (let i = 0; i < m; i++) X[L.length * 3 + i] = I[j0 + i]; H.setIndex(new THREE.BufferAttribute(X, 1)); H.setDrawRange(0, L.length * 3); H.userData = { ...G.userData, draw: [[0, L.length * 3], [L.length * 3, m]] }; return [H, area];
}

// The scans came with one smooth normal per corner, also where a deck meets a wall, and light then runs across flat plates in dark wedges. Corners that lean far off their own face get the face's
export function crisp(G, min = .74) {
  const at = G.attributes, I = G.index.array.slice(), [[i0, n]] = G.userData.draw, end = i0 + n - (G.userData.fine || 0), P = at.position.array, N = at.normal.array, F = at.aMat.array, K = at.aEdge.array, add = [], seen = new Map(); let v = at.position.count;
  for (let i = i0; i < end; i += 3) { const q = [I[i], I[i + 1], I[i + 2]], kd = Math.floor(K[q[0]] + .001); if (Math.round(F[q[0] * 4 + 3]) !== 9 || !SKIN.has(kd)) continue; const a = [0, 1, 2].map((e) => P[q[1] * 3 + e] - P[q[0] * 3 + e]), b = [0, 1, 2].map((e) => P[q[2] * 3 + e] - P[q[0] * 3 + e]), f = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...f); if (l < 1e-7) continue;
    for (let j = 0; j < 3; j++) { const k = q[j], m = [0, 1, 2].map((e) => N[k * 3 + e]), dot = (m[0] * f[0] + m[1] * f[1] + m[2] * f[2]) / l; if (dot > min) continue; const w = [0, 1, 2].map((e) => f[e] / l * .85 + m[e] * .15), h = Math.hypot(...w) || 1, key = k + ',' + f.map((x) => Math.round(x / l * 20)).join(); let o = seen.get(key); if (o === undefined) { o = v++; seen.set(key, o); add.push([k, w.map((x) => x / h)]); } I[i + j] = o; } }
  if (!add.length) return G; const H = new THREE.BufferGeometry(), c = at.position.count; for (const k in at) { const z = at[k].itemSize, A = new at[k].array.constructor(v * z); A.set(at[k].array); add.forEach(([o, w], i) => { for (let e = 0; e < z; e++) A[(c + i) * z + e] = k === 'normal' ? w[e] : at[k].array[o * z + e]; }); H.setAttribute(k, new THREE.BufferAttribute(A, z, at[k].normalized)); }
  H.setIndex(new THREE.BufferAttribute(v < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); H.setDrawRange(0, G.drawRange.count === Infinity ? n : G.drawRange.count); H.userData = { ...G.userData }; return H;
}
