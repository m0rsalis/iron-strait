// How the rotors of helicopters turn. Every machine has its own speed and angle: full in the air, slower on the ground, still after a while.
// At speed no single blade is drawn any more but what a camera would see of it: the whole way it has come since the last picture. Solid blades
// that jump from picture to picture seem to stand still or to run backwards, sooner or later at every frame rate.
export const FULL = 24, TAIL = 2.2, SOLID = [3, 6]; // radians a second; the tail turns faster; between these two speeds the blades give way to their trace
const STAY = 4; // seconds on the ground before it is switched off
// s: { rv: share of the full speed, ra: angle, low: seconds on the ground }
export function turn(s, landed, dt) {
  if (s.rv === undefined) { s.rv = landed ? 0 : 1; s.ra = s.rt = 0; s.low = landed ? STAY : 0; } s.low = landed ? s.low + dt : 0; const to = !landed ? 1 : s.low > STAY ? 0 : .5;
  s.rv += (to - s.rv) * (1 - Math.exp(-dt / (to > s.rv ? .35 : 1.6))); if (s.rv < .004) s.rv = 0; const w = s.rv * FULL * dt; s.ra = (s.ra + w) % (Math.PI * 2); s.rt = (s.rt + w * TAIL) % (Math.PI * 2); return s;
}
// how far a blade has come in one picture, in radians. As soon as that is half the way to the next blade nobody can tell which way they turn: then the trace is an even disc
export function trace(speed, n, dt) { const gap = Math.PI * 2 / n, w = speed * Math.min(1 / 15, Math.max(1 / 60, dt)), k = Math.min(1, Math.max(0, (w / gap - .3) / .2)), e = k * k * (3 - 2 * k); return Math.max(.02, w + (gap - w) * e); }
// how much of the trace is to be seen, the rest are the blades themselves
export const smear = (speed) => Math.min(1, Math.max(0, (speed - SOLID[0]) / (SOLID[1] - SOLID[0])));
