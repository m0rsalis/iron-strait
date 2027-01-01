// How a man goes down. The rules only say that he is dead; from where the shot came, and which shell burst beside him a moment ago, is known to the
// picture. So a runner pitches forward over his own feet, a man who is shot goes down the way the bullet was flying, and a shell throws men away from
// where it burst. Plain arithmetic without three.js; nothing here goes back into the rules.
import { WAYS } from './acts.js';
const TAU = Math.PI * 2, wrap = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; }, clamp = (v) => Math.max(0, Math.min(1, v)), PULL = 24; // metres of the map are larger than a man's, so he also falls faster in them
export const { BACK, FACE, SIDE, TRIP, FLUNG, HURLED } = WAYS;

// What killed him: { dx, dz: which way it pushes, k: how hard (0 to 1), boom: its radius, or 0 for a shot }. booms: the bursts of the last moments
export function cause(e, w, booms) {
  let best = null; for (const b of booms) { if (w.time - b.t > .06) continue; const dx = e.x - b.x, dz = e.z - b.z, d = Math.hypot(dx, dz), k = 1 - d / (b.r + 1); if (k > 0 && (!best || k > best.k)) best = d > .2 ? { dx: dx / d, dz: dz / d, k, boom: b.r } : { dx: Math.sin(e.id * 2.4), dz: Math.cos(e.id * 2.4), k, boom: b.r }; }
  if (best) return best; const s = w.time - (e.lastHit ?? -9) < .06 && w.ents.get(e.lastBy); if (!s) return null; const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz); return d > .2 ? { dx: dx / d, dz: dz / d, k: .3, boom: 0 } : null;
}
// The way down: n one of WAYS, turn: how far he twists, far and (dx, dz): how far and where to, high and air: his flight. held: he lies, sits in a hole or rides, and slumps where he is
export function goes(hd, vx, vz, c, held, rnd = Math.random) {
  const v = Math.hypot(vx, vz), r = { n: Math.floor(rnd() * 3), turn: 0, far: 0, dx: 0, dz: 0, high: 0, air: 0 }; if (held) return r;
  if (c?.boom) { const a = Math.atan2(c.dx, c.dz), front = Math.cos(a - hd) > 0, big = Math.min(1.25, .45 + c.boom / 7); r.n = front ? HURLED : FLUNG; r.turn = wrap(a - hd - (front ? 0 : Math.PI)) + (rnd() - .5) * .9; r.dx = c.dx; r.dz = c.dz; r.high = (.35 + 1.5 * c.k) * big * (.75 + rnd() * .5); r.far = (1.1 + 3.4 * c.k) * big * (.75 + rnd() * .5); r.air = 2 * Math.sqrt(2 * r.high / PULL); return r; }
  if (v > 1.5) { r.n = TRIP; r.dx = vx / v; r.dz = vz / v; r.far = Math.min(2.4, v * .3); r.turn = wrap(Math.atan2(vx, vz) - hd) + (rnd() - .5) * .9; return r; }
  if (!c) return r; const a = Math.atan2(c.dx, c.dz), q = wrap(a - hd); r.dx = c.dx; r.dz = c.dz; r.far = .3 + rnd() * .3;
  if (Math.abs(q) < 1.1) { r.n = FACE; r.turn = q * .7; } else if (Math.abs(q) > 2) { r.n = rnd() < .7 ? BACK : FACE; r.turn = r.n === BACK ? wrap(q - Math.PI) * .7 : 0; r.far *= r.n === BACK ? 1 : .3; } else if (q > 0) r.n = SIDE; else { r.n = rnd() < .5 ? BACK : FACE; r.turn = r.n === BACK ? .9 : -.9; }
  return r;
}
// where he is after t seconds: [share of the way, height above the ground, share of the turn, share of the ground's slope he has taken on]
const at = [0, 0, 0, 0];
export function path(r, t) {
  if (r.air) { const p = clamp(t / r.air), s = 1 - clamp((t - r.air) / .4); at[0] = p * .78 + .22 * (1 - s * s); at[1] = 4 * r.high * p * (1 - p); at[2] = 1 - (1 - p) * (1 - p); at[3] = clamp((t - r.air * .7) / .3); } else { const p = clamp(t / .75); at[0] = at[2] = 1 - (1 - p) * (1 - p); at[1] = 0; at[3] = clamp((t - .35) / .4); }
  return at;
}
export const lands = (r) => r.air || (r.n === TRIP ? .5 : .72); // when he hits the ground
export const rests = (r) => Math.max(1.3, r.air + .8); // the fall is over
export const lies = (r) => rests(r) + (r.hurt || 0); // from here on nothing moves any more
// How long he still lives, in seconds, and how far he drags himself: about every second man who is shot, and those a shell caught from some way off. Whoever it burst beside is dead at once
export function lingers(c, end, rnd = Math.random) {
  const p = c?.boom ? c.k > .55 ? 0 : .45 : .5; if (rnd() >= p) return { hurt: 0, drag: 0 }; const hurt = 6 + rnd() * rnd() * 14; return { hurt, drag: end === 1 ? Math.min(3.2, hurt * .26) : 0 };
}
// how much of his way the crawling man has behind him, t seconds after he came to lie: in pulls, slower and slower
export const dragged = (r, t) => { if (!r.drag) return 0; const k = clamp((t - .6) / Math.max(1, r.hurt - 1.4)), s = 1 - (1 - k) * (1 - k), n = r.drag / .75; return clamp(s + .55 * Math.sin(s * n * TAU) / (n * TAU) * (k < 1 ? 1 : 0)); };
