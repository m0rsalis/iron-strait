// One recipe per game model. After alignment coordinates are metres, +z forward, ground at y = 0.
// part(t) sorts a triangle into a moving part, drop(t) removes it, paint(t) swaps in one of the game's own materials.
const O = (id, o = {}) => ({ f: 'obja/' + id, ...o }), F = (id, o = {}) => ({ f: 'fg/' + id, ...o }); const gear = /roue|axe|porteD|porteG|porteA|patte|tempA|articule|trappe|propdisc|propblur|HDR|chokes|porteroue/i;
// Which paint a triangle gets. auto: tyres are found by the round shape of their piece; trk(name): that piece is a track.
const round = (b, lo = .5, hi = 1.5) => { if (!b) return 0; const h = b[3] - b[2], d = b[5] - b[4]; return h > lo && h < hi && Math.abs(h - d) < h * .16 && b[1] - b[0] < h * .95 && b[2] < .55 ? h / 2 : 0; };
const rim = (t, r) => Math.hypot(t.y - (t.c[2] + t.c[3]) / 2, t.z - (t.c[4] + t.c[5]) / 2) / r;
const wheeled = (k = .60) => (t) => { const r = round(t.c, .7, 1.5); if (r && rim(t, r) > k) return 'rubber'; if (/glass/i.test(t.mat)) return 'glass'; };
const tracked = (x0, y0, k = .87) => (t) => { const r = round(t.c, .45, .95); if (r) return rim(t, r) > k ? 'rubber' : 'paint'; if (/track/i.test(t.mat + t.name)) return 'track'; const b = t.c; if (b && Math.min(Math.abs(b[0]), Math.abs(b[1])) > x0 && b[3] < y0 && b[1] - b[0] < .95 && b[1] * b[0] > 0 && !(b[2] > .5 && b[5] - b[4] > .5)) return 'track'; };
const tyres = (zs, r, k = .62) => (t) => { const d = Math.min(...zs.map((z) => Math.hypot(t.y - r, t.z - z))) / r; if (Math.abs(t.x) > .7 && d > k && d < 1.12) return 'rubber'; if (/glass/i.test(t.mat)) return 'glass'; };
const scan = (x0, y0, z0 = 9) => (t) => (Math.abs(t.x) > x0 && t.y < y0 && Math.abs(t.z) < z0 ? 'raw' : 'paint');
export const R = {
  // ---- NATO vehicles
  tank0: { hero: { tris: 60000, camo: .97 }, tris: 13000, src: [O('f4b253b8', { comp: 1, kind: (t) => { const r = round(t.c, .45, .95); return r ? (rim(t, r) > .87 ? 'rubber' : 'paint') : /material_8$/.test(t.mat) && t.y < 1.3 ? 'track' : 'paint'; }, yaw: 0, scale: .83, part: (t) => (/^M7|_M7_/.test(t.name) || ((t.c[2] > 1.3 || t.c[3] > 1.9) && !(t.c[3] < 1.72 && t.c[5] < -2.3)) ? 'tur' : 'hull') })] },
  ifv0: { hero: { tris: 30000, camo: .9 }, tris: 6000, src: [O('d741ad4c', { comp: 1, kind: tracked(1.0, 1.2), yaw: 0, scale: 1, node: (n) => n !== 'Object_3', part: (t) => (/turret|gun|cover/.test(t.mat) ? 'tur' : 'hull') })] },
  jeep0: { hero: { tris: 34000, camo: .92 }, tris: 7500, src: [O('2a98ea8a', { comp: 1, kind: (t) => (t.y < 1.0 && /material_4|^material_?\d*$/.test(t.mat) && round(t.c, .8, 1.2) ? 'rubber' : wheeled(.62)(t)), yaw: 0, size: 5.1 })] },
  truck0: { hero: { tris: 26000, camo: .55 }, tris: 11000, src: [O('5d19c751', { comp: 1, kind: wheeled(.58), yaw: 0, size: 7.0 })] },
  arty0: { hero: { tris: 40000, camo: .75 }, tris: 12000, src: [O('3a3fe13e', { kind: scan(1.0, 1.05), yaw: 90, align: 14, alignY: .5, scale: 1, drop: (t) => Math.abs(t.x) > 1.62 || t.y < .04 || (t.y < .5 && Math.abs(t.z) > 2.9) || (t.y < .5 && Math.abs(t.ny) > .5), part: (t) => (t.y > 1.72 && t.z < .95 || (Math.abs(t.x) < .3 && t.y > 1.95) ? 'tur' : 'hull') })] },
  mlrs0: { hero: { tris: 34000, camo: .97 }, tris: 11000, src: [O('0518d40c', { comp: 1, kind: tracked(.95, 1.15), yaw: -90, size: 6.97, part: (t) => (t.y > 1.35 && t.z < .6 ? 'tur' : 'hull') })] },
  spaa0: { hero: { tris: 50000, camo: .93 }, tris: 11000, src: [O('e4a76617', { comp: 1, kind: tracked(1.05, 1.2), yaw: 0, scale: .95, drop: (t) => t.y > 4.4, part: (t) => (t.y > 1.72 && !(t.z < -1.5 && t.y < 2.0) ? 'tur' : 'hull') })] },
  heli0: { hero: { tris: 34000, camo: .85 }, res: 512, tris: 15000, src: [O('3bc9b90c', { yaw: 90, size: 14.8, camo: .7, axis: 'z', noVC: 1, drop: (t) => t.y < .15 && false, part: (t) => (/ah6[23]/.test(t.name) || (t.name.startsWith('ah6') && t.y > 3.7) ? 'rotor' : 'hull') })] },
  apc0: { hero: { tris: 40000, camo: .97 }, tris: 11000, src: [O('m113', { kind: (t) => ({ track: 'track', rubber: 'rubber', glass: 'glass', canvas: 'cloth', wood: 'raw', dark: 'raw', white: 'raw', red: 'raw', brass: 'raw' }[t.mat]), yaw: 0, scale: 1, part: (t) => (/^tur/.test(t.name) ? 'tur' : 'hull') })] },
  // written as code by special.py, which hands them straight to hero.py. here: they keep their own origin, two of them sit on a hull of another model
  dana: { hero: { camo: .97, here: 1 } }, tos: { hero: { camo: .97, here: 1 } }, arv: { hero: { camo: .97, here: 1 } }, pit0: { hero: { camo: .97, here: 1 } }, pit1: { hero: { camo: .97, here: 1 } }, auto0: { hero: { camo: 0, here: 1 } }, auto1: { hero: { camo: 0, here: 1 } }, auto2: { hero: { camo: 0, here: 1 } }, auto3: { hero: { camo: 0, here: 1 } },
  scud0: { hero: { camo: .97, here: 1 } }, scud1: { hero: { camo: .97, here: 1 } }, abm0: { hero: { camo: .97, here: 1 } }, abm1: { hero: { camo: .97, here: 1 } },
  // three vehicles on one sheet: part -> the name of its own model, and how far forward it stood while it was baked
  svc0: { hero: { camo: .97, here: 1, split: { fix: ['fixer0', 0], amb: ['ambu0', 14], lay: ['mlay0', 28] } } }, svc1: { hero: { camo: .97, here: 1, split: { fix: ['fixer1', 0], amb: ['ambu1', 14], lay: ['mlay1', 28] } } },
  td0: { hero: { tris: 40000, camo: .97 }, tris: 11000, src: [O('m901', { kind: (t) => ({ track: 'track', rubber: 'rubber', glass: 'glass', canvas: 'cloth', wood: 'raw', dark: 'raw', white: 'raw', red: 'raw', brass: 'raw' }[t.mat]), yaw: 0, scale: 1, part: (t) => (/^tur/.test(t.name) ? 'tur' : 'hull') })] },
  heavy0: { hero: { tris: 60000, camo: .97 }, tris: 13000, src: [O('87ad15ba', { comp: 1, kind: (t) => { const b = t.c, r = round(b, .45, .95); if (r && b[1] - b[0] > .3) return rim(t, r) > .84 ? 'rubber' : 'paint'; return Math.min(Math.abs(b[0]), Math.abs(b[1])) > 1.0 && b[0] * b[1] > 0 && b[1] - b[0] > .4 && b[1] - b[0] < .8 && b[3] < 1.3 ? 'track' : 'paint'; }, yaw: 0, scale: .2716, off: [0, 0, .9], part: (t) => { const b = t.c; return (b[3] > 1.87 || b[2] > 1.68) && !(b[4] > 2.6 && Math.min(Math.abs(b[0]), Math.abs(b[1])) > .7) ? 'tur' : 'hull'; } })] },
  lift0: { hero: { tris: 36000, camo: .9 }, res: 512, tris: 13000, src: [O('ee81eb66', { comp: 1, yaw: 90, size: 15.4, part: (t) => (/mainrotor/.test(t.mat) && t.c[2] > 2.6 ? 'rotor' : /Object_13$/.test(t.name) ? 'tail' : 'hull') })] },
  // ---- Soviet vehicles
  heavy1: { hero: { tris: 60000, camo: .9 }, tris: 13000, src: [O('9dc882be', { comp: 1, kind: (t) => (/tracks/.test(t.mat) ? 'track' : tracked(1.0, 1.1)(t)), yaw: 180, scale: .97, off: [0, 0, 1.2], node: (n) => !/Object_(1\d|20|2)$/.test(n), part: (t) => (t.c[2] > 1.38 && t.c[3] > 1.6 ? 'tur' : 'hull') })] },
  apc1: { hero: { tris: 34000, camo: .95 }, tris: 11000, src: [O('d38c5f52', { comp: 1, kind: tracked(.95, 1.05), yaw: 90, size: 6.9, off: [0, 0, -.45], drop: (t) => t.c[5] < -3.0 && t.c[4] < -3.1, part: (t) => (Math.hypot((t.c[0] + t.c[1]) / 2 + .7, (t.c[4] + t.c[5]) / 2 - .98) < .45 && t.c[2] > 1.565 && t.c[1] - t.c[0] < .7 ? 'tur' : 'hull') })] },
  td1: { hero: { tris: 9000, camo: .6 }, tris: 6000, src: [O('dc3ae496', { comp: 1, mat: (m) => !/Ground|__b/.test(m), kind: wheeled(.6), yaw: 0, size: 5.75, part: (t) => (t.c[2] > 2.03 && t.c[4] < 1 ? 'tur' : 'hull') })] },
  lift1: { hero: { tris: 36000, camo: .8 }, res: 512, tris: 13000, src: [O('ab981d28', { comp: 1, yaw: 0, size: 18.2, off: [-.72, 0, 0], part: (t) => (/Rotor_Hub/.test(t.name) ? 'rotor' : /rotor_q/.test(t.name) ? 'tail' : 'hull') })] },
  tank1: { hero: { tris: 45000, camo: .88 }, tris: 19000, src: [O('fe83405a', { kind: (t) => { const b = t.c, h = b && b[3] - b[2]; if (/_1/.test(t.mat)) return 'track'; if (h > .65 && h < .8 && b[3] < .85 && b[1] - b[0] < .6 && Math.hypot(t.y - (b[2] + b[3]) / 2, t.z - (b[4] + b[5]) / 2) > h * .44) return 'rubber'; }, yaw: 0, scale: 1, camo: .3, comp: 1, grp: (n) => (/\.008_0$/.test(n) ? 'gun' : ''), part: (t) => ((/\.007_0$/.test(t.name) && t.c[2] > .4) || (/\.008_0$/.test(t.name) && t.c[2] > .4) ? 'tur' : 'hull') })] },
  ifv1: { hero: { tris: 34000, camo: .8 }, tris: 11000, src: [O('fe516c43', { kind: scan(.95, .95), yaw: 0, align: 8, size: 6.9, p: .002, gain: .85, sat: .9, camo: .8, bake: 12000, drop: (t) => t.y < .05 && t.ny > .5, part: (t) => (t.y > 1.74 && (Math.hypot(t.x, t.z + .2) < 1.22 || (Math.abs(t.x - .09) < .22 && t.z > 0 && t.y > 1.95)) ? 'tur' : 'hull') })] },
  jeep1: { hero: { tris: 40000, camo: .95 }, tris: 6500, src: [O('b4c54c04', { comp: 1, kind: (t) => (/tyre/.test(t.mat) ? 'rubber' : null), yaw: 0, size: 7.65, part: (t) => (t.y > 1.93 && t.c && t.c[3] < 3 && Math.hypot(t.x, t.z - .85) < .85 && t.c[1] - t.c[0] < 1.7 ? 'tur' : 'hull') })] },
  truck1: { hero: { tris: 30000, camo: .55 }, tris: 8500, src: [O('5c1c4ff2', { comp: 1, kind: (t) => (/Material1$/.test(t.mat) ? 'glass' : wheeled(.62)(t)), yaw: -90, size: 7.04 })] },
  arty1: { hero: { tris: 44000, camo: .93 }, tris: 12000, src: [O('369d8a7e', { comp: 1, kind: (t) => (/stek/i.test(t.mat) ? 'glass' : tracked(.95, 1.25)(t)), yaw: 0, size: 6.95, part: (t) => 'hull' }), O('3a3fe13e', { kind: () => 'paint', yaw: 90, align: 14, alignY: .5, scale: .97, bake: 1, off: [0, -.02, -.35], part: (t) => (t.y > 1.72 && t.z < .6 || (Math.abs(t.x) < .3 && t.y > 1.95) ? (Math.abs(t.x) < 1.6 ? 'tur' : null) : null) })] },
  mlrs1: { hero: { tris: 16000, camo: .25 }, tris: 12000, src: [O('0a358a81', { comp: 1, kind: tyres([-1.14, -2.6, 2.49], .63), yaw: 0, axis: 'z', size: 7.6, camo: .2, node: (n) => n !== 'Object_2', part: (t) => (t.y > 1.45 && t.z < .55 ? 'tur' : 'hull') })] },
  spaa1: { hero: { tris: 20000, camo: .9 }, res: 512, tris: 13000, src: [F('zsu', { kind: tracked(1.0, 1.1), yaw: 90, size: 6.4, camo: .8, part: (t) => (/turret|gun|observer|radar/.test(t.name) ? 'tur' : 'hull') })] },
  heli1: { hero: { tris: 40000, camo: .2 }, tris: 16000, src: [O('5d0b5d8d', { comp: 1, yaw: 25, align: 20, alignY: 0, size: 18.4, drop: (t) => { const b = t.c, L = Math.max(b[1] - b[0], b[5] - b[4]); return (b[2] > 3.1 && L > 2) || (b[2] > 2.4 && b[5] < -5 && b[0] * b[1] > 0 && Math.min(Math.abs(b[0]), Math.abs(b[1])) > .35) || (b[2] > 1.5 && b[5] < -6.8 && b[1] - b[0] < .6 && b[0] * b[1] > 0) || (L < .03); } })] },
  mcv1: { hero: { tris: 26000, camo: .7 }, res: 512, tris: 13000, src: [O('1bbcef68', { kind: tyres([2.65, -1.08, -2.55], .66), yaw: 0, size: 8.6, camo: .2, node: (n) => n !== 'Object_2' })] },
  mcv0: { hero: { tris: 34000, camo: .85 }, tris: 13000, src: [O('5d19c751', { comp: 1, kind: wheeled(.58), yaw: 0, size: 7.6, drop: (t) => t.z < .75 && t.y > 1.32 }), O('ed8dd9fe', { align: 0, yaw: 90, alignY: .5, size: 4.7, p: .02, off: [0, 1.25, -1.45], sat: .5, camo: .85, bake: 5000, drop: (t) => t.y < 1.6 || Math.abs(t.x) > 1.5 })] },
  // ---- aircraft
  jet0: { hero: { tris: 26000, camo: .6 }, res: 512, tris: 9000, src: [O('8fec9884', { yaw: 90, size: 16, camo: .75, noVC: 1 })] },
  jet1: { hero: { tris: 24000, camo: .1 }, tris: 9000, src: [O('a9d22acd', { yaw: 35, align: 20, alignY: 0, size: 17, noVC: 1 })] },
  plane0: { hero: { tris: 26000, camo: .1 }, tris: 9000, src: [O('361991c9', { yaw: 90, size: 25.6 })] },
  plane1: { hero: { tris: 20000, camo: .4 }, res: 512, tris: 9000, src: [F('an12', { yaw: 90, size: 30, camo: .5, node: (n) => !/roue|axe|HDR|propdisc|propblur|chokes/.test(n) })] },
  // ---- infantry (hull only; legs are bent in the shader)
  inf0: { hero: { tris: 15000 }, tris: 6400, src: [O('66df4b28', { kind: () => 'cloth', yaw: 0, axis: 'y', size: 1.86, p: 0, part: () => 'a' }), O('84748713', { kind: () => 'cloth', yaw: 0, scale: 1.02, part: (t) => (/_(18[4-9]|19\d)$/.test(t.name) ? null : 'b') })] },
  inf1: { hero: { tris: 24000 }, tris: 7600, src: [O('09b1b3c4', { kind: () => 'cloth', yaw: 0, axis: 'y', size: 1.84, part: (t) => (t.x < 0 ? 'a' : 'b') }), O('43a561e9', { kind: () => 'cloth', yaw: 0, axis: 'y', size: 1.86, p: 0, part: () => 'c' })] },
  spec1: { tris: 4200, src: [O('e92cf805', { yaw: 0, axis: 'y', size: 1.9, camo: .3 })] },
  // ---- buildings
  hq: { tris: 15000, src: [O('f2204798', { yaw: 0, size: 14, axis: 'x', sat: .55, gain: .95, off: [-.6, .1, -1.4] }), O('9e7f035e', { yaw: 0, axis: 'y', size: 13.5, sat: .55, gain: .8, off: [5.4, .1, 4.9] })] },
  power: { tris: 11000, src: [O('3290c577', { yaw: 0, axis: 'z', size: 8.7, off: [-1.2, .1, 0], pre: (x, y, z) => [z, y, -x] })] },
  depot: { res: 512, tris: 7000, src: [O('5213606f', { yaw: 90, axis: 'x', size: 11.2, off: [-1.9, .1, -1.7], camo: .15 })] },
  barracks: { tris: 7000, src: [O('6bf1d1cb', { yaw: 90, axis: 'x', size: 33, p: 0, off: [0, 0, 0], drop: (t) => Math.hypot(t.x, t.z) > 7.5 || t.lo < .4 && t.ny > .25 })] },
  factory: { tris: 60000, src: [O('4bb58f75', { yaw: 0, axis: 'x', size: 18, off: [0, .1, -.6], sat: .85, drop: (t) => t.y > 9.3 || (t.y > 8.75 && Math.abs(t.x) < 7.5 && Math.abs(t.z + .6) < 5.5), paint: (t) => (t.ny > .7 && t.y > 7 ? 'roof' : null) })] },
  radar: { res: 512, tris: 7000, src: [O('e48dc73a', { yaw: 90, axis: 'x', size: 5.6, bake: 6000, sat: .35, p: .01, off: [0, .1, -.5] })] },
  radarA: { hero: { tris: 9000, camo: 0 }, tris: 5000, src: [F('p12', { kind: () => 'raw', yaw: 90, scale: .62, noBlend: false, node: (n) => /Array/.test(n) })] },
  airfield: { res: 512, tris: 7000, src: [O('d86713d6', { yaw: 0, axis: 'x', size: 9.6, off: [-4.6, .1, -1.2] }), O('9e7f035e', { axis: 'y', size: 10.5, sat: .55, gain: .8, off: [7.2, .1, -5.2] })] },
  repair: { res: 512, tris: 9000, src: [O('316c4f80', { yaw: 0, axis: 'z', size: 10.6, off: [.2, .1, -.4] })] },
  tech: { tris: 5000, src: [O('770acf6b', { yaw: 0, axis: 'x', size: 10.6, off: [0, .1, 0], sat: .9, paint: (t) => (t.ny > .7 ? 'roof' : null) })] },
  silo: { hero: { tris: 38000, camo: .75 }, res: 512, tris: 15000, src: [O('fe6d547e', { comp: 1, kind: wheeled(.62), yaw: 0, size: 10.8, camo: 1, off: [0, .25, 0] })] },
  bunker: { res: 512, tris: 5000, src: [O('7504d87d', { yaw: 0, align: 10, axis: 'x', size: 3.9, p: .01, off: [0, -.15, 0], bake: 4500 })] },
  sam0: { hero: { tris: 14000, camo: .9 }, res: 512, tris: 6000, src: [F('patriot', { comp: 1, kind: wheeled(.62), yaw: 90, size: 11.4, camo: .8, off: [0, .1, 1.3], drop: (t) => t.z > 3.2 && !/Launcher/.test(t.name), part: (t) => (/^Launcher/.test(t.name) ? 'tur' : 'hull') })] },
  sam1: { hero: { tris: 18000, camo: .85 }, res: 512, tris: 9000, src: [F('sa6', { comp: 1, kind: (t) => (/Missile/.test(t.name) ? 'raw' : tracked(1.0, 1.15)(t)), yaw: 90, size: 7.2, camo: .45, off: [0, .1, 0], part: (t) => (/launcher|Missile|support/.test(t.name) ? 'tur' : 'hull') })] },
  oil: { hero: { tris: 14000, camo: 0, pal: [[68, 36, 8, 156, 148, 134], [0, 0, 0, 66, 70, 63], [232, 168, 10, 186, 138, 44], [232, 0, 12, 142, 48, 32]] }, tris: 9000, src: [O('08f0fc1d', { kind: () => 'raw', yaw: 0, axis: 'x', size: 7.6, p: 0, paint: (t) => (t.y < .42 && t.ny > .5 ? 'conc' : null), drop: (t) => false, part: (t) => 'hull' })] },
  house0: { res: 512, tris: 7000, src: [O('5382f0f9', { yaw: 0, axis: 'x', size: 8.6, off: [0, .02, 0] })] },
  house1: { res: 512, tris: 9000, src: [O('f00cf20d', { yaw: 90, axis: 'x', size: 23.5, p: 0, off: [7.6, .02, 0], node: (n) => !/ivy/i.test(n), drop: (t) => t.x > 4.6 || t.x < -4.6 })] },
  house20: { res: 512, tris: 2300, src: [O('18d1d4af', { yaw: 0, axis: 'x', size: 11.6, off: [0, .02, 0] })] },
  house21: { res: 512, tris: 6000, src: [O('0dafa7aa', { yaw: 90, axis: 'x', size: 11.6, off: [0, .02, 0] })] },
  barn0: { res: 512, tris: 7000, src: [O('55b72929', { yaw: 30, align: 25, axis: 'x', size: 9.2, p: .02, bake: 6000, gain: .8, drop: (t) => t.y < .15 })] },
  barn1: { res: 512, tris: 6000, src: [O('ad7e0906', { yaw: 0, axis: 'x', size: 33, p: .002, bake: 6000, drop: (t) => Math.abs(t.x) > 5.9 || Math.abs(t.z) > 3.9 || t.y < .55 || (t.x > 0 && t.y > 4.75 - Math.abs(t.z + 1.0) * .62 + .25) })] },
  // ---- civilian vehicles left standing around
  car0: { res: 512, tris: 4200, src: [O('8492f930', { yaw: 0, size: 4.75, gain: .8 })] },
  car1: { res: 512, tris: 4200, src: [O('95d34f63', { yaw: 0, size: 4.1, paint: (t) => (/glass/.test(t.mat) ? 'glass' : null) })] },
  car2: { res: 512, tris: 4500, src: [O('b6eb96e2', { yaw: 0, size: 4.1, gain: 1.25, paint: (t) => (/02/.test(t.mat) ? 'glass' : null) })] },
  car3: { res: 512, tris: 1500, src: [O('701066df', { yaw: 0, size: 4.4, node: (n) => /default002/.test(n) })] },
  tractor: { res: 512, tris: 7000, src: [O('e9e844f2', { yaw: 0, size: 3.9, sat: .8, gain: .9 })] },
  church: { tris: 11000, src: [O('c95d5741', { yaw: 0, axis: 'y', size: 13.5, p: 0, node: (n) => !/^Plane/.test(n) })] },
};
