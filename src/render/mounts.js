// The small guns of the big ships. Each mount is laid by its own crew: it looks for a target inside the arc the superstructure leaves free,
// swings out over the side of the ship, fires, and goes back to rest when nothing is left. Nothing here decides a battle: what these guns do
// to the enemy is part of the ship's armament in src/sim, so every player's machine may draw them in its own way.
const TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
// seat: [x, y, z, rest, middle of the arc, half the arc], in degrees from the bow. The five inch guns of a battleship lie fore and aft at rest
export const KINDS = {
  five: { turn: 1.1, lift: .8, range: 66, air: 40, top: .9, low: -.06, len: 1.95, y: .24, fires: 'shell', every: [2.4, 4.2] },
  // the twin gun on the stern of the Soviet cruiser. bar: metres from its middle to each barrel
  ak130: { turn: .9, lift: .8, range: 76, air: 50, top: .9, low: -.06, len: 5.1, y: .76, bar: .6, big: 1.7, fires: 'shell', every: [1.5, 2.8] },
  phal: { turn: 3.4, lift: 3, range: 40, air: 46, top: 1.25, low: -.35, len: 1.02, y: 0, fires: 'burst', every: [1.1, 2.6], rate: .045, rounds: [14, 26] },
  gatl: { turn: 3.0, lift: 2.6, range: 40, air: 46, top: 1.2, low: -.28, len: 1.05, y: .10, fires: 'burst', every: [1.0, 2.4], rate: .05, rounds: [14, 24] },
};
export const arc = (s) => ({ rest: s[3] * RAD, mid: s[4] * RAD, half: s[5] * RAD });
export const mount = (s) => ({ a: s[3] * RAD, el: 0, id: 0, look: Math.random() * .4, cd: .4 + Math.random() * 1.6, left: 0, kick: 0 });
// Can this mount bear on something in that direction (seen from the bow)?
export const bears = (s, rel) => { const { mid, half } = arc(s); return Math.abs(wrap(rel - mid)) <= half; };
// Turn from a towards b by at most v, by way of the middle of the arc: never through the bridge
export const lay = (s, a, b, v) => { const { mid } = arc(s), p = wrap(a - mid), q = wrap(b - mid); return mid + p + clamp(q - p, -v, v); };
// The target for one mount: near ones first, aircraft before ships for the fast guns. The noise spreads the mounts of a side over several
export function choose(k, s, at, hd, l, noise) {
  let b = null, bs = 1e9; for (const t of l) { const dx = t.x - at[0], dz = t.z - at[2], d = Math.hypot(dx, dz), air = t.alt > 1.5; if (d > (air ? k.air : k.range) || d < 3 || !bears(s, Math.atan2(dx, dz) - hd)) continue; const q = d + noise() * 14 - (air && k.fires === 'burst' ? 30 : 0) + (k.fires === 'shell' && t.r < 2.5 ? 24 : 0); /* the heavy mounts leave small boats to the fast ones */ if (q < bs) { bs = q; b = t; } }
  return b;
}
/* One mount for dt seconds. at: where it stands in the world, hd: the ship's heading, find(id): the target if it is still there and seen, l(): what may be shot at.
   Returns what leaves the barrel in this step: 0 or 1 rounds */
export function serve(q, k, s, at, hd, find, l, dt, noise = Math.random) {
  q.kick = Math.max(0, q.kick - dt * 5); q.cd -= dt; q.look -= dt; let t = q.id && find(q.id); if (t) { const air = t.alt > 1.5, d = Math.hypot(t.x - at[0], t.z - at[2]); if (d > (air ? k.air : k.range) * 1.08 || !bears(s, Math.atan2(t.x - at[0], t.z - at[2]) - hd)) t = null; }
  if (!t) { q.id = 0; q.left = 0; if (q.look <= 0) { q.look = .35 + noise() * .5; t = choose(k, s, at, hd, l(), noise); q.id = t ? t.id : 0; } }
  if (t) q.idle = 0; else q.idle = (q.idle || 0) + dt; const rest = !t && q.idle > 2.5, d = t ? Math.hypot(t.x - at[0], t.z - at[2]) : 0; const want = t ? Math.atan2(t.x - at[0], t.z - at[2]) - hd : rest ? arc(s).rest : q.a, up = t ? clamp(Math.atan2((t.y ?? 0) + (t.alt > 1.5 ? 0 : 1) - at[1], d) + (k.fires === 'shell' ? d * .0016 : 0), k.low, k.top) : rest ? 0 : q.el;
  q.a = lay(s, q.a, want, k.turn * (rest ? .5 : 1) * dt); q.el += clamp(up - q.el, -k.lift * dt, k.lift * dt); if (!t) return 0; const on = Math.abs(wrap(q.a - want)) < .07 && Math.abs(up - q.el) < .12, [a, b] = k.every;
  if (q.left > 0) { if (!on) { q.left = 0; q.cd = a * .5; return 0; } if (q.cd > 0) return 0; q.cd = k.rate; q.kick = 1; if (--q.left <= 0) q.cd = a + noise() * (b - a); return 1; }
  if (q.cd > 0 || !on) return 0; if (k.fires === 'burst') { q.left = Math.round(k.rounds[0] + noise() * (k.rounds[1] - k.rounds[0])); q.cd = 0; return 0; } q.cd = a + noise() * (b - a); q.kick = 1; return 1;
}
