// The longest of all tests, in a file of its own so that it runs beside the others.
import test from 'node:test'; import assert from 'node:assert/strict';
import { build } from '../src/sim/match.js'; import { NATIONS } from '../src/sim/data.js';
test('the computer builds what its army alone has', { timeout: 200000 }, () => {
  // a match may be lost before it gets that far, so every pair has a few tries
  const got = new Set(); for (const pair of [[[0, 2], [1, 1]], [[0, 3], [1, 2]], [[0, 1], [1, 3]], [[0, 0], [1, 0]]]) { const want = pair.map(([f, n]) => NATIONS[f][n].own), all = () => want.every((t) => got.has(t)); for (const seed of [...(want.includes('stealth') ? [7, 8] : []) /* it is the last thing the computer can afford, after 11 to 18 minutes */, ...(want.includes('redoubt') ? [8, 5] : []) /* about half of all matches get as far as that */, 6, 2, 8, 7, 4, 5] /* those that get there soonest come first */) { if (all()) break; const w = build({ map: seed & 1 ? 5 : 0, seed, credits: 90000, players: pair.map(([faction, nat], i) => ({ faction, nat, team: i, level: 3, color: i, name: 'c' + i, start: i })) }); for (let i = 0; i < 20 * 60 * 20 && !w.over && !all(); i++) { w.step(); if (i % 20 === 0) for (const e of [...w.units, ...w.blds]) if (e.d.nat !== undefined) got.add(e.type); w.events.length = 0; } } for (const t of want) assert.ok(got.has(t), `nobody built ${t}`); }
});
