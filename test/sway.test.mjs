// Suspension must be visible, point the right way, settle, and never run away.
import test from 'node:test';
import assert from 'node:assert';
import { SPRING, newSway, sway, shove } from '../src/render/sway.js';
import { UNITS } from '../src/sim/data.js';
const DEG = 180 / Math.PI, still = { spd: 0, yaw: 0, gp: 0, gr: 0, x: 0, z: 0 };
const run = (k, s, f, T, fps = 60) => { const o = []; for (let i = 0; i < T * fps; i++) { sway(s, k, { ...still, ...f(i / fps) }, 1 / fps); o.push({ p: s.p * DEG, r: s.r * DEG }); } return o; };
const ext = (o, k) => [Math.min(...o.map((q) => q[k])), Math.max(...o.map((q) => q[k]))];
test('every vehicle has a spring', () => { const v = Object.entries(UNITS).filter(([, d]) => d.cls === 'veh'); assert.ok(v.length >= 8); for (const [n] of v) assert.ok(SPRING[n], n); });
for (const [n, k] of Object.entries(SPRING)) {
  const top = UNITS[n].speed, acc = UNITS[n].pull, stop = UNITS[n].stop; // the rates the rules of the game really use
  test(`${n}: squats when pulling away, dives when braking`, () => {
    const s = newSway(), go = ext(run(k, s, (t) => ({ spd: Math.min(top, acc * t) }), 2.5), 'p'); assert.ok(go[0] < -1.2 && go[0] > -7.4, 'squat ' + go[0]);
    run(k, s, () => ({ spd: top }), 5); let v = top; const br = ext(run(k, s, () => ({ spd: v = Math.max(0, v - stop / 60) }), 2.5), 'p'); assert.ok(br[1] > 1.2 && br[1] < 7.5, 'dive ' + br[1]);
    const end = ext(run(k, s, () => ({}), 6).slice(-60), 'p'); assert.ok(Math.abs(end[0]) + Math.abs(end[1]) < .05, 'settles ' + end);
  });
  test(`${n}: leans out of a turn`, () => { const s = newSway(), o = run(k, s, () => ({ spd: top, yaw: 1 }), 2); assert.ok(ext(o, 'r')[1] > .5, 'roll ' + ext(o, 'r')); });
  test(`${n}: same motion at 30 and 144 frames per second`, () => { const f = (t) => ({ spd: Math.min(top, acc * t) }), a = ext(run(k, newSway(), f, 1.5, 30), 'p'), b = ext(run(k, newSway(), f, 1.5, 144), 'p'); assert.ok(Math.abs(a[0] - b[0]) < .5, a + ' / ' + b); });
}
test('firing forward lifts the nose, firing left pushes right side down, the barrel returns', () => {
  const s = shove(newSway(), 0, .5), a = run(SPRING.tank, s, () => ({}), .3); assert.ok(ext(a, 'p')[0] < -1.2, 'lift ' + ext(a, 'p')); run(SPRING.tank, s, () => ({}), 3); assert.equal(s.rec, 0);
  const l = shove(newSway(), Math.PI / 2, .5); assert.ok(ext(run(SPRING.tank, l, () => ({}), .3), 'r')[1] > .8);
});
test('a pause or a long stall does not break it', () => { const s = newSway(); sway(s, SPRING.jeep, { ...still, spd: 17 }, 0); for (let i = 0; i < 50; i++) sway(s, SPRING.jeep, { ...still, spd: i % 2 * 17, yaw: 4 }, 2); assert.ok(Number.isFinite(s.p + s.r + s.h) && Math.abs(s.p) <= .131); });
