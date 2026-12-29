// The scanned set of rocks is one mesh of many separate stones on eight by seven metres. Laid down as one piece it is a rigid plate: on a slope half
// of it hangs in the air. Here it is taken apart, so that every stone can lie on the ground under it.
import * as THREE from 'three'; import { heightAt } from '../sim/map.js';

// → [{ geo, x, z, r }]: a stone with its foot at the origin, its place within the set and how far it reaches sideways
export function stones(set) {
  const P = set.attributes.position, I = set.index, n = P.count, up = new Int32Array(n).map((_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[a] = b; };
  // seams in the texture part the mesh although the stone goes on: points in the same place are one
  const at = new Map(); for (let i = 0; i < n; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 500)).join(); if (at.has(k)) join(i, at.get(k)); else at.set(k, i); }
  for (let i = 0; i < I.count; i += 3) { join(I.getX(i), I.getX(i + 1)); join(I.getX(i), I.getX(i + 2)); }
  const parts = new Map(); for (let i = 0; i < I.count; i += 3) { const k = root(I.getX(i)); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); }
  set.computeBoundingBox(); const mid = set.boundingBox.getCenter(new THREE.Vector3());
  return [...parts.values()].map((l) => { const id = [...new Set(l)], to = new Map(id.map((v, i) => [v, i])), geo = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(set.attributes)) { const o = new Float32Array(id.length * a.itemSize); id.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) o[i * a.itemSize + c] = a.getComponent(v, c); }); geo.setAttribute(name, new THREE.BufferAttribute(o, a.itemSize)); } geo.setIndex(l.map((v) => to.get(v)));
    geo.computeBoundingBox(); const b = geo.boundingBox.clone(), c = b.getCenter(new THREE.Vector3()); geo.translate(-c.x, -b.min.y, -c.z); geo.computeBoundingBox(); return { geo, x: c.x - mid.x, z: c.z - mid.z, r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2, h: b.max.y - b.min.y, long: b.max.z - b.min.z > b.max.x - b.min.x }; });
}

// Lay the stones of a set out around p = { x, z, s: size, r: turn, cliff?: [down x, down z, steepness], fl }. put(which, { x, y, z, r, s, k: size per axis, lean? })
export function spread(H, set, p, rnd, put) {
  const c = Math.cos(p.r), n = Math.sin(p.r), wide = p.cliff ? 1.3 : 1, h = (x, z) => heightAt(H, x, z);
  set.forEach((o, i) => { const jx = (rnd() - .5) * 1.7, jz = (rnd() - .5) * 1.7, size = .72 + rnd() * .56, turn = rnd() * 6.283, skip = rnd(); if (skip < .22) return; // six in two rows, over and over, would be a pattern
    const a = (o.x + jx) * p.s * wide, b = (o.z + jz) * p.s * wide, x = p.x + a * c + b * n, z = p.z - a * n + b * c, s = p.s * size, R = o.r * s;
    const gx = (h(x + 1.5, z) - h(x - 1.5, z)) / 3, gz = (h(x, z + 1.5) - h(x, z - 1.5)) / 3, g = Math.hypot(gx, gz), y = h(x, z), low = Math.min(y, h(x + R * .7, z), h(x - R * .7, z), h(x, z + R * .7), h(x, z - R * .7));
    if (p.cliff && g > .5) { // pushed into the face and lying along it: pointing up the slope, a long stone sticks out over the edge like a log
      const dx = -gx / g, dz = -gz / g, back = h(x - dx * 4, z - dz * 4) - y; if (back < 1.4 + s * .5) return; const r = (o.long ? Math.atan2(dz, -dx) : Math.atan2(dx, dz)) + (turn / 6.283 - .5) * 1.2, l = Math.hypot(dx * .75, 1, dz * .75), lean = [dx * .75 / l, 1 / l, dz * .75 / l];
      put(i, { x: x - lean[0] * s * .55, y: y - o.h * s * (.34 + .16 * p.fl), z: z - lean[2] * s * .55, r, s, k: [s * 1.3, s * p.fl, s * 1.2], lean }); return; }
    if (low < y - o.h * s * .8) return; /* over an edge there is nothing for it to lie on */ const q = p.cliff ? s * .62 : s; put(i, { x, y: low - o.h * q * .16, z, r: turn, s: q, k: [q, q, q] }); });
}
