// Suspension. The hull of a vehicle hangs on a damped spring above its running gear: it squats when pulling away, dives
// when braking, leans out of turns, keeps its attitude for a moment when the ground tilts under it, and rocks when the
// gun fires. Purely visual: the simulation never reads any of this.
// w: natural frequency (rad/s), z: damping, p / r: how strongly pitch and roll answer to acceleration, b: how much rough ground gets through
export const SPRING = {
  tank: { w: 7.6, z: .24, p: .0046, r: .0030, b: .8 }, ifv: { w: 8.4, z: .24, p: .0050, r: .0036, b: 1 }, spaa: { w: 8.4, z: .24, p: .0046, r: .0034, b: 1 }, arty: { w: 6.8, z: .22, p: .0062, r: .0040, b: .8 }, mlrs: { w: 6.6, z: .22, p: .0056, r: .0046, b: .9 },
  ikv: { w: 8.8, z: .23, p: .0052, r: .0038, b: 1.05 }, sav57: { w: 7.8, z: .23, p: .0050, r: .0034, b: .9 }, nm116: { w: 8.4, z: .23, p: .0052, r: .0036, b: 1 }, leo1: { w: 7.6, z: .24, p: .0048, r: .0030, b: .8 },
  heavy: { w: 7.2, z: .25, p: .0044, r: .0028, b: .7 }, apc: { w: 9, z: .24, p: .0048, r: .0040, b: 1.1 }, td: { w: 8.6, z: .24, p: .0050, r: .0042, b: 1.1 },
  arv: { w: 6.8, z: .24, p: .0044, r: .0028, b: .7 }, tos: { w: 6.8, z: .22, p: .0056, r: .0044, b: .8 }, dana: { w: 6.4, z: .20, p: .0066, r: .0050, b: 1.1 }, fixer: { w: 6.0, z: .20, p: .0070, r: .0060, b: 1.0 }, ambu: { w: 7.6, z: .19, p: .0080, r: .0070, b: 1.1 }, mlay: { w: 7.4, z: .24, p: .0050, r: .0034, b: .8 }, scud: { w: 5.6, z: .22, p: .0056, r: .0052, b: .9 },
  jeep: { w: 11, z: .26, p: .0040, r: .0040, b: 1.5 }, truck: { w: 6.6, z: .20, p: .0054, r: .0058, b: 1.3 }, mcv: { w: 5.4, z: .22, p: .0066, r: .0070, b: 1 },
};
export const PIVOT = .7; // height the hull turns about, metres
const HEAVE = 2.3, // vehicles pull away slowly, the hull still shows how much they weigh
  LIM = .13, clamp = (v, m) => Math.max(-m, Math.min(m, v));
export const newSway = () => ({ p: 0, vp: 0, r: 0, vr: 0, h: 0, vh: 0, us: null, a: 0, yw: 0, gp: null, gr: 0, rec: 0 });
// i: { spd, yaw (rad/s), gp, gr (slope of the ground ahead and to the side), x, z }
export function sway(s, k, i, dt) {
  if (!(dt > 0)) return s; dt = Math.min(dt, .1); if (s.us == null) { s.us = i.spd; s.gp = i.gp; s.gr = i.gr; }
  // speed changes arrive in steps from the simulation, a short lag turns them into a smooth push
  s.a = clamp((i.spd - s.us) * 5.5, 22); s.us += (i.spd - s.us) * (1 - Math.exp(-dt * 5.5)); s.yw += (i.yaw - s.yw) * (1 - Math.exp(-dt * 7));
  // the hull is heavy: when the ground tilts, it stays behind and then follows
  s.p = clamp(s.p - (i.gp - s.gp) * .55, LIM); s.r = clamp(s.r - (i.gr - s.gr) * .55, LIM); s.gp = i.gp; s.gr = i.gr;
  const v = Math.min(1, i.spd / 7) * k.b, x = i.x, z = i.z, b1 = Math.sin(x * 1.37 + z * .61) + Math.sin(z * 1.83 - x * .74), b2 = Math.sin(x * 2.11 - z * 1.27) + Math.sin(z * .93 + x * 1.71);
  const tp = -s.a * k.p * HEAVE + b1 * .0072 * v, tr = clamp(i.spd * s.yw, 16) * k.r + b2 * .0066 * v, th = (b1 + b2) * .010 * v - Math.abs(s.a) * .0016;
  const n = Math.ceil(dt * 120), h = dt / n, W = k.w * k.w, D = 2 * k.z * k.w;
  for (let q = 0; q < n; q++) { s.vp += (W * (tp - s.p) - D * s.vp) * h; s.p += s.vp * h; s.vr += (W * (tr - s.r) - D * s.vr) * h; s.r += s.vr * h; s.vh += (W * 1.6 * (th - s.h) - D * 1.5 * s.vh) * h; s.h += s.vh * h; }
  s.p = clamp(s.p, LIM); s.r = clamp(s.r, LIM); s.h = clamp(s.h, .12); s.rec *= Math.exp(-dt * (s.rec > .3 ? 5 : 3.2)); if (s.rec < .004) s.rec = 0; return s;
}
// a shot: a = direction of the gun relative to the hull, j = strength. The nose lifts away from the shot.
export function shove(s, a, j) { s.vp -= Math.cos(a) * j; s.vr += Math.sin(a) * j * .8; s.vh -= j * .12; s.rec = Math.min(.62, s.rec + j * .6); return s; }
