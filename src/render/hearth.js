// Where a damaged building burns: on the roofs and walls the camera sees. A fire set anywhere inside the plan is hidden by the building itself.
import { CAM_DIR, CAM_RIGHT, CAM_UP } from './globals.js';
const CELL = .8, GAP = 2.6; // m: how finely the view is divided, and how far apart two fires are at least

// parts: the geometries of a model, turn: quarter turns as it stands on the map. Gives up to n places, the best first:
// [x, y, z, nx, nz, roof] with the direction in which a wall faces. Roof and wall take turns, and the first one is high up, where smoke shows best.
export function hearths(parts, turn = 0, n = 6, seed = 1) {
  const c = Math.cos(turn * Math.PI / 2), s = Math.sin(turn * Math.PI / 2), view = new Map(), R = () => (seed = seed * 16807 % 2147483647) / 2147483647; seed = seed * 7919 % 2147483646 + 1; R();
  const P = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], U = [0, 0, 0], V = [0, 0, 0], D = [0, 0, 0];
  for (const g of parts) {
    const v = g.attributes.position, ix = g.index, m = ix ? ix.count : v.count;
    for (let i = 0; i + 2 < m; i += 3) {
      for (let k = 0; k < 3; k++) { const j = ix ? ix.getX(i + k) : i + k, x = v.getX(j), y = v.getY(j), z = v.getZ(j), p = P[k]; p[0] = x * c + z * s; p[1] = y; p[2] = z * c - x * s; U[k] = (p[0] * CAM_RIGHT.x + p[1] * CAM_RIGHT.y + p[2] * CAM_RIGHT.z) / CELL; V[k] = (p[0] * CAM_UP.x + p[1] * CAM_UP.y + p[2] * CAM_UP.z) / CELL; D[k] = p[0] * CAM_DIR.x + p[1] * CAM_DIR.y + p[2] * CAM_DIR.z; }
      const w = (U[1] - U[0]) * (V[2] - V[0]) - (U[2] - U[0]) * (V[1] - V[0]); if (Math.abs(w) < 1e-4) continue;
      const a0 = Math.ceil(Math.min(...U)), a1 = Math.floor(Math.max(...U)), b0 = Math.ceil(Math.min(...V)), b1 = Math.floor(Math.max(...V)); if (a1 < a0 || b1 < b0) continue;
      const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], bz = P[2][2] - P[0][2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1, e = nx * CAM_DIR.x + ny * CAM_DIR.y + nz * CAM_DIR.z < 0 ? -1 : 1; nx *= e / l; ny *= e / l; nz *= e / l;
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
        const q = ((a - U[0]) * (V[2] - V[0]) - (U[2] - U[0]) * (b - V[0])) / w, r = ((U[1] - U[0]) * (b - V[0]) - (a - U[0]) * (V[1] - V[0])) / w; if (q < 0 || r < 0 || q + r > 1) continue;
        const d = D[0] + (D[1] - D[0]) * q + (D[2] - D[0]) * r, key = a * 4096 + b, o = view.get(key); if (o && o.d >= d) continue; view.set(key, { d, a, b, p: [P[0][0] + ax * q + bx * r, P[0][1] + ay * q + by * r, P[0][2] + az * q + bz * r, nx, nz, ny > .45 ? 1 : 0] });
      }
    }
  }
  let top = 0; for (const o of view.values()) top = Math.max(top, o.p[1]);
  // a place counts if the same roof or wall goes on around it: no fires on aerials, chimneys and edges
  const high = [...view.values()].filter((o) => o.p[1] > Math.min(1, top * .3)); let good = high.filter((o) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => { const q = view.get((o.a + i) * 4096 + o.b + j); return q && Math.abs(q.d - o.d) < CELL * 1.6; })); if (!good.length) good = high; /* a gun behind sandbags has no such place */ const out = [];
  for (let k = 0; k < n && good.length; k++) { let best = null, bs = -1e9; for (const o of good) { const far = out.reduce((m, q) => Math.min(m, Math.hypot(q[0] - o.p[0], q[1] - o.p[1], q[2] - o.p[2])), 9); if (far < GAP) continue; const sc = R() * 3 + far * .35 + (o.p[5] === (k + 1) % 2 ? 3 : 0) + (k ? 0 : o.p[1] / top * 2); if (sc > bs) { bs = sc; best = o; } } if (!best) break; out.push(best.p); }
  return out;
}
// How many of them burn: hp as a share of the full strength, area in map squares. A hut has two fires at most, a dockyard six.
export const alight = (hp, area) => hp >= .55 ? 0 : Math.max(1, Math.round(Math.min(6, 1.6 + Math.sqrt(area) * .75) * Math.min(1, (.62 - hp) / .42)));

