// How a shot-down aircraft comes down. A helicopter whirls round and tips over while its rotor runs out; a plane banks, drops its nose and
// skids until it lies still. Only for the eye: the match itself forgot the machine the moment it was hit.
import * as THREE from 'three'; import { FULL, TAIL } from './rotor.js';
const DOWN = 1.1, a = new THREE.Matrix4(), b = new THREE.Matrix4(), e = new THREE.Euler(), G = 9;
export const REST = .05; // so high above the ground it ends up lying
// parts: [{ M }] as last drawn, the first one is the hull; spins: what each part turns like; v: metres a second; turn: which way the rotor goes round, run: at what share of its speed
export function crash(parts, spins, v, rnd = Math.random, turn = 1, run = 1) {
  const heli = spins.includes('rotor'), M = parts[0].M, inv = M.clone().invert(), s = rnd() < .5 ? -1 : 1;
  return { heli, B: M.clone().setPosition(0, 0, 0), rel: parts.map((p) => inv.clone().multiply(p.M)), spins, x: M.elements[12], y: M.elements[13], z: M.elements[14], vx: v[0], vy: 1, vz: v[1], yaw: 0, w: s * (heli ? 4.2 + rnd() * 1.6 : .5 + rnd() * .5), roll: 0, nose: 0, side: s, lean: (heli ? .40 : .75) * (.8 + rnd() * .4), dive: heli ? .16 : .34, rot: 0, rv: FULL * run, r0: FULL * run, turn, t: 0, down: 0, wet: 0, deep: 0 };
}
// ground: how high the ground is at x, z; set c.wet when that was water. True in the one step in which it hits.
export function fall(c, parts, ground, dt) {
  const was = c.down; c.t += dt; let rest = 1;
  if (!c.down) {
    c.vy -= G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.yaw += c.w * dt; const k = Math.min(1, c.t / DOWN), q = k * (2 - k); c.roll = c.side * c.lean * q; c.nose = c.dive * q; c.rv = c.r0 * Math.exp(-c.t * .8);
    if (c.y <= ground(c.x, c.z) + REST) { c.down = c.t; c.y = ground(c.x, c.z) + REST; }
  } else {
    const d = Math.exp(-dt * (c.heli ? 7 : 3.6)); c.vx *= d; c.vz *= d; c.w *= Math.exp(-dt * 6); c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += c.w * dt; if (c.wet) c.deep += dt * (.15 + (c.t - c.down) * .55); /* fills and goes under, nose first */ c.y = ground(c.x, c.z) + REST - c.deep; const q = 1 - Math.exp(-dt * (c.wet ? 1 : 7)); c.roll += (c.side * (c.heli ? .24 : .13) - c.roll) * q; c.nose += ((c.wet ? .6 : .03) - c.nose) * q; c.rv *= Math.exp(-dt * 9); rest = 0;
  }
  c.rot += c.rv * dt; a.makeRotationY(c.yaw).multiply(c.B).multiply(b.makeRotationFromEuler(e.set(c.nose, 0, c.roll))); a.elements[12] = c.x; a.elements[13] = c.y; a.elements[14] = c.z;
  parts.forEach((p, i) => { p.M.multiplyMatrices(a, c.rel[i]); if (c.spins[i] === 'rotor') p.M.multiply(b.makeRotationY(c.rot * c.turn)); else if (c.spins[i] === 'tail') p.M.multiply(b.makeRotationX(c.rot * TAIL * c.turn)); });
  return !was && !!c.down;
}
// how dark the ground is under it: nothing while it is in the air
export const shade = (c) => (c.down ? Math.min(1, (c.t - c.down) / .25) * .58 : 0);
