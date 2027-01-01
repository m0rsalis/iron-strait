import { north, third } from '../sim/data.js';
// Where soldiers sit on a vehicle, the way they take to get up there, and where the man at the gun on the roof stands. Everything in the frame of the hull, in the metres of the model. No three.js here.
// A seat: [x, y, z, facing, posture, 1 if it is on the turret]. Odd places are on the left (+x), even ones on the right: riding.js lets them jump off to that side. In the order in which they fill up,
// so that the first four already sit at the front, on the turret and at the back. y is the surface under him (test/seats.test.mjs compares it with the model).
const L = Math.PI / 2, R = -L, B = Math.PI;
export const SEATS = {
  tank: [
    [[1.5, 1.35, 2.7, L, 'sit'], [-1.12, 2.14, -1.5, R, 'sit', 1], [1.0, 1.59, -3.45, B, 'sit'], [-1.5, 1.35, 2.7, R, 'sit'], [1.12, 2.12, -1.3, L, 'sit', 1], [-1.0, 1.59, -3.45, B, 'sit'], [.75, 2.17, 1.15, .3, 'rest', 1], [-.1, 2.16, -1.75, 2.8, 'squat', 1]],
    [[1.25, 1.35, 2.35, L, 'sit'], [-.45, 2.25, -1.08, -2.5, 'sit', 1], [1.2, 1.46, -2.3, L, 'sit'], [-1.25, 1.35, 2.35, R, 'sit'], [.8, 2.02, .1, 1.3, 'sit', 1], [-1.2, 1.46, -2.3, R, 'sit'], [.5, 2.25, -1.08, 2.6, 'sit', 1], [-.1, 1.61, -2.4, B, 'squat']]],
  heavy: [
    [[1.4, 1.42, 2.6, L, 'sit'], [-1.08, 2.28, -1.4, R, 'sit', 1], [1.35, 1.67, -2.9, L, 'sit'], [-1.4, 1.42, 2.6, R, 'sit'], [1.12, 2.3, -1.5, L, 'sit', 1], [-1.35, 1.67, -2.9, R, 'sit'], [-.35, 2.28, 1.2, -.3, 'rest', 1], [.2, 2.33, -1.8, B, 'squat', 1]],
    [[1.25, 1.41, 2.2, L, 'sit'], [-1.24, 2.12, -1.0, R, 'sit', 1], [1.2, 1.48, -2.55, L, 'sit'], [-1.25, 1.41, 2.2, R, 'sit'], [1.2, 2.11, -.55, L, 'sit', 1], [-1.2, 1.48, -2.55, R, 'sit'], [.45, 2.25, -1.8, B, 'sit', 1], [-.4, 2.17, -1.85, B, 'sit', 1]]],
  ifv: [[[1.22, 1.87, .95, L, 'sit'], [-1.16, 1.93, -2.01, R, 'sit'], [1.16, 1.93, -2.01, L, 'sit'], [-1.22, 1.87, .95, R, 'sit']], [[1.17, 1.67, 1.45, L, 'sit'], [-1.12, 1.71, -2.24, R, 'sit'], [1.12, 1.71, -2.24, L, 'sit'], [-1.17, 1.67, 1.45, R, 'sit']]],
  apc: [[[1.12, 1.77, 1.35, L, 'sit'], [-1.12, 1.77, -1.4, R, 'sit'], [1.12, 1.77, -1.0, L, 'sit'], [-1.12, 1.77, 1.35, R, 'sit']], [[.95, 1.70, -.80, L, 'sit'], [-.95, 1.70, -2.05, R, 'sit'], [.95, 1.70, -2.05, L, 'sit'], [-.95, 1.70, -.50, R, 'sit']]],
  // on the collar of the open boat, faces to the inside and to the bow
  rhib: [0, 1].map(() => [[1.17, 1.09, .97, -.75, 'sit'], [-1.17, 1.09, .97, .75, 'sit'], [1.17, 1.09, -1.30, -1.2, 'sit'], [-1.17, 1.09, -1.30, 1.3, 'sit'], [1.17, 1.09, -.16, -1.1, 'sit'], [-1.17, 1.09, -.16, 1.0, 'sit'], [1.17, 1.09, -2.43, -1.35, 'sit'], [-1.17, 1.09, -2.43, 1.2, 'sit']]),
};
// the Nordic vehicles. The S-tank has no turret: everybody sits on the hull
const NSEATS = {
  tank: [[1.38, 1.52, 1.35, L, 'sit'], [-1.36, 1.82, -1.95, R, 'sit'], [1.36, 1.80, -2.55, L, 'sit'], [-1.38, 1.52, 1.35, R, 'sit'], [1.38, 1.70, .45, L, 'sit'], [-1.38, 1.70, .45, R, 'sit'], [.50, 1.86, -2.30, B, 'sit'], [-.40, 1.86, -2.55, B, 'squat']],
  heavy: [[1.42, 1.76, 1.40, L, 'sit'], [-1.20, 2.28, .40, R, 'sit', 1], [1.36, 1.56, -2.98, L, 'sit'], [-1.42, 1.76, 1.40, R, 'sit'], [1.22, 2.28, -.40, L, 'sit', 1], [-1.36, 1.56, -2.98, R, 'sit'], [.55, 1.66, -3.28, B, 'sit'], [-.40, 1.66, -3.28, B, 'squat']],
  ifv: [[1.0, 1.92, -1.2, L, 'sit'], [-1.0, 1.91, -1.2, R, 'sit'], [1.0, 1.92, -2.3, L, 'sit'], [-1.0, 1.91, .6, R, 'sit']],
  apc: [[.70, 2.16, -1.1, L, 'sit'], [-.70, 2.16, -2.0, R, 'sit'], [.70, 2.16, -2.1, L, 'sit'], [-.70, 2.16, -1.1, R, 'sit']],
  ikv: [[1.22, 1.43, -1.9, L, 'sit'], [-1.15, 1.46, -1.9, R, 'sit'], [1.22, 1.44, -2.75, L, 'sit'], [-1.15, 1.46, -2.75, R, 'sit']],
  nm116: [[.98, 1.47, -1.50, L, 'sit'], [-.98, 1.47, -1.50, R, 'sit'], [.94, 1.30, -2.12, L, 'sit'], [-.94, 1.30, -2.12, R, 'sit']],
  leo1: [[1.20, 1.66, -2.4, L, 'sit'], [-1.20, 1.66, -2.4, R, 'sit'], [1.08, 1.43, 1.90, L, 'sit'], [-1.08, 1.43, 1.90, R, 'sit'], [.55, 1.72, -2.95, B, 'sit'], [-.45, 1.72, -2.90, B, 'squat'], [.90, 1.25, 2.62, L, 'sit'], [-.90, 1.25, 2.62, R, 'sit']],
  rhib: [[1.0, 1.2, .97, -.75, 'sit'], [-1.0, 1.2, .97, .75, 'sit'], [1.0, 1.2, -1.30, -1.2, 'sit'], [-1.0, 1.2, -1.30, 1.3, 'sit'], [1.0, 1.2, -.16, -1.1, 'sit'], [-1.0, 1.2, -.16, 1.0, 'sit'], [1.0, 1.2, -2.35, -1.35, 'sit'], [-1.0, 1.2, -2.35, 1.2, 'sit']],
};
const NHULL = { ikv: [1.6, 3.5], nm116: [1.5, 2.65], leo1: [1.75, 3.35], tank: [1.8, 3.5], heavy: [1.75, 3.7], ifv: [1.45, 2.95], apc: [.95, 3.3], jeep: [1.05, 2.3], rhib: [1.5, 5] };
export const seatsOf = (type, f) => north(f) ? NSEATS[type] || NSEATS.tank : (SEATS[type] || SEATS.tank)[f & 1];
export const seatOf = (type, f, n) => { const l = seatsOf(type, f); return l[(n - 1) % l.length]; };
// half the width and half the length of a hull, for the way around it
const HULL = { tank: [[1.95, 3.8], [1.75, 3.5]], heavy: [[1.85, 3.6], [1.75, 3.5]], ifv: [[1.65, 3.45], [1.65, 3.45]], apc: [[1.4, 2.4], [1.45, 3.05]], jeep: [[1.15, 2.5], [1.4, 3.7]], rhib: [[1.57, 4.5], [1.57, 4.5]] };
export const hullOf = (type, f) => north(f) ? NHULL[type] || NHULL.jeep : (HULL[type] || HULL.jeep)[f & 1];
// The gunner: [x, y, z of the middle of his hatch, 1 if it turns with the turret, 1 if his gun turns by itself]. The guns of the others belong to the turret itself
export const HATCH = { tank: [[-.5, 2.38, -.32, 1, 1], [-.6, 2.2, -.05, 1, 1]], heavy: [[.55, 2.44, -.1, 1, 1], [-.45, 2.3, -.1, 1, 1]], jeep: [[0, 2.08, -.45, 1, 0], null], apc: [[0, 1.98, -.12, 1, 0], null], arv: [[1.05, 2.62, .1, 1, 0], null], rhib: [0, 1].map(() => [0, 2.21, 2.48, 1, 0, 1]) /* 1: with the gun of a tank's roof */ };
// who steers a boat: [x, y, z of his boots]
export const HELM = { rhib: [0, .54, -2.05] };
// the Nordic ones: the S-tank and the Centurion have their commander's lid on the right, the snow carrier its ring over the front cab
// where there is no turret the man turns on the spot, with a gun of the common kind
const spin = (x, y, z, own) => [x, y, z, 0, own, 1, 1], NORTH = { tank: spin(-.56, 2.38, -.95, 1), heavy: [-.50, 2.60, -.18, 1, 1], apc: spin(0, 2.46, 1.55, 0), jeep: spin(0, 2.50, -.10, 0), rhib: HATCH.rhib[0] };
export const hatchOf = (type, f) => north(f) ? NORTH[type] || null : HATCH[type]?.[f & 1] || null;
// ---------- the way up. Legs: where to (x, y, z), how long it takes, and what he does meanwhile
const RUN = 4.8, CROSS = 2.5, UP = .8;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), leg = (l, to, key, v, o) => { const a = l[l.length - 1].to; l.push({ to, key, T: Math.max(.05, typeof v === 'number' && key === 'climb' ? v : (flat(a, to) + Math.abs(to[1] - a[1])) / v), ...o }); };
const around = (l, side, z, [w, len]) => { const a = l[0].to; if (Math.abs(a[0]) < w && Math.abs(a[2]) > len - .3) leg(l, [side * (w + .5), 0, Math.sign(a[2]) * (len + .1)], 'run', RUN); leg(l, [side * (w + .45), 0, z], 'run', RUN); };
// from where he stands to his seat: beside the hull, up over the track, across the deck
export function wayUp(from, seat, n, hull) {
  const [w, len] = hull, side = Math.abs(from[0]) > w * .8 ? Math.sign(from[0]) : n & 1 ? 1 : -1, z = Math.max(-len + .8, Math.min(len - .9, seat[2])), deck = Math.min(seat[1], 1.6), l = [{ to: from, T: 0 }];
  around(l, side, z, hull); leg(l, [side * (w - .35), deck, z], 'climb', UP, { side, H: deck }); if (flat(l[l.length - 1].to, seat) > .1 || seat[1] - deck > .05) leg(l, [seat[0], seat[1], seat[2]], 'cross', CROSS); return l;
}
// into an open boat on the beach: through the shallows to the bow, over the side and aft to his place
export function wayOver(from, seat, n) {
  const side = Math.abs(from[0]) > .8 ? Math.sign(from[0]) : n & 1 ? 1 : -1, y = Math.min(from[1], .1), l = [{ to: from, T: 0 }]; leg(l, [side * 1.62, y, 2.7], 'run', 6); leg(l, [side * .72, .54, 1.75], 'climb', UP, { side, H: .54 - y }); leg(l, seat.slice(0, 3), 'cross', CROSS); return l;
}
// into a vehicle: up the ramp of a carrier, through the side door of the others
export function wayIn(from, ramp, hull) {
  const [w, len] = hull, l = [{ to: from, T: 0 }], side = Math.sign(from[0]) || 1; if (!ramp) { leg(l, [side * (w - .1), .3, .2], 'run', RUN); return l; }
  if (from[2] > -len) { if (Math.abs(from[0]) < w) leg(l, [side * (w + .5), 0, from[2] + .3], 'run', RUN); leg(l, [side * (w + .4), 0, -len - .4], 'run', 6); } leg(l, [.3 * side, .1, -len - 1.1], 'run', 6); leg(l, [.3 * side, .75, -len + .7], 'run', RUN); return l;
}
export const lasts = (l) => l.reduce((s, q) => s + q.T, 0);
// where he is t seconds after he set off: { x, y, z, a: heading, key, k: how far through this leg, H }, or null once he is there. to: the seat as it is now, for one on a turret
export function onWay(l, t, seat, to) {
  for (let i = 1; i < l.length; i++) {
    const q = l[i]; if (t >= q.T) { t -= q.T; continue; } const k = t / q.T, last = i === l.length - 1, A = l[i - 1].to, B = last && to ? to : q.to, e = k * k * (3 - 2 * k), up = q.key === 'climb'; let a = up ? -q.side * L : Math.atan2(B[0] - A[0], B[2] - A[2]);
    if (seat && last && k > .55) { let d = (seat[3] - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; a += d * (k - .55) / .45; }
    const out = up ? Math.max(0, (k - .45) / .55) : k; return { x: A[0] + (B[0] - A[0]) * out, y: A[1] + (B[1] - A[1]) * (up ? Math.max(0, Math.min(1, (e - .12) / .8)) : e), z: A[2] + (B[2] - A[2]) * k, a, key: q.key, k, H: q.H || 0 };
  } return null;
}
