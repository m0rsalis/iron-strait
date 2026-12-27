// Bridges. The ground itself carries the traffic (see `bridges` in map.js); what is built here stands around that bank of earth and hides it:
// walls with arches, parapets and pavements. A bridge is modelled along z, its middle at 0, with y = 0 at the water.
import { mat } from './kit.js';
import { lib } from './models.js';
const M = lib.M, rgb = lib.rgb, m = (r, g, b, t = 2, ro = 1) => mat(t, rgb(r, g, b), ro, 0);
const ST = [m(.44, .43, .39), m(.38, .37, .34), m(.50, .48, .43), m(.33, .33, .31)], CAP = m(.54, .53, .49), DARK = m(.018, .020, .020), WALK = m(.36, .35, .33);
const LS = [m(.52, .43, .29), m(.46, .37, .25), m(.58, .49, .34), m(.40, .33, .23)], LC = m(.62, .53, .37), LW = m(.45, .37, .26);
const BE = [m(.42, .41, .38), m(.50, .49, .455), m(.33, .325, .30)], GR = [m(.34, .305, .30), m(.29, .265, .262), m(.375, .34, .33)], IRON = mat(1, rgb(.045, .060, .052), .7, .5);
// four metres of river wall: granite down into the water, a parapet on top. Along x, the water towards +z, y = 0 at the water
export const quayModel = (k) => { const r = rnd(19); k.box(4.06, 8, 1.5, 0, -5.2, -.35, GR[1], { b: 0 }); for (let y = -1.3, j = 0; y < 2.7; y += .68, j++) for (let x = -2 - (j % 2) * .7; x < 2; x += 1.4) { const a = Math.max(-2, x), e = Math.min(2, x + 1.4); if (e - a > .1) k.box(e - a - .03, .65, .3, (a + e) / 2, y, .42, y < -.3 ? DARK : GR[r() * 3 | 0], { b: .03 }); } k.box(4.04, .22, 2.0, 0, 2.86, -.25, GR[0], { b: .03 }); k.box(4.02, .72, .42, 0, 3.05, .28, GR[2], { b: .03 }); k.box(4.04, .16, .60, 0, 3.75, .28, GR[0], { b: .03 }); k.box(.62, 1.02, .66, -2, 3.02, .28, GR[1], { b: .04 }); };
const rnd = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
export const bridgeModel = {
  // cut stone, one round arch beside the other
  // the same of yellow limestone, and high: the whole deck is paved, since nothing grows and nothing slides at sixteen metres
  lime(k, B) { const b = { ...B, w: B.w + 2.4 }; bridgeModel.stone(k, b, LS, LC, LW); const r = rnd(31), hw = b.w / 2 + 2; for (let z = -b.len / 2 - 2; z < b.len / 2 + 1.9; z += .82) for (let x = -hw + 2.4; x < hw - 2.5; x += .84) k.box(.80, .24, .78, x + .42 + (r() - .5) * .04, b.h - .17 + r() * .035, z + .4 + (r() - .5) * .04, r() < .3 ? LW : LS[r() * LS.length | 0], { b: .03 }); },
  // a town bridge of the thirties: piers of granite, a flat deck of concrete girders, railings of cast iron
  beton(k, b) {
    const r = rnd(41), hw = b.w / 2 + 1.6, n = 3, bay = (b.len - 2) / n; for (const s of [-1, 1]) {
      k.box(.1, b.h + 4.6, b.len, s * (hw - 1.2), -5, 0, DARK, { b: 0 }); k.box(.5, 1.05, b.len + 1, s * (hw - .25), b.h - 1.15, 0, BE[0], { b: .04 }); k.box(.7, .16, b.len + 1.2, s * (hw - .28), b.h - .12, 0, BE[1], { b: .03 }); k.box(.62, .14, b.len + .6, s * (hw - .30), b.h - 1.25, 0, BE[2], { b: .02 });
      for (let i = 1; i < n; i++) { const z = -b.len / 2 + 1 + i * bay; for (let y = -3; y < b.h - 1.3; y += .72) k.box(1.8 - (y + 3) * .06, .70, 2.2 - (y + 3) * .06, s * (hw - .5), y, z + (r() - .5) * .02, GR[r() * 3 | 0], { b: .03 }); k.box(2.0, .35, 2.4, s * (hw - .5), b.h - 1.55, z, GR[0], { b: .05 }); }
      k.box(1.7, .16, b.len + 1, s * (hw - 1.2), b.h - .06, 0, WALK, { b: .02 }); for (const y of [.18, .98]) k.box(.09, .08, b.len, s * (hw - .28), b.h + y, 0, IRON, { b: 0 }); for (let z = -b.len / 2 + .2; z < b.len / 2; z += .42) k.box(.05, .82, .05, s * (hw - .28), b.h + .16, z, IRON, { b: 0 });
      for (let i = 0; i <= n; i++) { const z = -b.len / 2 + 1 + i * bay; k.box(.75, 1.35, .95, s * (hw - .28), b.h, z, GR[i % 3], { b: .04 }); k.box(.92, .16, 1.12, s * (hw - .28), b.h + 1.33, z, GR[0], { b: .03 }); }
    }
  },
  stone(k, b, S = ST, cap = CAP, walk = WALK) {
    const r = rnd(77), hw = b.w / 2 + 2, n = Math.max(1, Math.round(b.len / 12)), bay = b.len / n, R = (bay - 2.2) / 2, sp = Math.min(b.h - .9 - R, b.h * .30), ry = b.h - .85 - sp, inside = (z, y) => { const c = (Math.floor((z + b.len / 2) / bay) + .5) * bay - b.len / 2, a = (z - c) / R; return Math.abs(a) < 1 && y < sp + ry * Math.sqrt(1 - a * a) - .05; };
    for (const s of [-1, 1]) {
      k.box(.1, b.h + 4.6, b.len, s * (hw - .85), -5, 0, DARK, { b: 0 }); const top = b.h + .02;
      for (let j = 0, y = -2.4; y < top - .05; y += .52, j++) for (let z = -b.len / 2 - .4 * (j % 2); z < b.len / 2;) { const l = .8 + r() * .7, h = Math.min(.52, top - y); if (!inside(z + l / 2, y + h / 2)) k.box(.55 + r() * .06, h - .02, l - .025, s * (hw - .28), y, z + l / 2, S[r() * S.length | 0], { b: .02 }); z += l; }
      for (let i = 0; i < n; i++) { const c = (i + .5) * bay - b.len / 2, q = 15; for (let a = 0; a < q; a++) { const t = Math.PI * (a + .5) / q, z = Math.cos(t) * R, y = Math.sin(t) * ry, tn = Math.atan2(Math.sin(t) * ry, Math.cos(t) * R); k.at(s * (hw - .26), sp + y, c + z, 0, () => k.box(.72, .62, Math.PI * R / q * .96, 0, -.1, 0, S[(a + i) % 2 * 2], { b: .02 }), Math.PI / 2 - tn); } }
      for (let i = 1; i < n; i++) { const c = i * bay - b.len / 2; k.at(s * hw, -3, c, Math.PI / 4, () => k.box(1.5, b.h * .55 + 3, 1.5, 0, 0, 0, S[1], { b: .03 })); k.at(s * hw, -3 + b.h * .55 + 3, c, Math.PI / 4, () => k.box(1.5, .7, 1.5, 0, 0, 0, cap, { b: .03, t: [.2, .2] })); }
      k.box(2.7, .26, b.len + 1, s * (hw - 1.3), b.h - .10, 0, walk, { b: .03 }); for (let z = -b.len / 2; z < b.len / 2; z += 1.25) k.box(.42, .86, 1.23, s * (hw - .24), b.h + .1, z + .6, S[r() * S.length | 0], { b: .02 }); for (let z = -b.len / 2; z < b.len / 2; z += 1.9) k.box(.62, .16, 1.87, s * (hw - .24), b.h + .95, z + .93, cap, { b: .03 });
      for (const e of [-1, 1]) { k.box(.95, 1.5, .95, s * (hw - .24), b.h - .1, e * (b.len / 2 + .3), S[2], { b: .04 }); k.box(1.15, .22, 1.15, s * (hw - .24), b.h + 1.4, e * (b.len / 2 + .3), cap, { b: .04 }); }
    }
  },
};
