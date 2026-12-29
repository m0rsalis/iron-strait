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
