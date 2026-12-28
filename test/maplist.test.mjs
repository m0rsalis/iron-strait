// The list of maps: fewest players first, every map once, and nothing in it relies on its place.
import test from 'node:test'; import assert from 'node:assert/strict'; import { MAPS, ORDER, seatsOf } from '../src/sim/map.js';
test('maps come in order of how many can play, each of them once', () => {
  assert.deepEqual([...ORDER].sort((a, b) => a - b), MAPS.map((m, i) => i)); const s = ORDER.map((i) => seatsOf(MAPS[i])); assert.deepEqual(s, [...s].sort((a, b) => a - b)); assert.ok(new Set(s).size > 2, 'there are different sizes'); assert.notDeepEqual(ORDER, MAPS.map((m, i) => i), 'the list itself is not in this order');
  for (let i = 1; i < ORDER.length; i++) if (s[i] === s[i - 1]) assert.ok(ORDER[i] > ORDER[i - 1], 'old order within one size');
});
