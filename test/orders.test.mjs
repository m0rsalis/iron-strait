// Orders a player gives with the mouse, checked end to end in the simulation.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS, N } from '../src/sim/map.js';
const make = (m = 0) => new World({ map: MAPS[m], seed: 5, credits: 20000, players: [{ faction: 0, color: 0, level: null, team: 0, name: 'A' }, { faction: 1, color: 1, level: null, team: 1, name: 'B' }] });
const run = (w, s, until) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; if (until?.()) return true; } return !until; };
const spot = (w, b, t) => w.freeNear(b.x + b.d.w * 2 + 5, b.z + b.d.h * 2 + 5, t);
const SIDES = [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [1, 0], [0, -1], [-1, 0]];
MAPS.forEach((def, m) => test(`houses can be entered and pumps captured from every side: ${def.name}`, () => {
  const w = make(m), bad = []; let n = 0;
  for (const b of w.blds.filter((b) => b.d.neutral)) for (const [dx, dz] of SIDES) {
    const t = b.d.slots ? 'rifle' : 'eng', c = w.freeNear(b.x + dx * (b.d.w * 2 + 7), b.z + dz * (b.d.h * 2 + 7), t), u = w.addUnit(t, 0, c.x, c.z), done = () => b.d.slots ? u.inside === b.id : b.p === 0; w.command(0, [u.id], { t: 'enter', id: b.id }); n++;
    if (!run(w, 30, done)) bad.push(`${b.type} ${b.id} from ${dx},${dz}: ${u.order.t} at ${w.distTo(u, b).toFixed(2)} m`); if (b.d.slots) { w.eject(b); assert.ok(!u.inside); } if (!u.dead) w.remove(u); b.p = -1;
  }
  assert.ok(n >= 100, `only ${n} approaches tried`); assert.deepEqual(bad, []);
}));
test('a demolition team blows up a building it approaches from a corner', () => {
  const w = make(), hq = w.blds.find((b) => b.p === 1), b = w.addBuilding('power', 1, hq.cx + 6, hq.cz, true), c = w.freeNear(b.x + b.d.w * 2 + 2, b.z + b.d.h * 2 + 2, 'spec', 6), u = w.addUnit('spec', 0, c.x, c.z); for (const e of w.units.filter((e) => e.p === 1)) w.remove(e);
  w.command(0, [u.id], { t: 'attack', id: b.id }); const h0 = b.hp; run(w, 8); assert.ok(b.dead || b.hp < h0 - 500, `building at ${b.hp}/${h0}`);
});
test('sell pays back and removes, repair heals and costs', () => {
  const w = make(), hq = w.blds.find((b) => b.p === 0); const cx = hq.cx + 6, b = w.addBuilding('power', 0, cx, hq.cz, true); b.hp = b.mhp * .4; const c0 = w.players[0].credits; b.repair = true; run(w, 10); assert.ok(b.hp > b.mhp * .4 + 1, 'healed'); assert.ok(w.players[0].credits < c0, 'paid');
  const c1 = w.players[0].credits, v = w.sellValue(b); w.sell(0, b); assert.equal(w.players[0].credits, c1 + v); assert.ok(!w.blds.includes(b)); w.sell(1, hq); assert.ok(w.blds.includes(hq), 'cannot sell an enemy building');
});
test('paradrop lands eight soldiers, only on scouted ground', () => {
  const w = make(), p = w.players[0], hq = w.blds.find((b) => b.p === 0); run(w, 1); p.powers.para.ok = true; p.powers.para.t = 0; const n = w.units.filter((u) => u.p === 0).length; const k = p.seen.findIndex((s) => !s); assert.ok(k >= 0); assert.equal(w.usePower(0, 'para', (k % N + .5) * 4 - 288, ((k / N | 0) + .5) * 4 - 288), false);
  assert.ok(w.usePower(0, 'para', hq.x + 14, hq.z + 14)); w.players[0].powers.para.ok = true; run(w, 12); assert.equal(w.units.filter((u) => u.p === 0).length, n + 8);
});
test('losing every building and command truck ends the match', () => { const w = make(); let over = null; for (const b of w.blds.filter((b) => b.p === 1)) w.kill(b, null); for (let i = 0; i < 60 && !over; i++) { w.step(); over = w.events.find((e) => e.t === 'over') || over; w.events.length = 0; } assert.ok(over, 'match over'); assert.equal(over.team, 0); });
