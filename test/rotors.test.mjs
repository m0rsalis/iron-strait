// Helicopters do not fly through one another
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { climb, OVER } from '../src/render/entities.js';
const air = (n) => { const w = new World({ map: MAPS[5], seed: 3, credits: 0, players: [0, 1].map((i) => ({ faction: i, nat: 0, color: i, team: i, level: null, name: 'p' + i, start: i })) }); w.checkEnd = () => {}; for (const u of w.units.slice()) w.remove(u); return [w, Array.from({ length: n }, (_, i) => w.addUnit('heli', 0, -90 + (i % 3) * 16, (i / 3 | 0) * 16))]; };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
test('six helicopters sent to one spot keep a rotor apart on the way, and all of them come to rest there', () => {
  for (const each of [0, 1]) { const [w, l] = air(6); if (each) for (const u of l) w.command(0, [u.id], { t: 'move', x: 20, z: 10 }); else w.command(0, l.map((u) => u.id), { t: 'move', x: 20, z: 10 });
    let close = 0, all = 0, min = 99; for (let k = 0; k < 800; k++) { w.step(); w.events.length = 0; if (k > 60) for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) { const d = far(l[i], l[j]); all++; close += d < 11; min = Math.min(min, d); } }
    assert.ok(min > 5, `closest ${min.toFixed(1)} m`); assert.ok(close / all < .032, `${(100 * close / all).toFixed(1)} % of the time too close`); assert.ok(l.every((u) => u.order.t === 'idle' && far(u, { x: 20, z: 10 }) < 32), 'all there and at rest'); for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) assert.ok(far(l[i], l[j]) > 11.5); }
});
test('where two paths cross all the same, one goes over the other and comes down again', () => {
  const [w, [a, b]] = air(2); for (const u of [a, b]) { u.alt = 13; u.x = 0; u.z = 0; w.hashMove(u); } b.x = 6; w.hashMove(b); let up = 0, low = 0; for (let i = 0; i < 180; i++) { up = climb(w, b, up, 1 / 60); low = climb(w, a, low, 1 / 60); }
  assert.ok(up > OVER * .9, `up ${up}`); assert.equal(low, 0, 'only one of the two'); b.x = 60; w.hashMove(b); for (let i = 0; i < 300; i++) up = climb(w, b, up, 1 / 60); assert.ok(up < .1, 'down again'); b.x = 6; b.alt = 2; w.hashMove(b); assert.equal(climb(w, b, 0, 1), 0, 'not on the ground');
});
