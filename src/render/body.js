// Who does what at this moment, and the bones of everybody on the screen in one texture: a row per man, twelve numbers per bone (man.js), read by the shader (INF_VERT in kit.js).
import * as THREE from 'three';
import { G } from './globals.js';
import { BONES, HOLD, K, NB, NK, solve } from './man.js';
import { ACTS, DEATHS, P, SIGNS, STRIDE, agony, endOf, fall, mix, recoil, reload } from './acts.js';
const WIDE = NB * 3, F = NB * 12, SCALE = 1.6, TURN = Math.PI * 2, HOLDS = Object.keys(HOLD);
const o = new Float32Array(NK), prop = new Float32Array(NK), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export { endOf };
export const PORTRAIT = (hold) => 1 + Math.max(0, HOLDS.indexOf(hold)); // rows that never change: 0 is the rest shape, then one posture for each kind of weapon, for the pictures in the menus
export class Cast {
  constructor() { this.cap = 0; this.n = 0; this.grow(256); }
  grow(n) { const old = this.a; this.cap = n; this.a = new Float32Array(n * F); if (old) this.a.set(old); this.tex?.dispose(); const t = this.tex = new THREE.DataTexture(this.a, WIDE, n, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; G.tMen.value = t;
    if (!old) { for (let b = 0; b < NB; b++) for (let i = 0; i < 3; i++) this.a[b * 12 + i * 5] = 1; HOLDS.forEach((h, i) => solve(h === 'none' ? P.stand : P.ready, HOLD[h], this.a, (i + 1) * F)); } }
  begin() { this.n = 1 + HOLDS.length; }
  // the posture p becomes a row; the answer is what the drawing batch needs to find it again. dead: 1 for a fallen man, who is not shown through walls
  row(p, hold, dead = 0) { if (this.n >= this.cap) this.grow(this.cap * 2); const i = this.n++; solve(p, HOLD[hold] || HOLD.rifle, this.a, i * F); return [i, 0, 0, dead]; }
  copy(bones) { if (this.n >= this.cap) this.grow(this.cap * 2); const i = this.n++; this.a.set(bones, i * F); return [i, 0, 0, 1]; }
  of(an, b) { return this.a.subarray(an[0] * F + b * 12, an[0] * F + b * 12 + 12); }
  end() { this.tex.needsUpdate = true; }
  dispose() { this.tex.dispose(); }
}
// A change of action must not jump: what is left of the old posture fades while the new one already runs. It lives in s.rest, for s.fade seconds (not in s.off: entities.js marks with that who is outside the picture, and sets it back to 0 for everybody else in every frame)
function settle(s, key, dt, T) {
  if (s.act !== key) { if (s.last) { s.rest ||= new Float32Array(NK); for (let i = 0; i < NK; i++) s.rest[i] = s.last[i] - o[i]; s.ft = s.fade = T; } s.act = key; } s.last ||= new Float32Array(NK);
  if (s.ft > 0) { s.ft -= dt; const k = Math.max(0, s.ft / s.fade), e = k * k * (3 - 2 * k); for (let i = 0; i < NK; i++) o[i] += s.rest[i] * e; } s.last.set(o); return o;
}
const TIME = { climb: .22, leap: .14, cross: .22, sit: .4, squat: .4, prone: .62, flat: .5, crawl: .55, kneel: .42, rest: .6, stand: .5, aim: .26, pop: .30, lean: .38, cower: .34, over: .28, leanup: .38, run: .28, walk: .35, dig: .4 }, SIGNT = { go: 1.9, halt: 1.5, down: 1.4, point: 1.6, glance: 2.6, shift: 2.4, helmet: 1.5 };
export const sign = (s, name) => { if (!s.sign) { s.sign = name; s.sk = 0; } };
const TAU = (v) => v - Math.floor(v);
// What a soldier does. w: the world, lead: he gives the signals of his squad, mvd: metres covered since the last picture, slope: how much the ground rises ahead of him. Everything here is only the picture, the rules know nothing of it
export function act(e, s, w, dt, mvd, hold, lead) {
  const v = dt > 0 ? mvd / dt / SCALE : 0, T = w.time, tube = hold === 'tube', lmg = hold === 'lmg', h = TAU(e.id * .61803), t = e.tgt ? w.ents.get(e.tgt) : null, pin = e.sup > T, mv = e.moving && !e.drop && (v > .15 || (s.mvt = (s.mvt || 0) + dt) < .3); if (v > .15) s.mvt = 0;
  if (pin) s.hot = T; const hot = T - (s.hot ?? -99) < 5; s.still = mv ? 0 : (s.still || 0) + dt; s.ts = t ? (s.ts || 0) + dt : 0; s.shot = (s.shot ?? 99) + dt; let key, step = 0; const go = (name, f, len) => { key = name; if (len) { s.ph += mvd / SCALE / len * TURN; step = 1; } f(); };
  if (e.roped) go('rope', () => o.set(P.rope)); else if (e.drop > 0) go('chute', () => { o.set(P.chute); const q = Math.sin(T * 1.7 + h * 6); o[K.hp] += .10 * q; o[K.frz] += .10 * q; o[K.flz] += .12 * q; });
  else if (s.way) { const q = s.way; if (q.key === 'climb') go('climb', () => ACTS.climb(o, q.k, q.H)); else if (q.key === 'leap') go('leap', () => ACTS.leap(o, q.k)); else if (q.key === 'cross') go('cross', () => { ACTS.stalk(o, s.ph); o[K.hy] -= .12; o[K.bp] += .22; }, STRIDE.walk); else go('run', () => (tube || lmg ? ACTS.haul : ACTS.run)(o, s.ph, .4), STRIDE.run); } // onto a vehicle, into it or down from it (seats.js)
  else if (e.ride) go(s.pose || 'sit', () => { o.set(P[s.pose || 'sit']); o[K.nw] = .8 * Math.sin(T * .37 + h * 9) * Math.sin(T * .11 + h * 5); });
  else if (mv) {
    const low = e.pst === 2 || e.pst === undefined && pin && v < 1.9, fast = v > 1.9;
    if (low) go('crawl', () => ACTS.crawl(o, s.ph), STRIDE.crawl); else if (fast) { s.bend = (s.bend || 0) + ((hot || pin ? 1 : t ? .5 : 0) - (s.bend || 0)) * Math.min(1, dt * 4); go('run', () => (tube || lmg ? ACTS.haul : ACTS.run)(o, s.ph, s.bend), STRIDE.run); if (hold === 'none') o[K.off] = o[K.on] = 1; }
    else if (t || hot) go('stalk', () => ACTS.stalk(o, s.ph), STRIDE.walk); else go('walk', () => ACTS.walk(o, s.ph), STRIDE.walk);
  }
  else if (e.order?.t === 'dig') go('dig', () => ACTS.dig(o, T + h * 7));
  else if (s.dug) go(t || h < .6 ? 'hole' : 'holelow', () => { o.set(P.hole); if (key === 'holelow') { o[K.hy] -= .22; o[K.np] += .2; } });
  else {
    const c = e.cv, pst = e.pst ?? (pin ? 2 : t && s.still > .35 && (lmg || e.type === 'spec' || e.type === 'rifle' && h < .2) ? 2 : t && s.still > .25 && h < .7 ? 1 : 0);
    if (c) { const out = t && (s.shot < .8 || e.cd?.[0] < .4 && !pin); if (out) go(c > 1 ? 'over' : 'pop', () => o.set(c > 1 ? P.over : P.pop)); else if (c > 1) go('cower', () => o.set(P.cower)); else go(h < .6 || pin ? 'lean' : 'leanup', () => o.set(h < .6 || pin ? P.lean : P.leanup)); }
    else if (pst === 2) { const duck = pin && !lmg && s.shot > .8 && TAU(T * .21 + h) < .35; go(duck ? 'flat' : 'prone', () => o.set(duck ? P.flat : P.prone)); }
    else if (pst === 1) go('kneel', () => o.set(P.kneel)); else if (t) go('aim', () => o.set(P.aim));
    else if (s.still > 3 && h < .45) go('rest', () => o.set(P.rest)); else if (hot) go('crouch', () => o.set(P.crouch)); else go(h > .8 ? 'ready' : 'stand', () => o.set(h > .8 ? P.ready : P.stand));
  }
  const low = key === 'prone' || key === 'flat' || key === 'crawl', idle = !t && !step && !hot && !e.order?.id;
  if (!step && !low) { const b = Math.sin(T * 1.5 + h * 9); o[K.hy] += .006 * b; o[K.bp] += .012 * b; } // breathing
  // the weapon follows whoever it is pointed at, up to an aeroplane
  if (t && o[K.aim] > .9) { const dx = t.x - e.x, dz = t.z - e.z, d = Math.sqrt(dx * dx + dz * dz) || 1, up = clamp(Math.atan2((t.y || 0) - e.y + (t.d?.cls === 'inf' ? 0 : .6), d), low ? -.2 : -.4, low ? .35 : 1.15); s.pit = (s.pit || 0) + (up - (s.pit || 0)) * Math.min(1, dt * 7); o[K.gp] -= s.pit; o[K.np] -= s.pit * .8; o[K.bp] -= s.pit * .25; } else s.pit = 0;
  if (hold === 'none') { o[K.aim] = 0; }
  // A man in a firefight never holds still: after his burst he comes down behind the weapon and looks for the next target, he rises again just before he fires, shifts his weight, and winces when it comes in close
  const up = key === 'kneel' || key === 'aim', down = up && t && hold !== 'none' && s.shot > .32 && (e.cd?.[0] ?? 0) > .38; s.dk = (s.dk || 0) + ((down ? pin ? 1 : .72 : 0) - (s.dk || 0)) * Math.min(1, dt * (down ? 6 : 10));
  if (up && t) { const g = Math.sin(T * .9 + h * 11) * .6 + Math.sin(T * 1.7 + h * 23) * .4; o[K.hx] += .08 * g; o[K.br] += .14 * g; o[K.bw] += .06 * Math.sin(T * .6 + h * 17); }
  if (s.dk > .01) { const q = s.dk, k = key === 'kneel'; o[K.hy] -= (k ? .17 : .29) * q; o[K.hz] -= .09 * q; o[K.bp] += (k ? .40 : .44) * q; o[K.np] -= .16 * q; o[K.nw] += .55 * q * Math.sin(T * 1.3 + h * 19); o[K.gp] += .30 * q; }
  if (key === 'prone' && t) { const g = Math.sin(T * .8 + h * 13); o[K.hw] += .05 * g; o[K.br] += .07 * g; if (s.shot > .5 && (e.cd?.[0] ?? 0) > .4) o[K.nw] += .35 * Math.sin(T * 1.1 + h * 19); }
  if (pin && !low && !step) { const f = TAU(T * .83 + h * 5), k = f < .22 ? Math.sin(f / .22 * Math.PI) : 0; o[K.hy] -= .07 * k; o[K.np] += .30 * k; o[K.bp] += .12 * k; }
  // hit and still standing: it jerks him round and he catches himself. Not with every shot of a burst, or he would shiver
  if (T - (e.lastHit ?? -9) < .12 && !((s.jolt || 0) > -.5)) { s.jolt = 1; s.jside = Math.random() < .5 ? -1 : 1; } else if (s.jolt !== undefined) s.jolt = Math.max(-1, s.jolt - dt * (s.jolt > 0 ? 2.6 : 1));
  settle(s, key, dt, TIME[key] || .35);
  // signals: the one who leads waves them on, points at what he sees, gets them down; everybody has his small habits while he waits
  if (lead) { const oid = e.order?.t + (e.order?.x | 0) + ',' + (e.order?.z | 0); if (s.oid !== undefined && s.oid !== oid && e.order?.t !== 'idle') sign(s, 'go'); s.oid = oid; if (t && s.ts <= dt && !low) sign(s, 'point'); if (pin && !s.pinned) sign(s, 'down'); s.pinned = pin; if (s.wasmv && !mv && !t) sign(s, 'halt'); s.wasmv = mv; }
  if (idle && !s.sign && s.still > 1.5 && Math.random() < dt * .22) sign(s, ['glance', 'glance', 'shift', 'shift', 'helmet'][Math.floor(Math.random() * 5)]);
  if (s.sign) { s.sk += dt / SIGNT[s.sign]; if (s.sk >= 1 || low && s.sign !== 'glance' || s.shot < .3) s.sign = null; else SIGNS[s.sign](o, s.sk); }
  if (s.kick > 0) recoil(o, s.kick, tube || lmg); if (s.load) { s.ld = (s.ld || 0) + dt / (tube ? 2.6 : 1.15); if (s.ld >= 1) { s.load = 0; s.ld = 0; } else if (!step) reload(o, s.ld); }
  if (s.jolt > 0 && !e.ride) { const q = s.jolt * s.jolt * Math.min(1, (1 - s.jolt) * 6), g = low ? .35 : 1; o[K.bw] += .55 * q * g * s.jside; o[K.br] += .22 * q * g * s.jside; o[K.bp] += .30 * q * g; o[K.np] += .30 * q; o[K.hy] -= .11 * q * g; o[K.gp] += .35 * q * g; }
  if (s.force) { const [n, i] = s.force; if (P[n]) o.set(P[n]); else if (n === 'bent') ACTS.run(o, i * .8, 1); else if (n === 'dead') fall(o, P.aim, i % DEATHS, 2); else if (SIGNS[n]) { o.set(P.stand); SIGNS[n](o, .1 + i * .12); } else ACTS[n](o, i * .8, i * .5); s.last?.set(o); }
  s.lie = low ? 1 : 0; return o;
}
// a man who belongs to something: the crew of a gun, mechanics, medics, the two at a mortar
export function extra(name, t, k = 0, x = 0) { if (P[name]) { o.set(P[name]); o[K.hy] += .006 * Math.sin(t * 1.5); o[K.nw] += .25 * Math.sin(t * .6); } else ACTS[name](o, t, k, x); return o; }
// the fall of a man, from the posture in which it caught him
export const falling = (from, n, t, air) => fall(o, from, n, t, air);
export const suffering = (r, since) => agony(fall(o, r.from, r.n, r.t, r.air), r.end, r.t - since, r.hurt - (r.t - since), r.crawled / SCALE / STRIDE.crawl * TURN);
export const lastOf = (s) => Float32Array.from(s.last || P.stand);
export { BONES, K, STRIDE, SCALE, mix };
