// What is left of a building: where the rubble lies and where it burns. Only the picture, never the game.
import { heightAt } from '../sim/map.js';
const SLAB = 3.5, STRIP = -13.6; // an airport is pavement; its buildings stand in one row along the back

// Fires on a ruin. One fire has the size of a fire however large the building was: large ruins burn in more places, not higher.
export function fires(d, R = Math.random) {
  const W = d.w * 2, H = d.h * 2, area = d.w * d.h, n = Math.min(9, Math.max(2, Math.round(1.5 + Math.sqrt(area) * .6))), l = [];
  for (let i = 0; i < n; i++) { const k = (i + .5) / n; l.push(d.bays
    ? { x: (k * 2 - 1) * W * .86 + (R() - .5) * 3, z: (i % 4 === 3 ? (R() - .2) * H * .7 : STRIP + (R() - .5) * 5) }
    : { x: (i ? (R() * 2 - 1) * .8 : (R() - .5) * .3) * W, z: (i ? (R() * 2 - 1) * .8 : (R() - .5) * .3) * H }); const f = l[i]; f.s = i ? .5 + R() * .65 : 1.1 + R() * .4; f.t = i ? 14 + R() * 22 : 32 + R() * 8; f.y = i ? .3 : .1; }
  return l;
}

// Rubble: heaps [x, z, turned by quarters, width, length, height, which] and, for an airport, what is left of the pavement:
// slabs [x, y, z, turn, tilt, tilt, asphalt, soot] with holes where the bombs went in
export function remains(r, H) {
  const heaps = [], slabs = []; if (!r.bays) { const nx = Math.max(1, Math.round(r.w / 2.7)), nz = Math.max(1, Math.round(r.h / 2.7)); for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) heaps.push([r.x + ((a + .5) / nx - .5) * r.w * 3.8, r.z + ((b + .5) / nz - .5) * r.h * 3.8, r.q + a * 3 + b * 2 & 3, r.w / nx * .43, r.h / nz * .43, .85 + (a + b & 1) * .3, r.f + (a & b) & 1]); return { heaps, slabs }; }
  let s = r.id * 7919 + 17; const R = () => (s = s * 16807 % 2147483647) / 2147483647; R(); R();
  for (let i = 0; i < 5; i++) heaps.push([r.x + (i - 2) * 9.2 + (R() - .5) * 3, r.z + STRIP + (R() - .5) * 2.4, i * 3 + r.q & 3, .86 + R() * .2, .70 + R() * .16, .85 + R() * .45, i & 1]);
  const holes = Array.from({ length: 6 }, (_, i) => [(i / 5 * 2 - 1) * 19 + (R() - .5) * 6, -5 + R() * 20, 2.6 + R() * 2.2]), nx = Math.floor(r.w * 4 / SLAB), nz = Math.floor(r.h * 4 / SLAB);
  for (const [a, b, q] of holes) heaps.push([r.x + a, r.z + b, R() * 4 & 3, q * .15, q * .13, .20 + R() * .1, 0]); // earth and broken concrete in the holes
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = (i + .5 - nx / 2) * SLAB, z = (j + .5 - nz / 2) * SLAB, edge = !i || !j || i === nx - 1 || j === nz - 1; let near = 9, hx = 0, hz = 0; for (const [a, b, q] of holes) { const d = Math.hypot(x - a, z - b) - q; if (d < near) { near = d; hx = x - a; hz = z - b; } }
    if (near < 0 || R() < (edge ? .22 : .05) || z < STRIP + 2 && R() < .35) continue; const up = Math.max(0, 1 - near / 3.2), X = r.x + x, Z = r.z + z, l = Math.hypot(hx, hz) || 1, gx = (heightAt(H, X + 1.7, Z) - heightAt(H, X - 1.7, Z)) / 3.4, gz = (heightAt(H, X, Z + 1.7) - heightAt(H, X, Z - 1.7)) / 3.4, k = up * (.16 + R() * .30); // lifted at the edge of the hole
    slabs.push([X + (R() - .5) * .22, heightAt(H, X, Z) + .02 + up * .28 + R() * .05, Z + (R() - .5) * .22, (R() * 4 | 0) * Math.PI / 2 + (R() - .5) * (.05 + up * .3), gx - hx / l * k + (R() - .5) * .035, gz - hz / l * k + (R() - .5) * .035, z > 9 && z < 17.2 || z > 3.8 && z < 7.4 ? 1 : 0, Math.min(.9, .12 + R() * .34 + up * .42 + (z < STRIP + 5 ? .25 : 0))]);
  }
  return { heaps, slabs };
}
