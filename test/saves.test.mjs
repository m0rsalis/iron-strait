// A match that is put away and carried on later goes on exactly as it would have.
import test from 'node:test'; import assert from 'node:assert/strict'; import { build } from '../src/sim/match.js'; import { freeze, thaw } from '../src/sim/save.js';
const pl = (k) => Array.from({ length: k }, (_, i) => ({ faction: i % 2, nat: i % 4, color: i, team: i % 2, level: 2, name: 'P' + i, start: i })), run = (w, n, f) => { for (let i = 0; i < n && !w.over; i++) { w.step(); w.events.length = 0; if (f?.(w)) return true; } return false; };
const match = (map, k = 2) => build({ map, seed: 5, credits: 20000, players: pl(k) });
// at a moment when something is still to come: a drop, a bomb, a missile on its way
for (const [map, n] of [[0, 4000], [7, 3000]]) test('map ' + map + ' goes on as it would have', () => {
  const w = match(map); run(w, n); run(w, 2500, (w) => w.delayed.length > 0); assert.ok(w.units.length > 10 && w.blds.length > 4, 'a real battle'); const s = freeze(w), x = thaw(s); assert.equal(freeze(x), s, 'the same text again'); assert.equal(x.sum(), w.sum()); assert.notEqual(x.units[0], w.units[0], 'a copy');
  run(w, 1500); run(x, 1500); assert.equal(x.sum(), w.sum(), 'and the same battle after it'); assert.equal(x.tick, w.tick); assert.equal(freeze(x), freeze(w));
});
test('what is on its way when the match is saved still arrives', () => {
  const w = match(0); run(w, 400); const b = w.blds.find((b) => b.p === 1), at = [b.x, b.z]; w.later(3, 'missile', 0, ...at); const s = freeze(w), x = thaw(s), hp = (w) => w.blds.filter((b) => b.p === 1).reduce((n, b) => n + Math.max(0, b.hp), 0), was = hp(x); assert.equal(x.delayed.length, w.delayed.length); assert.ok(x.delayed.length > 0); run(x, 80); run(w, 80); assert.ok(hp(x) < was, 'it hits'); assert.equal(hp(x), hp(w));
});
test('a match from an earlier version gets what that one did not know', () => {
  const w = match(0); run(w, 600); const lost = Object.keys(match(0).addUnit('tank', 0, 40, 40)).at(-1); for (const u of w.units) delete u[lost]; delete w.players[0].powers; const s = freeze(w); assert.ok(!(lost in thaw(s).units[0]), 'the check would notice'); const x = thaw(s, true); assert.ok(x.units.every((u) => lost in u)); assert.ok(x.players[0].powers); run(x, 200); assert.ok(x.units.every((u) => Number.isFinite(u.x + u.z + u.hp)));
});
test('a map that the battle has changed stays changed', () => {
  const w = match(0), k = Object.keys(w.map).find((k) => w.map[k] instanceof Float32Array), i = w.map[k].length >> 1, was = w.map[k][i]; w.map[k][i] = was - 2.5; w.map.odd = 7; const x = thaw(freeze(w)); assert.equal(x.map[k][i], w.map[k][i]); assert.notEqual(x.map[k][i], was); assert.equal(x.map.odd, 7); assert.equal(thaw(freeze(match(0))).map[k][i], was, 'and only in that match');
});
test('what cannot be kept says so', () => { const w = match(0); w.units[0].odd = () => 1; assert.throws(() => freeze(w), /function/); w.units[0].odd = new Date(); assert.throws(() => freeze(w), /Date/); assert.throws(() => thaw(freeze(match(0)).replace(/"U\.[a-z]+\.0"/, '"U.zeppelin.0"')), /zeppelin/); });
test('nothing can grow into a map from outside: the picture added trees, and "Save the match" failed on every map with open country around it', () => { const w = match(5); assert.throws(() => w.map.trees.push({ x: 0, z: 0 })); assert.throws(() => w.map.rocks.push({})); w.map.trees2 = [{ x: 1 }]; assert.throws(() => freeze(w), /map has changed/); });
