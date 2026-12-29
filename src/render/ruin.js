// What is left of a building: where the rubble lies and where it burns. Only the picture, never the game.
const SLAB = 3.5; // a runway is pavement and nothing else

// Fires on a ruin. One fire has the size of a fire however large the building was: large ruins burn in more places, not higher.
export function fires(d, R = Math.random) {
  const W = d.w * 2, H = d.h * 2, area = d.w * d.h, n = d.strip ? 4 : Math.min(9, Math.max(2, Math.round(1.5 + Math.sqrt(area) * .6))), l = [];
  for (let i = 0; i < n; i++) { l.push({ x: (i ? (R() * 2 - 1) * .8 : (R() - .5) * .3) * W, z: (i ? (R() * 2 - 1) * .8 : (R() - .5) * .3) * H }); const f = l[i], k = d.strip ? .55 : 1; /* little burns on a runway */ f.s = (i ? .5 + R() * .65 : 1.1 + R() * .4) * (d.strip ? .7 : 1); f.t = (i ? 14 + R() * 22 : 32 + R() * 8) * k; f.y = i ? .3 : .1; }
  return l;
}

// Rubble: heaps [x, z, turned by quarters, width, length, height, which] and, for a runway, what is left of the pavement:
// slabs [x, y, z, turn, tilt, tilt, asphalt, soot] with holes where the bombs went in. r.g: how the runway sloped
export function remains(r) {
  const heaps = [], slabs = []; if (!r.strip) { const nx = Math.max(1, Math.round(r.w / 2.7)), nz = Math.max(1, Math.round(r.h / 2.7)); for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) heaps.push([r.x + ((a + .5) / nx - .5) * r.w * 3.8, r.z + ((b + .5) / nz - .5) * r.h * 3.8, r.q + a * 3 + b * 2 & 3, r.w / nx * .43, r.h / nz * .43, .85 + (a + b & 1) * .3, r.f + (a & b) & 1]); return { heaps, slabs }; }
  let s = r.id * 7919 + 17; const R = () => (s = s * 16807 % 2147483647) / 2147483647; R(); R();
  const long = r.w > r.h, L = Math.max(r.w, r.h) * 4, W = Math.min(r.w, r.h) * 4, at = (u, v) => long ? [v, u] : [u, v], holes = Array.from({ length: 5 }, (_, i) => [(R() - .5) * W * .7, ((i + .5) / 5 - .5) * L * .94 + (R() - .5) * 5, 1.7 + R() * 1.3]), nu = Math.round(W / SLAB), nv = Math.round(L / SLAB), { gx, gz } = r.g;
  for (const [u, v, q] of holes) { const [x, z] = at(u, v); heaps.push([r.x + x, r.z + z, R() * 4 & 3, q * .15, q * .13, .16 + R() * .08, 0]); } // earth and broken concrete in the holes
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = ((i + .5) / nu - .5) * W, v = ((j + .5) / nv - .5) * L; let near = 9, hu = 0, hv = 0; for (const [a, b, q] of holes) { const d = Math.hypot(u - a, v - b) - q; if (d < near) { near = d; hu = u - a; hv = v - b; } }
    if (near < 0 || R() < .06) continue; const up = Math.max(0, 1 - near / 2.6), [x, z] = at(u, v), [hx, hz] = at(hu, hv), l = Math.hypot(hx, hz) || 1, k = up * (.14 + R() * .26); // lifted at the edge of the hole
    slabs.push([r.x + x + (R() - .5) * .2, r.y + gx * x + gz * z - .04 + up * .24 + R() * .05, r.z + z + (R() - .5) * .2, (R() * 4 | 0) * Math.PI / 2 + (R() - .5) * (.05 + up * .3), gx - hx / l * k + (R() - .5) * .03, gz - hz / l * k + (R() - .5) * .03, r.tar ? 1 : 0, Math.min(.9, .12 + R() * .30 + up * .42)]);
  }
  return { heaps, slabs };
}

// What has fallen off a house that still stands: heaps along the foot of its walls [x, z, turn, length, height], in the house's own axes. plan: its walls
// [x0, z0, x1, z1]. The worse the damage the more of them, and the ones already lying there stay where they are
export const REACH = 5.4; // no heap gets further than this from the wall
export function spill(plan, dmg, id) {
  const share = Math.min(1, Math.max(0, (dmg - .1) / .4)); if (!share) return []; let s = id * 7919 + 101; const R = () => (s = s * 16807 % 2147483647) / 2147483647; R(); R(); const [x0, z0, x1, z1] = plan, W = x1 - x0, H = z1 - z0, n = Math.round((W + H) * 2 / 2.1), l = [];
  for (let i = 0; i < n; i++) { const need = R(), side = R() * (W + H) < W ? 0 : 1, far = R() < .5, t = .06 + R() * .88, k = .85 + R() * R() * .85, y = .8 + R() * .6, turn = (R() - .5) * .5; if (need > share * .9) continue; const q = far ? 1 : -1; l.push(side ? [far ? x1 : x0, z0 + H * t, q * Math.PI / 2 + turn, k, y * k] : [x0 + W * t, far ? z1 : z0, (far ? 0 : Math.PI) + turn, k, y * k]); }
  return l;
}
