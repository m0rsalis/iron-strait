// Bridges. The ground itself carries the traffic (see `bridges` in map.js); what is built here stands around that bank of earth and hides it:
// walls with arches, parapets and pavements. A bridge is modelled along z, its middle at 0, with y = 0 at the water.
import { Vector3 } from 'three'; import { mat } from './kit.js';
import { lib } from './models.js';
const M = lib.M, rgb = lib.rgb, m = (r, g, b, t = 2, ro = 1) => mat(t, rgb(r, g, b), ro, 0, .4 /* a deck is not a roof */);
const ST = [m(.44, .43, .39), m(.38, .37, .34), m(.50, .48, .43), m(.33, .33, .31)], CAP = m(.54, .53, .49), DARK = m(.018, .020, .020), WALK = m(.36, .35, .33), WS = [m(.43, .415, .385), m(.385, .372, .345), m(.345, .333, .31)];
const LS = [m(.60, .47, .31), m(.53, .41, .27), m(.67, .53, .36), m(.46, .36, .24)], LC = m(.74, .59, .40), LW = m(.52, .41, .28, 6), LD = m(.30, .24, .165, 6), LP = [m(.72, .56, .37, 6), m(.65, .50, .325, 6), m(.58, .44, .285, 6), m(.51, .385, .25, 6)], BED = m(.15, .118, .082), SAND = m(.86, .60, .37, 6);
const BE = [m(.42, .41, .38), m(.50, .49, .455), m(.33, .325, .30)], GR = [m(.34, .305, .30), m(.29, .265, .262), m(.375, .34, .33)], IRON = mat(1, rgb(.045, .060, .052), .7, .5);
// four metres of river wall: granite down into the water, a parapet on top. Along x, the water towards +z, y = 0 at the water
export const quayModel = (k) => { const r = rnd(19); k.box(4.06, 8, 1.5, 0, -5.2, -.35, GR[1], { b: 0 }); for (let y = -1.3, j = 0; y < 2.7; y += .68, j++) for (let x = -2 - (j % 2) * .7; x < 2; x += 1.4) { const a = Math.max(-2, x), e = Math.min(2, x + 1.4); if (e - a > .1) k.box(e - a - .03, .65, .3, (a + e) / 2, y, .42, y < -.3 ? DARK : GR[r() * 3 | 0], { b: .03 }); } k.box(4.04, .22, 2.0, 0, 2.86, -.25, GR[0], { b: .03 }); k.box(4.02, .72, .42, 0, 3.05, .28, GR[2], { b: .03 }); k.box(4.04, .16, .60, 0, 3.75, .28, GR[0], { b: .03 }); k.box(.62, 1.02, .66, -2, 3.02, .28, GR[1], { b: .04 }); };
const len2 = (L) => L * 2 + 4.2;
const rnd = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
// a pavement of single slabs from x0 to x1 (side s), along the whole length: no two as long, some sunk a little, a few patched with another stone
const slabs = (k, r, s, x0, x1, L, y, S, odd) => { for (let z = -L; z < L - .3;) { const l = Math.min(.95 + r() * .95, L - z); for (let x = x0; x < x1 - .05;) { let w = .62 + r() * .55; if (x1 - x - w < .4) w = x1 - x; k.at(s * (x + w / 2), y - r() * .022, z + l / 2, 0, () => k.box(w - .03, .14, l - .03, 0, 0, 0, r() < .12 ? odd : S[r() * S.length | 0], { b: .025 }), (r() - .5) * .014, (r() - .5) * .014); x += w; } z += l; } };
export const bridgeModel = {
  // cut stone, one round arch beside the other
  // the same of yellow limestone, and high: the whole deck is paved, since nothing grows and nothing slides at sixteen metres. Below the stones lies a bed as wide as the deck: the ground
  // must not shine through the joints (terrain.js keeps it down, see `spanOver` in ways.js)
  lime(k, B) {
    const b = { ...B, w: B.w + 2.4 }, r = rnd(31), hw = b.w / 2 + 2, L = b.len / 2, side = hw - 2.55, top = b.h, hits = [[-1, -L * .62, 2.6], [1, -L * .16, 3.4], [-1, L * .30, 1.7], [1, L * .71, 2.4]]; bridgeModel.stone(k, b, LS, LC, hits);
    k.box(side * 2 + .6, .5, b.len + 4, 0, top - .56, 0, BED, { b: 0 });
    // courses across the road, no two as deep, no stone as wide as its neighbour. Two lanes are worn pale and hollow by iron tyres, the middle and the gutters stay dark
    for (let z = -L - 1.9; z < L + 1.6;) { const d = Math.min(.50 + r() * .34, L + 1.95 - z); for (let x = -side - r() * .5; x < side - .1;) { const a = Math.max(-side, x), w = .62 + r() * .72, e = Math.min(side, x + w); x += w; if (e - a < .16) continue; const c = (a + e) / 2, u = Math.abs(Math.abs(c) - 2.9), worn = Math.max(0, 1 - u / 2.1), q = r(); const end = Math.max(0, Math.abs(z + d / 2) - L + 2.2 - Math.abs(Math.sin(c * 1.9 + z) * 1.3)); if (q < .012 + end * .22) continue; /* gone, with only the bed left; towards the ends the sand has most of them */
      const S = q < .05 ? LD : LP[Math.min(LP.length - 1, Math.max(0, Math.round((1 - worn) * 2.3 + (r() - .5) * 2.2)))]; k.at(c, top - .15 - worn * .025 + r() * .022, z + d / 2, (r() - .5) * .02, () => k.box(e - a - .035, .16, d - .035, 0, 0, 0, S, { b: .025 }), (r() - .5) * .022, (r() - .5) * .022); } z += d; }
    for (const s of [-1, 1]) {
      for (let z = -L - .6; z < L + .5;) { const l = .9 + r() * .8; k.at(s * (side + .16), top - .2, z + l / 2, (r() - .5) * .012, () => k.box(.40, .40 + r() * .03, l - .03, 0, 0, 0, r() < .4 ? LC : LS[r() * 3 | 0], { b: .04 })); z += l; }
      slabs(k, r, s, side + .38, hw - .40, L + 1.7, top + .035, LP, LW);
    }
    // Sand: one soft uneven sheet just below the stones. It comes up between them where the wind leaves it, along the kerbs and over both ends, so its outline is as ragged as the real thing
    { const U = .42, nx = Math.ceil(side * 2 / U), nz = Math.ceil((len2(L)) / U), wave = (x, z) => .5 * Math.sin(x * 1.3 + Math.sin(z * .61) * 1.7) * Math.sin(z * .47 + 1.1) + .3 * Math.sin(x * 2.9 + z * 1.7 + .6) + .2 * Math.sin(z * 4.3 - x * 3.1), V = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -side + i / nx * side * 2, z = -L - 2.1 + j / nz * len2(L), e = Math.max(0, 1 - (side - Math.abs(x)) / 1.5), f = Math.max(0, 1 - (L + 2 - Math.abs(z)) / 5.5), w = wave(x, z); V.push(new Vector3(x, top - .115 + (e * e * .17 + f * f * .19) * (1 + w * .9) + w * .035, z)); }
      const up = (i, j) => { const g = (a, b) => V[Math.min(nz, Math.max(0, b)) * (nx + 1) + Math.min(nx, Math.max(0, a))]; return new Vector3(g(i - 1, j).y - g(i + 1, j).y, U * 2, g(i, j - 1).y - g(i, j + 1).y).normalize(); };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1, A = up(i, j), B = up(i, j + 1), C = up(i + 1, j + 1), D = up(i + 1, j); k.tri(V[a], V[b], V[b + 1], SAND, 0, A, B, C); k.tri(V[a], V[b + 1], V[a + 1], SAND, 0, A, C, D); } }
    // what was shot out of the parapets lies on the pavement and in the gutter below it
    for (const [s, z, g] of hits) for (let i = 0; i < 9 + g * 4; i++) { const q = .14 + r() * r() * .42, o = r(); k.at(s * (hw - .5 - o * o * 2.3), top + (o * o * 2.3 > 2.1 ? -.02 : .12), z + (r() - .5) * g * 1.5, r() * 6, () => k.box(q * 1.4, q * .8, q, 0, 0, 0, LS[r() * 4 | 0], { b: .03 }), (r() - .5) * .5, (r() - .5) * .5); }
  },
  // a town bridge of the thirties: piers of granite, a flat deck of concrete girders, railings of cast iron
  beton(k, b) {
    const r = rnd(41), hw = b.w / 2 + 1.6, n = 3, bay = (b.len - 2) / n; for (const s of [-1, 1]) {
      k.box(.1, b.h + 4.6, b.len, s * (hw - 1.2), -5, 0, DARK, { b: 0 }); k.box(.5, 1.05, b.len + 1, s * (hw - .25), b.h - 1.15, 0, BE[0], { b: .04 }); k.box(.7, .16, b.len + 1.2, s * (hw - .28), b.h - .12, 0, BE[1], { b: .03 }); k.box(.62, .14, b.len + .6, s * (hw - .30), b.h - 1.25, 0, BE[2], { b: .02 });
      for (let i = 1; i < n; i++) { const z = -b.len / 2 + 1 + i * bay; for (let y = -3; y < b.h - 1.3; y += .72) k.box(1.8 - (y + 3) * .06, .70, 2.2 - (y + 3) * .06, s * (hw - .5), y, z + (r() - .5) * .02, GR[r() * 3 | 0], { b: .03 }); k.box(2.0, .35, 2.4, s * (hw - .5), b.h - 1.55, z, GR[0], { b: .05 }); }
      k.box(1.7, .12, b.len + 1, s * (hw - 1.2), b.h - .06, 0, WALK, { b: .02 }); slabs(k, r, s, hw - 2.04, hw - .56, b.len / 2 + .5, b.h - .02, WS, BE[0]); for (const y of [.18, .98]) k.box(.09, .08, b.len, s * (hw - .28), b.h + y, 0, IRON, { b: 0 }); for (let z = -b.len / 2 + .2; z < b.len / 2; z += .42) k.box(.05, .82, .05, s * (hw - .28), b.h + .16, z, IRON, { b: 0 });
      for (let i = 0; i <= n; i++) { const z = -b.len / 2 + 1 + i * bay; k.box(.75, 1.35, .95, s * (hw - .28), b.h, z, GR[i % 3], { b: .04 }); k.box(.92, .16, 1.12, s * (hw - .28), b.h + 1.33, z, GR[0], { b: .03 }); }
    }
  },
  // hits: [side, where, how wide]: spots where shells have knocked the parapet down
  stone(k, b, S = ST, cap = CAP, hits = []) {
    const r = rnd(77), hw = b.w / 2 + 2, n = Math.max(1, Math.round(b.len / 12)), bay = b.len / n, R = (bay - 2.2) / 2, sp = Math.min(b.h - .9 - R, b.h * .30), ry = b.h - .85 - sp, inside = (z, y) => { const c = (Math.floor((z + b.len / 2) / bay) + .5) * bay - b.len / 2, a = (z - c) / R; return Math.abs(a) < 1 && y < sp + ry * Math.sqrt(1 - a * a) - .05; };
    for (const s of [-1, 1]) {
      k.box(.1, b.h + 4.6, b.len, s * (hw - .85), -5, 0, DARK, { b: 0 }); const top = b.h + .02;
      for (let j = 0, y = -2.4; y < top - .05; y += .52, j++) for (let z = -b.len / 2 - .4 * (j % 2); z < b.len / 2;) { const l = .8 + r() * .7, h = Math.min(.52, top - y); if (!inside(z + l / 2, y + h / 2)) k.box(.55 + r() * .06, h - .02, l - .025, s * (hw - .28), y, z + l / 2, S[r() * S.length | 0], { b: .02 }); z += l; }
      for (let i = 0; i < n; i++) { const c = (i + .5) * bay - b.len / 2, q = 15; for (let a = 0; a < q; a++) { const t = Math.PI * (a + .5) / q, z = Math.cos(t) * R, y = Math.sin(t) * ry, tn = Math.atan2(Math.sin(t) * ry, Math.cos(t) * R); k.at(s * (hw - .26), sp + y, c + z, 0, () => k.box(.72, .62, Math.PI * R / q * .96, 0, -.1, 0, S[(a + i) % 2 * 2], { b: .02 }), Math.PI / 2 - tn); } }
      for (let i = 1; i < n; i++) { const c = i * bay - b.len / 2, H = b.h * .55 + 3; if (b.h < 8) k.at(s * hw, -3, c, Math.PI / 4, () => k.box(1.5, H, 1.5, 0, 0, 0, S[1], { b: .03 })); else for (let y = 0, j = 0; y < H - .05; y += .62, j++) k.at(s * hw, -3 + y, c, Math.PI / 4, () => { const h = Math.min(.62, H - y) - .025; for (const q of [-1, 1]) for (const e of [-1, 1]) { const f = j % 2 ? .12 : -.12; k.box(.75 + q * f - .012, h, .75 + e * f - .012, q * .375 - f / 2, 0, e * .375 - f / 2, S[r() * S.length | 0], { b: .025 }); } }); k.at(s * hw, -3 + b.h * .55 + 3, c, Math.PI / 4, () => k.box(1.5, .7, 1.5, 0, 0, 0, cap, { b: .03, t: [.2, .2] })); }
      k.box(2.7, .20, b.len + 1, s * (hw - 1.3), b.h - .20, 0, S[3], { b: .03 }); if (S === ST) { for (let z = -b.len / 2 - .5; z < b.len / 2 + .3;) { const l = .9 + r() * .8; k.box(.30, .24, l - .03, s * (hw - 2.5), b.h - .15, z + l / 2, r() < .5 ? cap : S[2], { b: .03 }); z += l; } slabs(k, r, s, hw - 2.35, hw - .44, b.len / 2 + .5, b.h - .045, WS, ST[1]); } /* a kerb and slabs */ const down = (z, l) => hits.some((q) => q[0] === s && Math.abs(q[1] - z) < q[2] / 2 + l); for (let z = -b.len / 2; z < b.len / 2; z += 1.25) if (down(z + .6, 0)) { if (r() < .6) k.box(.40, .16 + r() * .34, .5 + r() * .6, s * (hw - .24), b.h + .1, z + .6, S[r() * S.length | 0], { b: .03 }); } else k.box(.42, .86, 1.23, s * (hw - .24), b.h + .1, z + .6, S[r() * S.length | 0], { b: .02 }); for (let z = -b.len / 2; z < b.len / 2; z += 1.9) if (!down(z + .93, .6)) k.box(.62, .16, 1.87, s * (hw - .24), b.h + .95, z + .93, cap, { b: .03 });
      for (const e of [-1, 1]) { k.box(.95, 1.5, .95, s * (hw - .24), b.h - .1, e * (b.len / 2 + .3), S[2], { b: .04 }); k.box(1.15, .22, 1.15, s * (hw - .24), b.h + 1.4, e * (b.len / 2 + .3), cap, { b: .04 }); }
    }
  },
};
