// Wheels have to roll to turn: STEER in src/sim/facing.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { MAPS } from '../src/sim/map.js';
import { UNITS } from '../src/sim/data.js';
import { helm, pace, STEER } from '../src/sim/facing.js';

const field = () => { const w = new World({ map: MAPS[5], seed: 3, credits: 0, players: [0, 1].map((i) => ({ faction: i, nat: 0, color: i, team: i, name: 'p' + i, start: i })) }); w.checkEnd = () => {}; for (const u of w.units.slice()) w.remove(u); return w; };
const about = (type) => { const w = field(), c = w.freeNear(-60, 60, 'tank'), u = w.addUnit(type, 0, c.x, c.z); u.hd = u.phd = 0; w.command(0, [u.id], { t: 'move', x: c.x, z: c.z - 45 }); let slow = 0, out = 0, t = 0; while (t++ < 600 && u.order.t !== 'idle') { const h = u.hd; w.step(); w.events.length = 0; const y = Math.abs((u.hd - h + 9.42478) % 6.28319 - 3.14159) * 20; if (Math.abs(u.spd) < 1) slow = Math.max(slow, y); out = Math.max(out, Math.abs(u.x - c.x)); } return { slow, out, t: t / 20, far: Math.hypot(u.x - c.x, u.z - c.z + 45) }; };

test('a jeep that has to turn round drives a circle, a tank turns on the spot', () => {
  for (const [t, most] of [['jeep', 8], ['truck', 10]]) { const r = about(t); assert.ok(r.slow < 1, `${t} turns ${r.slow.toFixed(2)} rad/s while it stands`); assert.ok(r.out > 3.5 && r.out < 9, `${t} swings out ${r.out.toFixed(1)} m`); assert.ok(r.t < most, `${t} takes ${r.t} s`); assert.ok(r.far < 7, 'and gets there'); }
  const r = about('tank'); assert.ok(r.out < 2, `the tank swings out ${r.out.toFixed(1)} m`); assert.ok(r.far < 7);
});
test('nobody turns faster than he may, and at the pace given the circle does lead through the point', () => {
  for (const d of Object.values(UNITS)) if (d.cls === 'veh' && !d.alt) { assert.ok(STEER[d.loc], d.name[0]); assert.ok(helm(d, 99) === d.turn && helm(d, 0) <= STEER[d.loc].still); for (const q of [.5, 1, 2, 4, 6, 12]) { const v = Math.min(pace(d, q), d.speed); assert.ok(v > 0 && v / helm(d, v) <= q + 1e-6, `${d.name[0] || d.name[1]}: ${(v / helm(d, v)).toFixed(2)} m instead of ${q}`); } }
});
