// Landscapes built by industry: a refinery, an air base, an opencast mine and a power station. What they are called and who fights there: docs/story.md.
// paved(x, z): 1 where the ground is concrete. road: straight streets, each with its twin on the other side of the middle.
import { hyp } from './dm.js';
import { smooth } from './map.js';
import { mix, noises, chain } from './lay.js';

const P = (x, z) => ({ x, z }), inside = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
// routes in pairs: a chain of places, and the same turned round
const paths = () => { const all = []; return { all, add: (...l) => { const t = chain(...l.map((p) => P(-p.x, -p.z))); chain(...l).forEach((r, i) => all.push(r, t[i])); } }; };
// a wall of concrete slabs around the works, a third of it gone; gates stay open where a road leads through
const fence = (prop, X, Z, S) => { for (let x = -X + 8; x < X; x += 8) if (((x * 7 + S) >> 3) % 7 % 3) prop('wall', x, -Z - 2, 0, 8, 4, 1); for (let z = -Z + 8; z < Z; z += 8) if (((z * 5 + S) >> 3) % 7 % 3) prop('wall', -X - 2, z, 1.5708, 4, 8, 1); };
const put = (close, l) => { for (const [t, x, z, f, far] of l) close(t, x, z, far ?? 3, f); };

// A refinery on flat marsh land. Six blocks of works between straight streets, with tank farms at two corners and a flare at the other two. Fields around it
export function refinery(S) {
  const { even, fine } = noises(S), works = (x, z, m = 0) => Math.abs(x) < 132 + m && Math.abs(z) < 108 + m;
  const wood = (x, z) => { const a = Math.max(Math.abs(x), Math.abs(z)), n = even(x, z, 30, 9); return !works(x, z, 16) && (n > .062 || a > 256 && n > -.03) ? 1 : 0; };
  return {
    base: 52, twins: 1, starts: [[-200, 184], [200, -184], [-200, -184], [200, 184]], folk: [0, 9], village: { x: 0, z: 0, r: 128 },
    nodes: [[-244, 138, 36000], [-154, -226, 36000], [-20, -152, 32000], [-226, -10, 32000], [96, -14, 28000]], oils: [[-60, -136], [84, -134]], hamlets: [[-206, -84]], wood,
    height: (x, z, calm) => 3.2 + (even(x, z, 40, 20) * 3.2 + fine(x, z, 9) * .6) * (1 - calm) * (works(x, z, 14) ? 0 : 1),
    shut: () => false, bridges: [],
    paved: (x, z) => { if (!works(x, z)) return 0; const X = Math.abs(x), Z = Math.abs(z), st = X < 7 || Z < 7 || Math.abs(X - 63) < 6 || X > 124 || Z > 100; return st ? 1 : even(x, z, 17, 3) > -.035 ? 1 : 0; },
    tar: (x, z) => { const X = Math.abs(x), Z = Math.abs(z); return X < 5.5 || Z < 5.5 || Math.abs(X - 63) < 4.5 || Math.abs(X - 128) < 4.5 || Math.abs(Z - 104) < 4.5 ? 1 : 0; },
    routes: (s, h, n) => { const { all, add } = paths(); add(P(-128, 0), P(-63, 0), P(0, 0)); add(P(0, -104), P(0, -52), P(0, 0)); add(P(-128, -104), P(-63, -104), P(0, -104), P(63, -104), P(128, -104)); add(P(-128, -104), P(-128, 0), P(-128, 104)); add(P(-63, -104), P(-63, -52), P(-63, 0), P(-63, 52), P(-63, 104));
      add(s[0], P(-128, 104)); add(s[2], P(-128, -104)); add(s[0], P(-226, 60), P(-168, 0), P(-128, 0)); add(s[2], h[0], P(-168, 0)); add(s[2], P(-60, -190), P(0, -104)); add(P(-60, -190), s[1]); add(s[0], n[0]); add(s[2], n[2]); return all; },
    town: ({ close, run, prop }) => { run('wing', 31, -86, ['#=#']); run('wing', 96, -58, ['#=#', '..#']); put(close, [
      ['tankf', -112, -86], ['tankf', -94, -86], ['tankf', -78, -86], ['tankf', -112, -66], ['tankf', -94, -66], ['tankf', -78, -66], ['tankf', -112, -44], ['tankf', -94, -44], ['pipes', -98, -26, 0], ['hall', -94, -14, 0, 1],
      ['column', -42, -84, 0], ['column', -42, -54, 0], ['pipev', -22, -84], ['pipev', -22, -64], ['pipev', -22, -44], ['hall', -38, -22, 0], ['tankf', -14, -88], ['tankf', -14, -34],
      ['column', 24, -56, 0], ['column', 24, -36, 0], ['pipev', 46, -58], ['pipev', 46, -38], ['tankf', 26, -18],
      ['flare', 114, -90], ['tankf', 78, -88], ['tankf', 94, -88], ['pipes', 82, -46, 0], ['column', 84, -34, 0], ['tankf', 78, -16], ['tankf', 112, -14],
      ['pipes', -42, -70, 0], ['pipes', -42, -38, 0], ['column', -12, -62, 0], ['tankf', -50, -92], ['pipes', 26, -46, 0], ['pipes', 26, -26, 0], ['column', 48, -70, 0], ['tankf', 14, -14], ['hall', 50, -16, 0], ['pipev', -70, -56], ['pipev', -70, -36], ['ctower', -74, -14, 0]]);
      fence(prop, 136, 112, 3);
      for (const [x, z] of [[-84, 22], [-84, 29], [-84, 36], [-96, 22], [-96, 29], [76, -72], [76, -65], [-52, -36], [14, -72]]) prop('cont', x, z, 0, 8, 4);
      put(close, [['house2', -206, -84, undefined, 5], ['house', -222, -72, undefined, 6], ['house2', -190, -72, undefined, 6], ['barn', -220, -100, undefined, 6], ['house', -196, -100, undefined, 6]]); },
  };
}

