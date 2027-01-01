// What soldiers do: every action is a posture, or a posture that changes with the way covered or with the time. body.js picks the action; this file knows only what it looks like. No three.js here, see man.js.
import { K, NK, pose } from './man.js';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
// ---- postures. Angles: p leans or points down, w turns to his left, r tilts
export const P = {
  stand: pose({}),
  ready: pose({ hy: .90, hp: .06, bp: .16, bw: -.25, hw: -.3, np: .05, frx: -.17, frz: -.16, frw: -.5, flx: .13, flz: .20, flw: .05, aim: .55, gp: .55, gw: .15, gx: -.12, gy: 1.22, gz: .3 }),
  aim: pose({ hy: .895, hp: .10, bp: .16, bw: -.32, hw: -.35, np: .10, nr: -.12, frx: -.19, frz: -.24, frw: -.7, flx: .12, flz: .24, flw: .05, aim: 1, gp: 0, gw: 0, er: .55, el: .1 }),
  kneel: pose({ hy: .52, hz: -.10, hp: .04, bp: .20, bw: -.22, hw: -.28, np: .10, nr: -.12, frx: -.17, fry: .13, frz: -.52, frp: 1.15, frw: -.25, flx: .14, flz: .30, flw: .08, kr: -.1, kl: .15, aim: 1, gp: 0, gw: 0, er: .5, el: .1 }),
  rest: pose({ hy: .52, hz: -.10, bp: .16, bw: .1, np: .06, frx: -.17, fry: .13, frz: -.52, frp: 1.15, frw: -.25, flx: .16, flz: .30, flw: .1, kl: .2, gx: -.08, gy: .72, gz: .28, gp: -.75, gw: .5, er: .2, el: .3 }), // on one knee, the weapon upright on the other
  crouch: pose({ hy: .66, hz: -.06, hp: .32, bp: .42, bw: -.1, np: -.05, frx: -.16, frz: -.18, flx: .16, flz: .22, kr: .25, kl: .25, gx: -.12, gy: .86, gz: .36, gp: .35, gw: .35, aim: .2 }),
  prone: pose({ hy: .17, hz: -.52, hp: 1.47, bp: -.20, np: .02, frx: -.30, fry: .07, frz: -1.28, frp: 1.5, frw: -.6, flx: .34, fly: .07, flz: -1.24, flp: 1.5, flw: .6, kr: .3, kl: .3, aim: 1, gp: 0, gw: 0, er: .9, el: .7 }),
  flat: pose({ hy: .13, hz: -.52, hp: 1.52, bp: .02, np: .55, nw: .5, frx: -.24, fry: .06, frz: -1.32, frp: 1.55, flx: .26, fly: .06, flz: -1.30, flp: 1.55, aim: 0, gx: -.36, gy: .06, gz: .20, gp: 0, gw: .05, gr: 1.4, off: 0, lx: .16, ly: .28, lz: .22, er: .9, el: 1.4 }), // head down, one arm over the helmet
  // behind something: the left shoulder against it, the weapon up; then out to the side for the shot
  lean: pose({ hx: .10, hy: .62, hz: -.05, hp: .06, bp: .12, br: -.16, bw: .35, np: .02, nw: -.25, frx: -.16, fry: .13, frz: -.42, frp: 1.0, flx: .20, flz: .24, kl: .1, gx: -.10, gy: .98, gz: .22, gp: -1.15, gw: .1, er: .1, el: .15 }),
  leanup: pose({ hx: .08, hy: .88, hz: -.06, bp: .10, br: -.14, bw: .3, np: .02, nw: -.3, frx: -.14, frz: -.18, flx: .16, flz: .14, gx: -.12, gy: 1.26, gz: .20, gp: -1.2, gw: .1, er: .1, el: .1 }),
  pop: pose({ hx: -.16, hy: .84, hp: .10, bp: .18, br: .20, bw: -.25, hw: -.2, np: .08, nr: .05, frx: -.38, frz: -.05, frw: -.4, flx: .10, flz: .12, aim: 1, er: .4, el: .1 }),
  cower: pose({ hy: .42, hz: -.06, hp: .20, bp: .42, np: .10, nw: .2, frx: -.17, fry: .13, frz: -.44, frp: 1.15, flx: .16, flz: .26, kl: .2, gx: -.10, gy: .66, gz: .22, gp: -1.0, gw: .25, er: .1, el: .1 }), // down behind it, the muzzle up
  // over the top of a wall or a bonnet
  over: pose({ hy: .72, hz: .02, hp: .14, bp: .24, bw: -.2, hw: -.2, np: .08, nr: -.1, frx: -.18, frz: -.30, frw: -.4, fry: .12, frp: .3, flx: .14, flz: .22, aim: 1, er: .5, el: .2 }),
  sit: pose({ hy: .10, hz: 0, hp: -.12, bp: .22, np: .05, frx: -.15, fry: -.36, frz: .42, frp: .1, flx: .15, fly: -.34, flz: .46, flp: .1, kr: .1, kl: .1, gx: -.12, gy: .34, gz: .26, gp: -.35, gw: .7, er: .3, el: .3 }), // on the edge of a deck, legs hanging. Its zero is the deck
  squat: pose({ hy: .40, hz: -.16, hp: .18, bp: .26, np: 0, frx: -.17, frz: .02, frw: -.3, flx: .17, flz: .12, flw: .3, kr: .35, kl: .35, gx: -.06, gy: .56, gz: .22, gp: -1.0, gw: .3 }),
  rope: pose({ hy: .90, bp: .05, np: .25, frx: -.09, fry: .32, frz: .16, frp: .5, flx: .08, fly: .24, flz: .22, flp: .5, on: 0, rx: -.03, ry: 1.72, rz: .20, off: 0, lx: .03, ly: 1.42, lz: .22, gx: -.12, gy: 1.05, gz: -.20, gp: 1.2, gw: .3, er: .8, el: .8 }),
  chute: pose({ hy: .95, bp: -.05, np: .3, frx: -.10, fry: .14, frz: .02, frp: .5, flx: .10, fly: .18, flz: .08, flp: .5, on: 0, rx: -.24, ry: 1.92, rz: .05, off: 0, lx: .24, ly: 1.92, lz: .05, gx: -.10, gy: 1.05, gz: .22, gp: 1.2, gw: .5, er: .9, el: .9 }),
  serve: pose({ hy: .88, hp: .08, bp: .22, np: .04, frx: -.18, frz: -.14, flx: .16, flz: .16, hid: 1, on: 0, rx: -.10, ry: 1.30, rz: .42, off: 0, lx: .12, ly: 1.30, lz: .46, er: .6, el: .6 }), // both hands on a gun that stands on its own
  hole: pose({ hy: .84, hp: .20, bp: .26, bw: -.15, np: .06, frx: -.17, frz: -.16, flx: .14, flz: .16, aim: 1, er: .8, el: .6 }), // standing in his hole with the elbows on the edge
};
const mix = (o, a, b, k) => { for (let i = 0; i < NK; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; }, add = (o, d, k = 1) => { for (const n in d) o[K[n]] += d[n] * k; };
export { mix };
const set = (o, a) => { o.set(a); return o; };
// ---- legs in motion. ph: one full turn is a step with each foot. While a foot is down it goes back exactly as fast as the man goes forward, so nobody slides. len: metres in a full turn
export const STRIDE = { walk: 1.50, run: 2.35, low: 1.70, crawl: .95 };
const feet = (o, ph, len, lift, w, down = .5, heel = .7) => { for (const s of [0, 1]) { const f = s ? K.flx : K.frx, t = ((ph / (2 * PI) + s * .5) % 1 + 1) % 1; let z, y = 0, p = 0; if (t < down) { const k = t / down; z = len * down * (.5 - k); p = k > .6 ? (k - .6) * heel * 1.6 : -(.25 - min(.25, k)) * 1.2 * heel; y = k > .6 ? (k - .6) * .16 * heel : 0; } else { const k = (t - down) / (1 - down), e = k * k * (3 - 2 * k); z = len * down * (e - .5); y = sin(k * PI) * lift + (1 - k) * .06 * heel; p = heel * (1 - k) * 1.0 - k * .25 * heel; } o[f] = (s ? 1 : -1) * w; o[f + 1] = .10 + y; o[f + 2] = z; o[f + 3] = p; o[f + 4] = (s ? 1 : -1) * .08; } };
export const ACTS = {
  walk(o, ph) { set(o, P.stand); feet(o, ph, STRIDE.walk, .13, .09, .56, .6); add(o, { hy: -.035 + .022 * cos(2 * ph), hw: .12 * cos(ph), hr: .035 * sin(ph), bp: .05, bw: -.24 * cos(ph), np: .02, gx: .03 * sin(ph), gy: .012 * cos(2 * ph) }); return o; },
  // on guard: bent a little, the muzzle where he looks
  stalk(o, ph) { set(o, P.ready); feet(o, ph, STRIDE.walk, .12, .11, .58, .5); add(o, { hy: -.03 + .016 * cos(2 * ph), hw: .22 + .08 * cos(ph), bw: .16 - .10 * cos(ph) }); return o; },
  run(o, ph, k = 0) { set(o, P.stand); feet(o, ph, STRIDE.run, .34, .08, .36, 1.0); add(o, { hy: -.05 - .16 * k + .055 * cos(2 * ph + .6), hz: -.02, hp: .16 + .20 * k, hw: .18 * cos(ph), hr: .05 * sin(ph), bp: .16 + .18 * k, bw: -.40 * cos(ph), np: -.02, gx: .02 + .06 * sin(ph), gy: -.02 - .22 * k + .03 * cos(2 * ph), gz: .05 + .04 * k, gp: -.20, gw: .25 + .15 * sin(ph), gr: .1, er: .25, el: .25 }); return o; },
  // a machine gun or a launcher is run with, not swung
  haul(o, ph, k = 0) { ACTS.run(o, ph, k); add(o, { gp: .55, gw: -.35, gy: -.10 }); return o; },
  // on knees and elbows, flat on the ground: opposite arm and leg go forward together
  crawl(o, ph) { set(o, P.prone); const a = sin(ph), b = -a, u = cos(ph); add(o, { hy: .01 + .015 * cos(2 * ph), hx: .03 * u, hw: .16 * u, br: .10 * u, bw: -.10 * u, np: -.10, aim: -1, gx: .02, gy: -.93, gz: .27 + .05 * cos(2 * ph), gw: .55, gp: -.12, er: .5, el: .4 }); for (const [s, q] of [[0, a], [1, b]]) { const f = s ? K.flx : K.frx, h = max(0, s ? -u : u); o[f] = (s ? 1 : -1) * (.24 + .16 * (q * .5 + .5)); o[f + 2] = -1.22 + .30 * (q * .5 + .5) ; o[f + 1] = .07 + .03 * h; o[s ? K.kl : K.kr] = .6 + 1.4 * (q * .5 + .5); }
    o[K.on] = .0; o[K.off] = 1; o[K.rx] = -.26; o[K.ry] = .07 + .05 * max(0, -u); o[K.rz] = .28 - .13 * a; o[K.gz] += .10 * a; return o; },
  // up the side of a vehicle: hands on the edge of the deck, one foot on the track, then the other knee over the edge. k: 0 to 1, H: how high the deck is, in his own metres
  climb(o, k, H) {
    set(o, P.stand); const y = max(0, min(1, (ease(k) - .12) / .8)) * H, a = sin(PI * clamp(k / .55)), b = sin(PI * clamp((k - .35) / .6)), u = 1 - ease((k - .75) / .25), hand = clamp(H + .06 - y, .42, 1.75);
    add(o, { hy: -.10 - .22 * b, hz: -.10 * u, hp: .22 + .30 * b, bp: .22 + .25 * b, np: -.25, fly: .52 * a, flz: .26 * a, frz: -.08 + .34 * b, fry: .46 * b, frp: .3 * b, kl: .25 * a, kr: .3 * b, gx: 0, gy: .10, gz: -.46, gp: .65, gw: -.4, er: .5, el: .5 });
    o[K.on] = o[K.off] = 1 - u; o[K.rx] = -.22; o[K.ry] = hand; o[K.rz] = .40; o[K.lx] = .22; o[K.ly] = hand + .05 * a; o[K.lz] = .42; return o;
  },
  // down from it: off with bent knees, legs out for the ground, and into the knees where he lands
  leap(o, k) { set(o, P.crouch); const air = sin(PI * clamp(k / .8)), land = ease((k - .72) / .14) * (1 - ease((k - .88) / .12)); add(o, { hy: .16 * air - .14 * land, hp: -.18 * air, bp: -.12 * air, fry: .20 * air, fly: .10 * air, frz: .06 * air, flz: .12 * air, gy: .16 * air, er: .3 * air, el: .3 * air }); return o; },
  // in the hatch, both hands on the grips of the gun on the roof. s: seconds since its last shot, busy: he has somebody in front of him
  gunner(o, t, s, busy) { set(o, P.serve); const r = max(0, 1 - s * 9) * (sin(t * 90) * .5 + .5); add(o, busy ? { bp: .10 + .05 * r, hp: .04, np: .06, hz: -.03 * r, rz: -.03 * r, lz: -.03 * r } : { bp: -.10, np: -.02, nw: .75 * sin(t * .43) * sin(t * .17 + 1), bw: .10 * sin(t * .43) }); return o; },
  dig(o, t) { set(o, P.stand); const k = (t * .42) % 1, d = k < .35 ? ease(k / .35) : k < .55 ? 1 : 1 - ease((k - .55) / .2), th = k > .5 && k < .85 ? sin((k - .5) / .35 * PI) : 0; add(o, { hy: -.14 - .10 * d, hp: .28 + .22 * d, bp: .30 + .22 * d - .25 * th, bw: -.1 - .55 * th, hw: -.1, np: .25, hid: 1, dig: 1, gx: .02 - .22 * th, gy: -.14 - .34 * d + .12 * th, gz: .10 + .10 * d - .06 * th, gp: .50 + .15 * d - .75 * th, gw: -.70 - .9 * th, frz: -.12, flz: .18, kr: .15, kl: .15 }); return o; },
  // on his knees beside an engine or a wounded man: both hands at work
  work(o, t) { set(o, P.rest); add(o, { bp: .34, hp: .10, np: .35, bw: -.05 + .1 * sin(t * .9), hid: 1, on: -1, off: -1 }); o[K.rx] = -.10 + .07 * sin(t * 5.1); o[K.ry] = .62 + .05 * sin(t * 3.7); o[K.rz] = .48 + .05 * cos(t * 5.1); o[K.lx] = .12 + .03 * sin(t * 2.3); o[K.ly] = .58; o[K.lz] = .50; return o; },
  // standing at an open bonnet
  mend(o, t) { set(o, P.stand); add(o, { hp: .22, bp: .34, np: .22, hy: -.05, hz: -.10, frz: -.1, flz: .1, hid: 1, on: -1, off: -1 }); o[K.rx] = -.14 + .09 * sin(t * 4.3); o[K.ry] = 1.06 + .05 * cos(t * 4.3); o[K.rz] = .50; o[K.lx] = .16; o[K.ly] = 1.10 + .03 * sin(t * 2.2); o[K.lz] = .48; return o; },
  // the man at the tube of a mortar drops a round into it and ducks away; s: seconds since it went off, long: until the next one
  load(o, t, s) { set(o, P.stand); const d = s < 1.1 ? 1 - ease((s - .5) / .6) : 0, r = s > 1.6 ? ease((s - 1.6) / .5) * (1 - ease((s - 3) / .3)) : 0; add(o, { hy: -.12 - .32 * d, hp: .10 + .25 * d, bp: .14 + .30 * d, np: .1 + .5 * d, hid: 1, on: -1, off: -1, frz: -.1, flz: .16, kr: .2, kl: .2 }); o[K.rx] = -.12; o[K.ry] = 1.12 + .28 * r - .15 * d; o[K.rz] = .30 + .16 * r; o[K.lx] = .10; o[K.ly] = 1.08 + .30 * r + .3 * d; o[K.lz] = .30 + .16 * r - .15 * d; if (d > 0) { o[K.rx] = -.12 - .04 * d; o[K.ry] = 1.12 + .02 * d; o[K.rz] = .3 - .15 * d; } return o; },
};
// ---- small things on top of whatever he does; each adds to the posture. k: 0 to 1 through the gesture
const up = (k, a = .2, b = .75) => ease(k / a) * (1 - ease((k - b) / (1 - b)));
export const SIGNS = {
  // arm up and forward twice: come on
  go(o, k) { const u = up(k), s = sin(k * PI * 4); free(o, u, .34, 1.98 - .22 * (s * .5 + .5), .02 + .50 * (s * .5 + .5)); add(o, { br: -.06, nw: .35 }, u); },
  // a fist beside the head: stop
  halt(o, k) { const u = up(k, .15, .8); free(o, u, .36, 1.98, .06); add(o, { nw: .5 }, u); },
  // the flat hand pushed down: get down
  down(o, k) { const u = up(k), s = sin(k * PI * 6); free(o, u, .48, 1.18 + .14 * s, .22); add(o, { nw: .5 }, u); },
  // an arm stretched out: there they are
  point(o, k) { const u = up(k, .18, .8); free(o, u, .20, 1.50, .62); add(o, { bw: .1 }, u); },
  glance(o, k) { add(o, { nw: .95 * sin(k * PI * 2) * up(k, .1, .9), bw: .15 * sin(k * PI * 2) }); },
  // weight from one leg to the other
  shift(o, k) { const u = sin(k * PI); add(o, { hx: .055 * u, hr: .05 * u, br: -.07 * u }); },
  helmet(o, k) { const u = up(k, .3, .7); free(o, u, .10, 1.80, .13); add(o, { np: .12 }, u); },
};
const free = (o, u, x, y, z) => { const h = o[K.hy] - .935; o[K.off] *= 1 - u; o[K.lx] = x + o[K.hx]; o[K.ly] = y + h; o[K.lz] = z + o[K.hz]; o[K.el] += .5 * u; };
// the shot goes through the shoulder. k: 1 at the moment it leaves, fades to 0
export const recoil = (o, k, big) => { const a = k * (big ? 1 : .8); o[K.gp] -= .13 * a; o[K.bp] -= .13 * a; o[K.hz] -= .05 * a; o[K.np] -= .05 * a; };
// a fresh magazine: the weapon tips over, the left hand goes to the belt and back
export const reload = (o, k) => { const u = up(k, .15, .85), a = sin(clamp((k - .15) / .7) * PI); const h = o[K.hy], low = o[K.hp] > .9; o[K.gp] += low ? -.08 * u : .35 * u; o[K.gr] += .5 * u; o[K.off] *= 1 - a; o[K.lx] = .12; o[K.ly] = low ? .14 : h + .10; o[K.lz] = o[K.hz] + (low ? .55 : .20); o[K.np] += .25 * u; };
// ---- the fallen. n picks one of the ways to go, t: seconds
const DEAD = [
    pose({ hy: .13, hz: -.30, hp: -1.50, bp: -.06, np: -1.35, nw: .5, frx: -.22, fry: .08, frz: .52, frp: -1.1, flx: .30, fly: .10, flz: .40, flp: -1.0, kr: .4, kl: 1.6, on: 0, rx: -.62, ry: .06, rz: -.72, off: 0, lx: .58, ly: .07, lz: -1.02, gx: -.85, gy: .05, gz: -.35, gw: .9, gr: 1.5, er: 1.2, el: 1.2 }), // on the back
    pose({ hy: .14, hz: .22, hp: 1.55, bp: .05, np: 1.45, nw: .7, frx: -.22, fry: .07, frz: -.60, frp: 1.5, flx: .34, fly: .08, flz: -.38, flp: 1.5, kr: .3, kl: 1.8, on: 0, rx: -.34, ry: .05, rz: 1.12, off: 0, lx: .50, ly: .05, lz: .56, gx: -.50, gy: .05, gz: 1.05, gw: .5, gr: 1.5, er: 1, el: 1 }), // on the face
    pose({ hx: .22, hy: .17, hz: -.10, hp: .3, hr: -1.45, bp: .30, br: -.10, np: .3, nr: -1.4, frx: .42, fry: .20, frz: -.10, flx: .52, fly: .08, flz: -.38, kr: .5, kl: .2, on: 0, rx: .40, ry: .12, rz: .52, off: 0, lx: .80, ly: .06, lz: .42, gx: .30, gy: .05, gz: .75, gw: 1.2, gr: 1.5, er: .5, el: .5 }), // curled up on his side
];
const KNEES = pose({ hy: .46, hz: -.02, hp: .15, bp: .40, np: .5, frx: -.14, fry: .10, frz: -.46, frp: 1.4, flx: .15, fly: .10, flz: -.42, flp: 1.4, on: 1, off: 0, lx: .1, ly: .72, lz: .2, gx: -.2, gy: .62, gz: .3, gp: .9 }), BACK = pose({ hy: .62, hz: -.16, hp: -.55, bp: -.30, np: -.3, frx: -.16, frz: .25, flx: .20, fly: .28, flz: .46, flp: -.4, on: 0, rx: -.62, ry: 1.30, rz: .1, off: 0, lx: .60, ly: 1.42, lz: .2, gx: -.55, gy: .9, gz: .3, gw: .6, gr: .8 });
// a runner over his own feet, arms out; and thrown by a shell, away from it with the chest or with the back first
const OVER = pose({ hy: .66, hz: .12, hp: .85, bp: .30, np: -.35, frx: -.14, fry: .34, frz: -.62, frp: 1.2, flx: .15, fly: .12, flz: -.30, flp: .9, on: 0, rx: -.34, ry: .62, rz: .72, off: 0, lx: .36, ly: .56, lz: .78, gx: -.42, gy: .46, gz: .74, gp: .5, gw: .6, gr: .7, er: .7, el: .7 });
const AWAY = pose({ hy: .70, hz: -.10, hp: -.95, bp: .42, np: .45, frx: -.24, fry: .66, frz: .66, frp: -.6, flx: .22, fly: .92, flz: .52, flp: -.4, kr: .4, kl: .3, on: 0, rx: -.64, ry: 1.12, rz: .46, off: 0, lx: .66, ly: 1.24, lz: .34, gx: -.66, gy: 1.05, gz: .55, gw: .9, gr: .9, er: .7, el: .7 });
const AHEAD = pose({ hy: .74, hz: .06, hp: 1.12, bp: -.32, np: -.30, frx: -.24, fry: .92, frz: -.56, frp: 1.5, flx: .22, fly: .62, flz: -.72, flp: 1.4, kr: .4, kl: .3, on: 0, rx: -.62, ry: .92, rz: .52, off: 0, lx: .58, ly: .72, lz: .70, gx: -.62, gy: .72, gz: .72, gw: .7, gr: .9, er: .8, el: .8 });
export const WAYS = { BACK: 0, FACE: 1, SIDE: 2, TRIP: 3, FLUNG: 4, HURLED: 5 }, DEATHS = 6;
const ENDS = [0, 1, 2, 1, 0, 1], VIA = [BACK, KNEES, KNEES, OVER, AWAY, AHEAD];
// how he comes to lie: 0 on the back, 1 on the face, 2 on his side. One who lay on his belly stays there
export const endOf = (from, n) => n < 4 && from[K.hy] < .3 && from[K.hp] > .9 ? 1 : ENDS[n];
// Not everybody is dead at once. end: how he lies, t: seconds since he came to lie there, left: seconds until he is still, ph: how far he has dragged himself (as in the crawl). o holds the dead man, and holds him again when left is 0
const W0 = new Float32Array(NK), HURT = [
    pose({ hy: .14, hz: -.30, hp: -1.42, bp: .10, np: -1.05, frx: -.18, fry: .10, frz: .34, frp: 0, flx: .20, fly: .10, flz: .46, flp: -.3, kr: .15, kl: .25, on: 0, rx: -.02, ry: .31, rz: -.52, off: 0, lx: .09, ly: .30, lz: -.60, gx: -.85, gy: .05, gz: -.35, gw: .9, gr: 1.5, er: .7, el: .7 }), // both hands on his belly, the heels digging in
  null, // the crawl
    pose({ hx: .22, hy: .18, hz: -.10, hp: .45, hr: -1.40, bp: .55, br: -.05, np: .5, nr: -1.2, frx: .46, fry: .26, frz: .26, flx: .56, fly: .09, flz: .06, kr: .4, kl: .2, on: 0, rx: .50, ry: .26, rz: .26, off: 0, lx: .58, ly: .12, lz: .22, gx: .30, gy: .05, gz: .95, gw: 1.2, gr: 1.5, er: .4, el: .4 }), // curled round the wound
];
export function agony(o, end, t, left, ph) {
  const k = ease(t / .8) * ease(left / 1.1); if (k <= 0) return o; const w = W0, m = .30 + .70 * clamp(left / 7); // he grows weaker
  if (end === 1) { ACTS.crawl(w, ph); w[K.flx] = .30; w[K.fly] = .07; w[K.flz] = -1.26; w[K.flp] = 1.5; w[K.np] -= .15 * m; for (const q of ['hz', 'frz', 'flz', 'rz', 'lz', 'gz']) w[K[q]] += .62; } // one leg only follows
  else { w.set(HURT[end]); const a = sin(t * 2.3), b = sin(t * 3.7 + 1), c = max(0, sin(t * 1.3)) ** 3; if (end === 0) add(w, { frz: .16 * a * m, fry: .05 * max(0, b) * m, flz: .22 * c * m, hr: .10 * b * m, br: .12 * a * m, bp: .16 * c * m, np: .25 * c * m, nw: .45 * sin(t * 1.9) * m, rx: .03 * b, lx: .03 * a, ry: .02 * a }); else add(w, { bp: .18 * a * m, hp: .08 * a * m, np: .14 * b * m, hr: .10 * c * m, frz: .20 * b * m, flz: .14 * a * m, rz: .05 * a * m, lz: .05 * a * m }); }
  for (let i = 0; i < NK; i++) o[i] += (w[i] - o[i]) * k; return o;
}
// air: how long he flies, for the last two
export function fall(o, from, n, t, air = 0) {
  const a = DEAD[endOf(from, n)], via = VIA[n];
  if (n > 3) { const T = .14, end = max(T + .06, air - .12); if (t < end) { mix(o, from, via, ease(t / T)); const q = sin(t * 13 + n) * .16; o[K.ry] += q; o[K.ly] -= q; o[K.fry] += q * .7; o[K.fly] -= q * .7; return o; } return mix(o, via, a, ease((t - end) / .26)); }
  if (from[K.hy] < .3) return mix(o, from, a, ease(t / .5)); const T = n === 0 ? .30 : n === 3 ? .22 : .38;
  if (t < T) return mix(o, from, via, 1 - (1 - t / T) * (1 - t / T)); const k = clamp((t - T) / (n === 3 ? .30 : .42)), e = k * k; mix(o, via, a, e); if (k > .85) o[K.bp] += .05 * sin((k - .85) / .15 * PI); return o;
}
