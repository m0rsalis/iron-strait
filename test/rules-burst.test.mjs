// A burst does not follow an aircraft far beyond the range of the gun.
import test from 'node:test'; import assert from 'node:assert/strict'; import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { WEAPONS } from '../src/sim/data.js';
test('a machine gun stops when the aircraft it shoots at is out of range', () => {
  const w = new World({ map: MAPS[5], seed: 4, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, team: i, level: null, name: 'p' + i })) }), u = w.addUnit('mgun', 0, 0, 0), h = w.addUnit('heli', 1, 20, 0), shots = []; const fire = w.fire; w.fire = function (e, k, t) { if (e === u) shots.push(this.distTo(e, h)); return fire.call(this, e, k, t); };
  h.hp = h.mhp = 1e6; u.burst = { w: 'hmg', id: h.id, n: 8, t: 0, last: null }; for (let i = 0; i < 3; i++) { h.x = 20 + i * 40; w.tickWeapons(u, null); if (u.burst) u.burst.t = 0; } assert.equal(shots.length, 1, shots.join()); assert.equal(u.burst, null); assert.ok(shots[0] < WEAPONS.hmg.range);
});
