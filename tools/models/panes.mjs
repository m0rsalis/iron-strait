// Windows that an original only paints on its body: finds them in its picture by their shade of grey and cuts them out of the mesh, so that they become glass and take no camouflage. And tells what else on it is no paint.
import sharp from 'sharp';
const near = (d, i, g, e) => Math.abs(d[i] - g) < e && Math.abs(d[i + 1] - g) < e && Math.abs(d[i + 2] - g) < e;
// the outlines of all patches of this grey larger than one part in 2500 of the picture, as convex shapes from 0 to 1
export async function outlines(image, grey) {
  const { data, info: { width: W, height: H } } = await sharp(Buffer.from(image)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), M = new Uint8Array(W * H), out = []; for (let i = 0; i < M.length; i++) M[i] = near(data, i * 3, grey, 9) ? 1 : 0;
  for (let i = 0; i < M.length; i++) { if (!M[i]) continue; const st = [i], rows = new Map(); let n = 0; M[i] = 0; while (st.length) { const j = st.pop(), x = j % W, y = j / W | 0, r = rows.get(y); n++; if (!r) rows.set(y, [x, x + 1]); else { r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x + 1); } for (const q of [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (M[q]) { M[q] = 0; st.push(q); } }
    if (n < W * H / 2500) continue; const pts = [...rows].flatMap(([y, [a, b]]) => [[a, y], [b, y], [a, y + 1], [b, y + 1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const hull = [...half(pts), ...half(pts.reverse())]; for (let k = 0; hull.length > 4 && k < hull.length;) { const a = hull.at(k - 1), b = hull[k], c = hull[(k + 1) % hull.length], off = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1); if (off < 1.6) { hull.splice(k, 1); k = 0; } else k++; } out.push(hull.map(([x, y]) => [x / W, y / H])); }
  return out;
}
// p: a piece with pos, nor, uv; ix: its triangles; gives back [the glass, the rest] and adds the corners the cuts need to p
export function cutPanes(p, ix, polys) {
  const A = { pos: Array.from(p.pos), nor: Array.from(p.nor), uv: Array.from(p.uv) }, glass = [], rest = [], mix = (a, b, t) => { for (const [k, n] of [['pos', 3], ['nor', 3], ['uv', 2]]) for (let e = 0; e < n; e++) A[k].push(A[k][a * n + e] + (A[k][b * n + e] - A[k][a * n + e]) * t); return A.uv.length / 2 - 1; };
  const fan = (q, to) => { for (let i = 2; i < q.length; i++) to.push(q[0], q[i - 1], q[i]); };
  for (let i = 0; i < ix.length; i += 3) { let left = [[ix[i], ix[i + 1], ix[i + 2]]]; for (const poly of polys) { const next = []; for (let q of left) { const u = q.map((v) => A.uv[v * 2]), v = q.map((w) => A.uv[w * 2 + 1]), px = poly.map((c) => c[0]), py = poly.map((c) => c[1]); if (Math.max(...u) <= Math.min(...px) || Math.min(...u) >= Math.max(...px) || Math.max(...v) <= Math.min(...py) || Math.min(...v) >= Math.max(...py)) { next.push(q); continue; }
        const out = []; for (let e = 0; e < poly.length && q.length; e++) { const a = poly[e], b = poly[(e + 1) % poly.length], f = (w) => (b[0] - a[0]) * (A.uv[w * 2 + 1] - a[1]) - (b[1] - a[1]) * (A.uv[w * 2] - a[0]), x = [], y = []; for (let k = 0; k < q.length; k++) { const g = q[k], h = q[(k + 1) % q.length], fg = f(g), fh = f(h); (fg >= 0 ? x : y).push(g); if (fg >= 0 !== fh >= 0) { const m = mix(g, h, fg / (fg - fh)); x.push(m); y.push(m); } } q = x; if (y.length > 2) out.push(y); }
        if (q.length < 3) { next.push(...(out.length ? out : [])); continue; } fan(q, glass); next.push(...out); } left = next; } for (const q of left) fan(q, rest); }
  for (const k of ['pos', 'nor', 'uv']) p[k] = Float32Array.from(A[k]); return [glass, rest];
}
// what the picture shows in the middle of a triangle: rgb(p, a, b, c)
export async function colours(image) {
  const { data, info: { width: W, height: H } } = await sharp(Buffer.from(image)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return (p, ...t) => { const [x, y] = [0, 1].map((e) => { const v = (p.uv[t[0] * 2 + e] + p.uv[t[1] * 2 + e] + p.uv[t[2] * 2 + e]) / 3; return v - Math.floor(v); }), j = (Math.floor(y * H) * W + Math.floor(x * W)) * 3; return [...data.subarray(j, j + 3)]; };
}
