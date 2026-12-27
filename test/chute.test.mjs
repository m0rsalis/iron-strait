// Troops that come by parachute: where they are when they jump, and that they come from under the aeroplane.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js';
const make = (i, arrive) => new World({ map: MAPS[i], seed: 5, credits: 9000, arrive, players: [0, 1].map((f) => ({ faction: f, color: f, level: null, team: f, name: 'p' + f })) });
test('a parachute opens high up in the air: nobody is drawn on the ground first', () => {
  for (const i of [1, 2, 4, 11]) { const w = make(i, true); let n = 0; const seen = new Set(); for (let k = 0; k < 20 * 9; k++) { w.step(); w.events.length = 0; for (const u of w.units) if (u.drop > 0) { if (!seen.has(u.id)) { seen.add(u.id); n++; } for (const y of [u.y, u.py]) assert.ok(Math.abs(y - w.h(u.x, u.z) - u.drop) < 1, `${MAPS[i].id}, ${u.type}: drawn at ${(y - w.h(u.x, u.z)).toFixed(1)} m, hangs at ${u.drop.toFixed(1)}`); } } assert.ok(n > 10, MAPS[i].id + ': ' + n); }
});