// A giant air base in the rain. The runway cuts the land in two, with taxiways, aprons and rows of shelters on both sides of it. run: where the paint goes (terrain.js)
export function airbase(S) {
  const { even, fine } = noises(S), L = 336, flatK = (x, z) => smooth(196, 164, Math.abs(z)) * smooth(380, 352, Math.abs(x));
  const wood = (x, z) => { const Z = Math.abs(z), a = Math.max(Math.abs(x), Z), n = even(x, z, 34, 9); return Z > 172 && n > .035 || a > 366 && n > -.02 && Z > 60 ? 1 : 0; };
  return {
    seats: 6, base: 52, twins: 1, starts: [[-292, 252], [292, -252], [0, 292], [0, -292], [292, 252], [-292, -252]], folk: [0, 9], village: { x: 0, z: 0, r: 40 }, run: [L, 23],
    nodes: [[-344, 220, 36000], [52, 324, 36000], [344, 220, 36000], [-146, 236, 32000], [146, 236, 32000], [-352, 34, 32000], [-196, -36, 28000], [70, 40, 28000]], oils: [[-216, 176], [92, 190]], hamlets: [[-150, 300], [170, 306]], wood,
    height: (x, z, calm) => 3.4 + (even(x, z, 44, 20) * 6 + fine(x, z, 9) * .7) * (1 - calm) * (1 - flatK(x, z)),
    shut: () => false, bridges: [], mown: (x, z) => Math.abs(z) < 152 && Math.abs(x) < 352,
    paved: (x, z) => { const X = Math.abs(x), Z = Math.abs(z); if (X < L && Z < 23) return 1; if (X < L && Z > 58 && Z < 74) return 1; if (Z < 60 && (Math.abs(X - 322) < 11 || Math.abs(X - 128) < 9)) return 1; if (Z < 152 && Z > 72 && X < 142) return 1; if (Z > 72 && Z < 124 && [196, 236, 276].some((a) => Math.abs(X - a) < 9)) return 1; return Z > 96 && Z < 124 && X > 190 && X < 284 ? 1 : 0; },
    routes: (s, h, n) => { const { all, add } = paths(); add(s[0], P(-292, 150), P(-236, 160), P(-150, 160), P(0, 160)); add(s[4], P(292, 150), P(236, 160), P(150, 160), P(0, 160)); add(s[2], P(0, 160), P(0, 66), P(0, 0)); add(s[0], h[0], s[2]); add(s[2], h[2], s[4]); add(P(-322, 66), P(-322, 0)); add(P(-292, 150), P(-322, 66)); add(P(292, 150), P(322, 66)); add(P(-128, 66), P(-128, 0)); add(P(128, 66), P(128, 0)); add(s[0], n[0]); add(s[2], n[2]); add(s[4], n[4]); return all; },
    town: ({ close, run, prop }) => { run('term', -28, -140, ['012']); run('wing', 36, -140, ['#=#']); put(close, [
      ['ctower', 26, -96, 0], ['bighang', -130, -136, 0], ['bighang', -102, -136, 0], ['bighang', -74, -136, 0], ['bighang', 74, -136, 0], ['bighang', 102, -136, 0], ['bighang', 130, -136, 0],
      ['shelter', -196, -130, 0], ['shelter', -236, -130, 0], ['shelter', -276, -130, 0], ['shelter', 196, -130, 0], ['shelter', 236, -130, 0], ['shelter', 276, -130, 0], ['shelter', -216, -88, 2], ['shelter', -256, -88, 2], ['shelter', 216, -88, 2], ['shelter', 256, -88, 2],
      ['tankf', -168, -178], ['tankf', -150, -178], ['tankf', -168, -196], ['swyd', 160, -180, 0], ['wtower', 146, -168]]);
      for (const [x, z] of [[-34, -92], [-34, -99], [-44, -92], [92, -92], [92, -99], [102, -95], [-104, -92]]) prop('cont', x, z, 0, 8, 4);
      for (const [t, x, z, a, w, h] of [['bomber', -60, -96, .1, 16, 16], ['cas', 44, -102, -.2, 12, 12], ['cas', 62, -100, .3, 12, 12], ['fighter', -120, -98, 0, 12, 12], ['lift', 118, -88, .8, 12, 12], ['bomber', 176, -40, 1.9, 16, 16], ['fighter', 226, -104, .2, 12, 12]]) prop('@' + t, x, z, a, w, h);
      put(close, [['house2', -150, 300, undefined, 5], ['house', -136, 288, undefined, 6], ['barn', -166, 290, undefined, 6], ['house2', -140, 312, undefined, 6], ['house2', 170, 306, undefined, 5], ['house', 184, 294, undefined, 6], ['barn', 156, 296, undefined, 6], ['church', 178, 322, undefined, 7]]); },
  };
}

