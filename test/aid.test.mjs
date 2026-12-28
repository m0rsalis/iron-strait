// Repair vehicles and ambulances: they find who needs them, the men get out first and are back before the vehicle leaves.
import test from 'node:test'; import assert from 'node:assert/strict';
import { build } from '../src/sim/match.js'; import { exec } from '../src/sim/cmd.js'; import { AID } from '../src/sim/aid.js'; import { UNITS } from '../src/sim/data.js';
const world = (n = 2) => { const w = build({ map: 3, seed: 5, credits: 9000, players: Array.from({ length: n }, (_, i) => ({ faction: i & 1, nat: 0, color: i, level: null, team: i, name: 'P' + i, start: i })) }); for (const u of [...w.units]) w.remove(u); return w; };
const run = (w, s) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; } }, until = (w, s, f) => { for (let i = 0; i < s * 20; i++) { if (f()) return true; w.step(); w.events.length = 0; } return f(); };
const put = (w, t, p, x, z) => { const c = w.freeNear(x, z, t), u = w.addUnit(t, p, c.x, c.z); u.hx = u.x; u.hz = u.z; return u; };
const spot = (w) => { const h = w.blds.find((b) => b.p === 0 && b.type === 'hq'); return { x: h.x + 26, z: h.z + 34 }; };

test('a repair vehicle drives up by itself, its men get out, and then it repairs one vehicle for money', () => {
  const w = world(), f = spot(w), u = put(w, 'fixer', 0, f.x, f.z), a = put(w, 'tank', 0, f.x + 22, f.z), b = put(w, 'tank', 0, f.x + 22, f.z + 9); a.hp = a.mhp * .5; b.hp = b.mhp * .5; const c = w.players[0].credits;
  assert.ok(until(w, 15, () => u.crew > .9)); const hp = a.hp + b.hp; assert.equal(hp, (a.mhp + b.mhp) * .5, 'nothing is repaired from the driving seat'); assert.ok(until(w, 4, () => u.crew === 1)); run(w, 4); const n = (a.hp > a.mhp * .5) + (b.hp > b.mhp * .5); assert.equal(n, 1, 'one at a time'); assert.ok(w.players[0].credits < c);
  assert.ok(until(w, 90, () => a.hp >= a.mhp && b.hp >= b.mhp), 'one after the other'); assert.ok(AID.veh.rate < .05, 'slower than the workshop'); assert.ok(until(w, 30, () => u.crew === 0 && Math.hypot(u.x - u.hx, u.z - u.hz) < 11), 'back at its post');
});
test('it does not drive off while its men are outside', () => {
  const w = world(), f = spot(w), u = put(w, 'fixer', 0, f.x, f.z), a = put(w, 'tank', 0, f.x + 10, f.z); a.hp = a.mhp * .3; assert.ok(until(w, 15, () => u.crew === 1)); const x = u.x, z = u.z; exec(w, 0, ['order', [u.id], { t: 'move', x: f.x - 30, z: f.z + 10 }]);
  while (u.crew > 0) { assert.ok(Math.hypot(u.x - x, u.z - z) < .6, 'waits'); w.step(); w.events.length = 0; } run(w, 8); assert.ok(Math.hypot(u.x - x, u.z - z) > 15, 'and then goes'); assert.ok(u.crew === 0);
});
test('an ambulance treats soldiers, up to three at a time, and leaves vehicles alone', () => {
  const w = world(), f = spot(w), u = put(w, 'ambu', 0, f.x, f.z), t = put(w, 'jeep', 0, f.x + 6, f.z + 8), men = [0, 1, 2, 3, 4].map((i) => put(w, 'rifle', 0, f.x + 16 + i % 3, f.z + i)); for (const m of [...men, t]) { m.hp = m.mhp * .4; m.think = 99; } assert.ok(until(w, 15, () => u.crew === 1)); run(w, 1);
  const n = men.filter((m) => m.hp > m.mhp * .4).length; assert.equal(n, 3); assert.ok(until(w, 90, () => men.every((m) => m.hp >= m.mhp * .95))); assert.equal(t.hp, t.mhp * .4);
});
test('they help friends, never the enemy, and two do not go to the same one', () => {
  const w = world(), f = spot(w), u = put(w, 'fixer', 0, f.x, f.z), v = put(w, 'fixer', 0, f.x, f.z + 8), e = put(w, 'truck', 1, f.x + 10, f.z), a = put(w, 'tank', 0, f.x + 20, f.z), b = put(w, 'tank', 0, f.x + 20, f.z + 14); w.acquire = w.spot = () => 0; e.hp = e.mhp * .4; a.hp = a.mhp * .4; b.hp = b.mhp * .4; w.setOrder(e, { t: 'idle' }); exec(w, 0, ['order', [u.id], { t: 'aid', id: e.id }]); assert.equal(u.order.t, 'idle', 'no such order');
  assert.ok(until(w, 20, () => u.crew === 1 && v.crew === 1)); assert.notEqual(u.aid, v.aid); assert.equal(e.hp, e.mhp * .4); const y = world(); y.enemy = () => false; const c = put(y, 'fixer', 0, f.x, f.z), d = put(y, 'tank', 1, f.x + 10, f.z); d.hp = d.mhp * .5; assert.ok(until(y, 15, () => d.hp > d.mhp * .5), 'a friend');
});
test('sent to somebody by order it goes there first, wherever that is', () => {
  const w = world(), f = spot(w), u = put(w, 'fixer', 0, f.x, f.z), a = put(w, 'tank', 0, f.x + 12, f.z), b = put(w, 'tank', 0, f.x + 30, f.z + 6); a.hp = a.mhp * .5; b.hp = b.mhp * .5; w.step(); exec(w, 0, ['order', [u.id], { t: 'aid', id: b.id }]); assert.equal(u.order.t, 'aid'); assert.ok(until(w, 60, () => b.hp > b.mhp * .6)); assert.equal(a.hp, a.mhp * .5);
});
test('without money nothing is repaired; the vehicles need their buildings', () => {
  const w = world(), f = spot(w), u = put(w, 'fixer', 0, f.x, f.z), a = put(w, 'tank', 0, f.x + 10, f.z); a.hp = a.mhp * .5; w.players[0].credits = 0; w.players[0].income = 0; run(w, 12); assert.equal(u.crew, 1); assert.ok(a.hp < a.mhp * .51); assert.deepEqual([UNITS.fixer.req, UNITS.ambu.req], [['repair'], ['hospital']]);
});
