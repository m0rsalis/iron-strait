// What has kept matches from starting: other armies than the first of each side, a second match on a larger map, and matches from the lobby.
import test from 'node:test'; import assert from 'node:assert/strict';
import { UNITS, NATIONS } from '../src/sim/data.js'; import { hullOf } from '../src/sim/lines.js'; import { fit, MAPS } from '../src/sim/map.js'; import { build } from '../src/sim/match.js';
import { Fow } from '../src/render/globals.js'; import { armyOf } from '../src/render/entities.js'; import { Online } from '../src/online.js';
test('every army knows how large its vehicles are', () => {
  let n = 0; for (const faction of [0, 1]) NATIONS[faction].forEach((_, nat) => { for (const t of Object.keys(UNITS)) if (UNITS[t].cls !== 'inf') { const h = hullOf(t, armyOf({ faction, nat })); assert.ok(h?.length === 2 && h.every((v) => v > 0), `${t} of army ${faction}/${nat}: ${h}`); assert.deepEqual(h, hullOf(t, faction)); n++; } }); assert.ok(n > 100, 'only ' + n);
});
test('while the troops arrive no part of the map lies in fog, whatever was played before', () => {
  for (const n of [112, 144, 192, 112]) { fit(n); const f = new Fow(); f.lift(); f.update(.02, true); assert.equal(f.data.length, n * n * 2); assert.ok(f.data.every((v) => v === 255), 'fog left on a map of ' + n); } fit();
});
test('a match from the lobby that only begins still shows its aeroplanes', async () => {
  const map = MAPS.findIndex((m) => m.id === 'qaret-salma'), world = build({ map, seed: 5, credits: 0, arrive: true, players: [0, 1].map((i) => ({ faction: i, nat: 0, color: i, level: null, team: i, name: 'p' + i, start: i })) }), seen = () => world.events.filter((e) => e.t === 'airlift').length; assert.equal(seen(), 2);
  const net = Object.assign(Object.create(Online.prototype), { have: 0, turns: new Map() }); await net.replay(world, async () => {}, () => {}); assert.equal(seen(), 2, 'they were lost on the way');

  // a player who comes back later sees none of it again: the aeroplanes are long gone
  net.have = 100; await net.replay(world, async () => {}, () => {}); assert.equal(world.tick, 200); assert.equal(seen(), 0);
});