// An opencast mine: three terraces down to the coal, with the excavators at the bottom, and the old deep mine with its winding towers on the rim
export function pit(S) {
  const { even, fine } = noises(S), C = .9563, D = .2924, RIM = 22.4;
  // how far a point is from the middle of the pit, 1 at its rim
  const rho = (x, z) => { const u = x * C - z * D, v = x * D + z * C; return hyp(u / 142, v / 108) + even(x, z, 42, 3) * .30 + fine(x, z, 11) * .03; };
  const step = (r) => { let h = 3; for (const [at, up] of [[.50, 6.4], [.75, 6.5], [1, 6.5]]) h += up * smooth(at - .024, at + .024, r); return h; };
  const wood = (x, z) => { const r = rho(x, z), a = Math.max(Math.abs(x), Math.abs(z)), n = even(x, z, 30, 9); return r > 1.3 && !yard(x, z, 14) && (n > .05 || a > 254 && n > -.02) ? 1 : 0; };
  // the works of the old deep mine, on the rim at either end
  const yard = (x, z, m = 0) => { const [X, Z] = z > 0 ? [-x, -z] : [x, z]; return inside(X, Z, -200 - m, -112 + m, -142 - m, -70 + m); };
  return {
    base: 52, twins: 1, starts: [[-206, 174], [206, -174], [-206, -174], [206, 174]], folk: [0, 9], village: { x: 0, z: 0, r: 34 }, wood, mown: (x, z) => rho(x, z) < 1.04 || yard(x, z, 4),
    paved: (x, z) => yard(x, z) && even(x, z, 15, 3) > -.045 ? 1 : 0, coal: (x, z) => smooth(1.05, .5, rho(x, z)),
    nodes: [[-250, 130, 36000], [-160, -226, 36000], [-44, 24, 40000], [-226, -20, 32000], [0, -196, 32000]], oils: [[-178, 40], [86, -170]], hamlets: [[-212, 44]],
    height: (x, z, calm) => { const r = rho(x, z); return r > 1.03 ? RIM + (even(x, z, 40, 20) * 5 + fine(x, z, 9) * .7) * (1 - calm) * smooth(1.03, 1.25, r) : step(r) + fine(x, z, 8) * .5 * (1 - calm); },
    shut: () => false, bridges: [],
    routes: (s, h, n) => { const { all, add } = paths(); add(s[0], P(-150, 96), P(-96, 60), P(-44, 24)); add(s[2], P(-140, -104), P(-84, -70), P(-34, -26), P(0, 0)); add(n[4], P(0, 0)); add(s[2], P(-60, -160), n[8], P(90, -150), s[1]); add(s[0], h[0], n[6], s[2]); add(s[0], n[0]); add(s[2], n[2]); return all; },
    town: ({ close, run, prop }) => { run('wing', 30, -158, ['#=#'], 14); put(close, [['digger', 22, 34, 0, 4], ['digger', -36, -2, 0, 2], ['wind', -184, -84, 0, 3], ['wind', -184, -112, 0, 3], ['washer', -160, -128, undefined, 3], ['turb', -126, -128, 0, 3], ['swyd', -160, -80, 0, 3], ['pipes', -140, -112, 0, 3], ['pipes', -120, -112, 0, 3], ['tankf', -122, -84, undefined, 3], ['tankf', 66, -168, undefined, 4],
      ['house2', -212, 44, undefined, 5], ['house', -226, 32, undefined, 6], ['house2', -198, 32, undefined, 6], ['house', -230, 54, undefined, 6], ['mag', -210, 20, undefined, 6]]);
      for (const [x, z] of [[-140, -80], [-140, -87], [-104, -124], [-190, -138], [-180, -138]]) prop('cont', x, z, 0, 8, 4); },
  };
}