// Where a shot meets a building: from o along d (both turned as the building stands on the map), the nearest triangle of its parts. Gives [x, y, z, nx, ny, nz],
// the direction being that in which the wall faces, or null where nothing stands in the way. side: a second and a third shot this far beside it; the middle one of
// the three counts, so that a lamp post or a railing does not stop a shell.
// The corners of every triangle lie ready in one row, and the shot is turned instead of the building: thousands of triangles are looked at within a fraction of a millisecond.
const FLAT = new WeakMap(), flat = (g) => { let f = FLAT.get(g); if (!f) { const v = g.attributes.position, ix = g.index, n = ix ? ix.count : v.count; f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const j = ix ? ix.getX(i) : i; f[i * 3] = v.getX(j); f[i * 3 + 1] = v.getY(j); f[i * 3 + 2] = v.getZ(j); } FLAT.set(g, f); } return f; };
export const ready = (parts) => { for (const g of parts) if (!FLAT.has(g)) { flat(g); return false; } return true; }; // one part at a call, so that no single frame has to wait for all of them
export function face(parts, turn, o, d, side = .45) {
  const c = Math.cos(turn * Math.PI / 2), s = Math.sin(turn * Math.PI / 2), h = Math.hypot(d[0], d[2]), sx = h > .01 ? -d[2] / h * side : side, sz = h > .01 ? d[0] / h * side : 0, best = [null, null, null], T = [1e9, 1e9, 1e9];
  const O = [0, 1, -1].map((k) => { const x = o[0] + sx * k, z = o[2] + sz * k; return [x * c - z * s, o[1], x * s + z * c]; }), dx = d[0] * c - d[2] * s, dy = d[1], dz = d[0] * s + d[2] * c, flatShot = Math.abs(dy) < 1e-6, y0 = o[1], drop = h < 1e-6, X0 = O[0][0], Z0 = O[0][2], near = side + .01;
  for (const g of parts) {
    const f = flat(g);
    for (let i = 0; i < f.length; i += 9) {
      const Ay = f[i + 1], By = f[i + 4], Cy = f[i + 7]; if (flatShot && (Ay > y0 && By > y0 && Cy > y0 || Ay < y0 && By < y0 && Cy < y0)) continue;
      if (drop) { const a = f[i] - X0, b = f[i + 3] - X0, e = f[i + 6] - X0; if (a > near && b > near && e > near || a < -near && b < -near && e < -near) continue; const u = f[i + 2] - Z0, v = f[i + 5] - Z0, w = f[i + 8] - Z0; if (u > near && v > near && w > near || u < -near && v < -near && w < -near) continue; }
      const Ax = f[i], Az = f[i + 2], ax = f[i + 3] - Ax, ay = By - Ay, az = f[i + 5] - Az, bx = f[i + 6] - Ax, by = Cy - Ay, bz = f[i + 8] - Az, qx = dy * bz - dz * by, qy = dz * bx - dx * bz, qz = dx * by - dy * bx, det = ax * qx + ay * qy + az * qz; if (det < 1e-9 && det > -1e-9) continue;
      for (let k = 0; k < 3; k++) {
        const p = O[k], tx = p[0] - Ax, ty = p[1] - Ay, tz = p[2] - Az, u = (tx * qx + ty * qy + tz * qz) / det; if (u < 0 || u > 1) continue;
        const rx = ty * az - tz * ay, ry = tz * ax - tx * az, rz = tx * ay - ty * ax, w = (dx * rx + dy * ry + dz * rz) / det; if (w < 0 || u + w > 1) continue;
        const t = (bx * rx + by * ry + bz * rz) / det; if (t < 0 || t >= T[k]) continue; T[k] = t; best[k] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      }
    }
  }
  const k = [0, 1, 2].sort((a, b) => T[a] - T[b])[1], n = best[k]; if (!n) return null; const l = (Math.hypot(...n) || 1) * (n[0] * dx + n[1] * dy + n[2] * dz > 0 ? -1 : 1), p = O[k], t = T[k], x = p[0] + dx * t, z = p[2] + dz * t; return [x * c + z * s, p[1] + dy * t, z * c - x * s, (n[0] * c + n[2] * s) / l, n[1] / l, (n[2] * c - n[0] * s) / l];
}
// Where a shot-up vehicle burns, in the space of its hull (z runs to the front): out of the turret or the cab, over the engine at the back, out of the driver's
// hatch and in the fuel that has run out beside it. All of them stand on what is really there, or the flames would burn inside the armour. at: the place,
// s: the size, wait and t: when it starts and how long it lasts. Asked once for every model
const SEATS = new WeakMap(), FREE = new Set(['rotor', 'tail', 'flag', 'lift', 'ram', 'foot', 'rig', 'scope', 'scan', 'guns']);
const burns = (p) => p.geo?.attributes?.position && !FREE.has(p.spin) && !p.on && !p.load && !p.round && (!p.spin || p.spin === 'tur');
export const aflame = (m) => m.parts.filter(burns).map((p) => p.geo); // what has to be looked up before it is first asked for
export function seats(m, parts, popped) {
  let q = SEATS.get(m); if (!q) {
    const inv = parts[0].M.clone().invert(), fix = [], tur = []; let l = 0, w = 0; m.parts.forEach((p, i) => { if (!burns(p)) return; if (p.spin === 'tur') { const c = inv.clone().multiply(parts[i].M).elements; tur.push([p.geo, c[12], c[13], c[14]]); return; } p.geo.computeBoundingBox(); const b = p.geo.boundingBox; l = Math.max(l, Math.min(b.max.z, -b.min.z)); w = Math.max(w, Math.min(b.max.x, -b.min.x)); fix.push(p.geo); });
    const down = (g, x, z) => face(g, 0, [x, 60, z], [0, -1, 0], .3)?.[1] ?? 1, top = (x, z) => down(fix, x, z), c = tur[0], z0 = c ? c[3] : l * .1; let up = top(0, z0); const ring = up; for (const [g, x, y, z] of tur) up = Math.max(up, y + down([g], -x, z0 - z)); q = { l, w, z0, ring, up, back: top(0, -l * .66), hatch: top(w * .25, l * .58) }; SEATS.set(m, q);
  }
  return { top: [0, (popped ? q.ring : q.up) - .3, q.z0], back: [0, q.back - .25, -q.l * .66], hatch: [q.w * .25, q.hatch - .3, q.l * .58], side: q.w + .55, l: q.l };
}
