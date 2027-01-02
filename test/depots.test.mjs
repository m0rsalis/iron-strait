import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { AI } from '../src/sim/ai.js'; import { MAPS } from '../src/sim/map.js'; import { DOCTRINE } from '../src/sim/data.js';
const after = (faction, minutes) => { const w = new World({ map: MAPS[21], seed: 3, credits: 10000, players: [0, 1].map((i) => ({ faction, color: i, level: 2, team: i, name: 'p' + i, start: i })) }); for (const p of w.players) new AI(w, p); while (w.time < minutes * 60) { w.step(); w.events.length = 0; } return w.players.map((p) => p.count.depot || 0); };
test('a Soviet computer builds all the depots the state pays a quota for, the others stay with two', () => {
  assert.deepEqual(after(1, 9), [DOCTRINE[1].depots, DOCTRINE[1].depots]); assert.deepEqual(after(0, 9), [2, 2]);
});