// A power station in wet snow, for two. Two pairs of cooling towers, the turbine halls back to back around the middle, a coal yard and the switchyards
export function station(S) {
  const { even, fine } = noises(S), works = (x, z, m = 0) => Math.abs(x) < 112 + m && Math.abs(z) < 88 + m;
  const wood = (x, z) => { const a = Math.max(Math.abs(x), Math.abs(z)), n = even(x, z, 28, 9); return !works(x, z, 14) && (n > .05 || a > 198 && n > -.02) ? 1 : 0; };
  return {
    seats: 2, base: 50, twins: 1, starts: [[-150, 142], [150, -142]], folk: [0, 7], village: { x: 0, z: 0, r: 104 },
    nodes: [[-192, 104, 36000], [-86, 176, 36000], [-180, -30, 30000], [-60, -140, 32000], [60, -112, 24000]], oils: [[-150, 40], [-150, -120]], hamlets: [[-176, -96]], wood,
    height: (x, z, calm) => 3.2 + (even(x, z, 36, 20) * 4 + fine(x, z, 9) * .6) * (1 - calm) * (works(x, z, 14) ? 0 : 1),
    shut: () => false, bridges: [],
    paved: (x, z) => { if (!works(x, z)) return 0; const X = Math.abs(x), Z = Math.abs(z); return X > 104 || Z > 80 || Z < 7 || Math.abs(x + z * .2) < 7 || even(x, z, 15, 3) > -.03 ? 1 : 0; },
    tar: (x, z) => { const X = Math.abs(x), Z = Math.abs(z); return X < 5.5 || Z < 5.5 || Math.abs(X - 108) < 4.5 || Math.abs(Z - 84) < 4.5 ? 1 : 0; },
    routes: (s, h, n) => { const { all, add } = paths(); add(P(-108, 84), P(-108, 62), P(-108, 40), P(-108, 20), P(-108, 0), P(-108, -84), P(0, -84), P(108, -84)); /* in short steps, so that the road stays straight beside the power house */ add(P(-108, 0), P(-50, 0), P(0, 0)); add(P(0, -84), P(0, 0)); add(s[0], P(-108, 84)); add(s[0], P(-160, 60), P(-160, 0), P(-108, 0)); add(P(-160, 0), h[0], P(-108, -84)); add(s[0], P(0, 150), P(0, 84)); add(s[0], n[0]); add(s[0], n[2]); return all; },
    town: ({ close, run, prop }) => { fence(prop, 116, 92, 5); run('phouse', -54, 46, ['0123'], 4); run('wing', -36, 70, ['#=#']); put(close, [['cooler', -78, -52, 0, 2], ['cooler', -38, -52, 0, 2], ['washer', -88, 70], ['swyd', -72, 18, 0], ['swyd', -50, 18, 0], ['pipes', -90, -22, 0], ['pipes', -68, -22, 0], ['pipes', -46, -22, 0], ['tankf', -14, -34], ['column', -14, -60, 0, 3]]);
      for (const [x, z] of [[20, -30], [20, -37], [30, -30], [-94, 62], [-84, 62]]) prop('cont', x, z, 0, 8, 4);
      put(close, [['house2', -176, -96, undefined, 5], ['house', -188, -84, undefined, 6], ['mag', -170, -112, undefined, 6], ['house', -190, -110, undefined, 6]]); },
  };
}
