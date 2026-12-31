// The airfield and the heliport build side by side, artillery shows how far it shoots, and soldiers last long enough to be watched.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World, lineOf, tabOf, cellOf } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { UNITS, WEAPONS } from '../src/sim/data.js'; import { exec } from '../src/sim/cmd.js'; import { freeze, thaw } from '../src/sim/save.js'; import { Input } from '../src/ui/input.js'; import { AI } from '../src/sim/ai.js';
const place = (w, P, t, r = 60) => { const s = P.start, X = cellOf(s.x), Z = cellOf(s.z); for (let R = 4; R < r; R++) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) for (let f = 0; f < (t === 'runway' ? 2 : t === 'hangar' ? 4 : 1); f++) if (Math.max(Math.abs(i), Math.abs(j)) === R && w.canPlace(P.id, t, X + i, Z + j, f)) { const b = w.addBuilding(t, P.id, X + i, Z + j, true, f); if (t !== 'runway' || room(w, P, b)) return b; w.remove(b); } return null; };
const room = (w, P, r) => { const l = []; for (const q of AI.prototype.beside(r.cx, r.cz, r.face || 0, 1)) if (l.length < 2 && w.canPlace(P.id, 'hangar', ...q)) l.push(w.addBuilding('hangar', P.id, q[0], q[1], true, q[2])); l.forEach((b) => w.remove(b)); return l.length > 1; };
const mk = () => { const w = new World({ map: MAPS[5], seed: 1, credits: 90000, arrive: false, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, name: 'p' + i })) }), P = w.players[0]; for (const t of ['airport', 'runway', 'hangar', 'power', 'power', 'power', 'barracks', 'factory', 'depot', 'radar', 'airfield', 'tech']) assert.ok(place(w, P, t), 'no room for ' + t); w.step(); return w; };
const run = (w, s) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; } }, prog = (w, t) => w.players[0].q[lineOf(t)].find((i) => i.type === t)?.t;
test('a helicopter and a plane are built at the same time, under one tab', () => {
  const w = mk(), p = w.players[0]; assert.equal(tabOf('heli'), tabOf('fighter')); assert.ok(w.startProd(0, 'heli'), 'helicopter ordered'); assert.ok(w.startProd(0, 'fighter'), 'plane ordered'); run(w, 4);
  assert.ok(prog(w, 'heli') > 0 && prog(w, 'fighter') > 0, `${prog(w, 'heli')} and ${prog(w, 'fighter')}`); const spent = 90000 - p.credits; run(w, 60); assert.ok(w.units.some((u) => u.p === 0 && u.type === 'heli') && w.units.some((u) => u.p === 0 && u.type === 'fighter'), 'both delivered'); assert.ok(spent > 0);
});
test('stopping one of the two leaves the other alone', () => {
  const w = mk(), p = w.players[0]; w.startProd(0, 'heli'); w.startProd(0, 'fighter'); run(w, 2); assert.ok(exec(w, 0, ['hold', 'fighter', true])); const a = prog(w, 'fighter'), b = prog(w, 'heli'); run(w, 2); assert.equal(prog(w, 'fighter'), a); assert.ok(prog(w, 'heli') > b); assert.ok(w.cancelProd(0, 'fighter')); assert.equal(p.q.jet.length, 0); assert.equal(p.q.air.length, 1);
});
test('a game saved while planes still waited behind the helicopters goes on with both', () => {
  const w = mk(), p = w.players[0]; w.startProd(0, 'heli'); w.startProd(0, 'fighter'); p.q.air.push(...p.q.jet); delete p.q.jet; const n = thaw(freeze(w), true), q = n.players[0].q; assert.deepEqual([q.air.map((i) => i.type), q.jet.map((i) => i.type)], [['heli'], ['fighter']]);
});
test('dug in artillery draws the circle it can reach, and the one that is too close', () => {
  const w = mk(), s = w.players[0].start, u = w.addUnit('arty', 0, s.x + 20, s.z), k = w.addUnit('tank', 0, s.x + 26, s.z), g = WEAPONS[u.d.w[0]]; const rings = (l) => { const r = []; Input.prototype.battery.call({ g: { world: w, eng: { ring: (x, z, rad, c, a) => r.push([rad, a]), ents: { state: (o) => o } } }, mine: () => l }); return r; };
  const far = rings([u]); assert.equal(far[0][0], w.range(u, g)); assert.deepEqual(rings([u, k]), [], 'on the move among tanks it says nothing'); u.dep = 1; const up = rings([u, k]); assert.equal(up[0][0], w.range(u, g)); assert.ok(up[0][1] > far[0][1], 'stronger once it has dug in'); assert.equal(up.length, g.min ? 2 : 1); if (g.min) assert.equal(up[1][0], g.min); assert.deepEqual(rings([k]), []);
});
test('a howitzer reaches further than anything that drives up to it, and every squad outlives a tank shell', () => {
  const far = ['tank', 'heavy', 'td', 'ifv'].flatMap((t) => UNITS[t].w.map((x) => WEAPONS[x].range)), top = Math.max(...far); assert.ok(top > 20 && WEAPONS.how.range > top * 2, `${WEAPONS.how.range} against ${top}`);
  const w = mk(), s = w.freeNear(0, 0, 'tank'); /* far from the tanks of the base */ const a = w.addSquad('rifle', 0, s.x, s.z), b = w.addSquad('rifle', 1, s.x, s.z + 16); let t = 0; while (t < 90 && a.some((u) => u.hp > 0) && b.some((u) => u.hp > 0)) { run(w, 1); t++; } /* quick, but long enough to send them into cover */ assert.ok(t >= 8, `two squads in the open were done after ${t} seconds`);
});
