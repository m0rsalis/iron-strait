// What an army alone has, and whether the computer gets round to building it: whole matches, the longest of all tests. Each pair of armies has a file of its own
// (own-*.test.mjs), so that they run beside each other.
import test from 'node:test'; import assert from 'node:assert/strict';
import { build } from '../src/sim/match.js'; import { NATIONS } from '../src/sim/data.js';
// seeds: those that get there soonest come first. A match may be lost before it gets that far, so there are a few more
export const own = (pair, seeds) => { const want = pair.map(([f, n]) => NATIONS[f][n].own); test(`the computer builds what its army alone has: ${want.join(' and ')}`, { timeout: 400000 }, () => {
  const got = new Set(), all = () => want.every((t) => got.has(t));
  for (const seed of seeds) { if (all()) break; const w = build({ map: seed & 1 ? 5 : 0, seed, credits: 90000, players: pair.map(([faction, nat], i) => ({ faction, nat, team: i, level: 3, color: i, name: 'c' + i, start: i })) }); for (let i = 0; i < 20 * 60 * 20 && !w.over && !all(); i++) { w.step(); if (i % 20 === 0) for (const e of [...w.units, ...w.blds]) if (e.d.nat !== undefined) got.add(e.type); w.events.length = 0; } }
  for (const t of want) assert.ok(got.has(t), `nobody built ${t}`);
}); };
