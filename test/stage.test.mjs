// The pieces of war behind the main menu: every map must have its share of them, and each has to run to its end with something going on.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { Stage } from '../src/stage.js';

const set = (m) => new Stage(new World({ map: m, seed: 3, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, name: 'p' })) }));
const play = (s) => { let blasts = 0, both = false; while (!s.over) { s.step(.05, (l) => { for (const e of l) if (e.t === 'blast') blasts++; }); both ||= [0, 1].every((p) => s.w.units.some((u) => u.p === p)); } return { blasts, both }; };

for (const m of MAPS) test(`${m.id}: the pieces behind the menu play to the end`, () => {
  const s = set(m), names = s.list.map((q) => q.name); for (const n of ['base', 'column', 'village', 'tanks', 'landing']) assert.ok(names.includes(n), `${n} has found a place`);
  for (let i = 0; i < names.length; i++) { assert.equal(s.o.name, names[i]); const r = play(s); assert.ok(r.both, `${names[i]}: both sides are there`); assert.ok(r.blasts > 8, `${names[i]}: only ${r.blasts} hits`); s.next(); assert.equal(s.w.projs.length, 0); assert.ok(s.t === 0); } assert.equal(s.o.name, names[0], 'and begins again');
});
test('a piece is the same every time', () => { const run = () => { const s = set(MAPS[5]); play(s); return s.w.units.map((u) => [u.type, u.p, u.x, u.z, u.hp]); }; assert.deepEqual(run(), run()); });
test('the sea maps have a fight at sea', () => { for (const id of ['skerries', 'nordsund', 'valdemar', 'ravnsoy']) assert.ok(set(MAPS.find((m) => m.id === id)).list.some((q) => q.name === 'sea'), id); });
