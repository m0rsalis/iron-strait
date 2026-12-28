import test from 'node:test'; import assert from 'node:assert/strict';
import { World, cellOf } from '../src/sim/world.js'; import { MAPS, N, HALF, generateMap } from '../src/sim/map.js'; import { AI } from '../src/sim/ai.js'; import { BUILDINGS } from '../src/sim/data.js';
const C = MAPS.findIndex((m) => m.city), mk = (o = {}) => new World({ map: MAPS[C], seed: 3, credits: 10000, players: [0, 1].map((i) => ({ faction: i, color: i, level: o.level ?? null, team: i, name: 'p' + i, start: i })) });
const high = (w) => w.blds.find((b) => b.type === 'high' && Math.abs(b.x) < 150 && Math.abs(b.z) < 150);

test('the city is fair: every house and supply site has a twin, and nothing stands in the street', () => {
  const g = generateMap(MAPS[C]); assert.ok(g.neutral.length > 150); const at = new Map(g.neutral.map((n) => [`${n.t},${n.cx},${n.cz}`, n]));
  for (const n of g.neutral) { const d = BUILDINGS[n.t]; assert.ok(at.has(`${n.t},${N - n.cx - d.w},${N - n.cz - d.h}`), `${n.t} at ${n.cx},${n.cz} has no twin`); for (let z = 0; z < d.h; z++) for (let x = 0; x < d.w; x++) { const i = (n.cz + z) * N + n.cx + x; assert.equal(g.roadCell[i], 0); assert.equal(g.block[i], 0); } }
  for (const n of g.nodes) assert.ok(g.nodes.some((q) => q.x === -n.x && q.z === -n.z && q.amt === n.amt)); for (const s of g.starts) assert.ok(g.starts.some((q) => q.x === -s.x && q.z === -s.z));
});
test('from every start a tank can drive to every supply site and every other start', () => {
  const w = mk(), seen = new Uint8Array(N * N), q = [], s = w.map.starts[2], push = (i) => { if (!seen[i] && w.passable(i, false)) { seen[i] = 1; q.push(i); } }; push(cellOf(s.z) * N + cellOf(s.x)); while (q.length) { const i = q.pop(); for (const d of [1, -1, N, -N]) push(i + d); }
  for (const p of [...w.map.nodes, w.map.starts[3], { x: w.units[0].x, z: w.units[0].z }]) { let ok = false; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) ok ||= !!seen[(cellOf(p.z) + j) * N + cellOf(p.x) + i]; assert.ok(ok, `cut off: ${p.x},${p.z}`); }
});
test('a tower stops tank shells, not howitzers, and men upstairs shoot over lower roofs', () => {
  const w = mk(), b = high(w), a = w.addUnit('tank', 0, b.x - 12, b.z), t = w.addUnit('tank', 1, b.x + 12, b.z); assert.equal(w.sees(a, t), false); w.updateVision();
  for (let i = 0; i < 40; i++) { w.events.length = 0; a.cd[0] = 0; a.tur = Math.PI / 2; w.tickWeapons(a, t, true); assert.ok(!w.events.some((e) => e.t === 'fire'), 'fired through the wall'); }
  const h = w.addUnit('arty', 0, b.x - 36, b.z); h.dep = 1; h.hd = h.tur = Math.PI / 2; let shot = false; for (let i = 0; i < 40 && !shot; i++) { w.events.length = 0; w.tickWeapons(h, t, true); shot = w.events.some((e) => e.t === 'fire'); } assert.ok(shot, 'the howitzer should fire over it');
  w.remove(b); assert.equal(w.sees(a, t), true); const low = w.blds.find((q) => q.type === 'shop'), foe = w.addUnit('rifle', 1, low.x, low.z + 9), up = { kind: 'u', x: low.x, z: low.z - 14, inside: 0 }; assert.equal(w.sees(up, foe), false); const tower = { id: 9e6, kind: 'b', d: { tall: 48 } }; w.ents.set(9e6, tower); assert.equal(w.sees({ ...up, inside: 9e6 }, foe), true);
});
test('helicopters fly round the towers, not through them', () => {
  const w = mk(), b = high(w), u = w.addUnit('heli', 0, b.x - 40, b.z, { alt: 13 }); w.command(0, [u.id], { t: 'move', x: b.x + 40, z: b.z }); let far = 0; for (let i = 0; i < 20 * 25; i++) { w.step(); w.events.length = 0; assert.ok(w.tops[cellOf(u.z) * N + cellOf(u.x)] < 11, 'inside a tower'); far = Math.max(far, u.x - b.x); } assert.ok(far > 34, `got only to ${far}`);
});
test('the computer player takes houses in the city', () => {
  const w = mk({ level: 2 }); w.players.forEach((p) => p.ai || new AI(w, p)); let held = 0; while (w.time < 240) { w.step(); w.events.length = 0; if (w.tick % 100 === 0) held = Math.max(held, w.blds.filter((b) => b.d.slots && b.p >= 0 && b.inside.length).length); } assert.ok(held >= 3, `held ${held}`);
});
test('other maps keep their simple rules', () => { const w = new World({ map: MAPS[0], seed: 1, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' + i, start: i })) }); assert.equal(w.tops, null); assert.ok(!w.blds.some((b) => ['shop', 'flats', 'office', 'high'].includes(b.type))); });
