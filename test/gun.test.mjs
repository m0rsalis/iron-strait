// A gun that rises is a piece of its own and turns as one, so it cannot bend. (The shader turns what lies past a line across the turret: a tube that crosses the line comes out as a ramp.)
import { allModels } from './models.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { rigOf, stand } from '../src/render/battery.js'; import { build } from '../src/sim/match.js'; import { exec } from '../src/sim/cmd.js'; import { model } from '../src/render/models.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
allModels();
const all = [['arty', 0], ['arty', 1], ['dana', 1]];
for (const [t, f] of all) test(`the gun of ${t}${f} is a straight piece that reaches from the shield to the muzzle, and the turret keeps none of it`, () => {
  assert.ok(rigOf(t, f).lift > .3 && !rigOf(t, f).box); const m = model(t, f), g = m.parts.find((p) => p.high), tur = m.parts.find((p) => p.spin === 'tur'); assert.ok(g?.on === 1 && g.spin === 'guns', 'no gun of its own');
  const used = (geo) => { const p = geo.attributes.position.array, o = []; for (const [a, n] of geo.userData.draw || [[0, geo.index.count]]) for (let i = a; i < a + n; i++) { const v = geo.index.array[i] * 3; o.push([p[v], p[v + 1], p[v + 2]]); } return o; }, G = used(g.geo), end = Math.max(...G.map((v) => v[2])) + g.pivot[2];
  assert.ok(G.length > 600, 'corners ' + G.length); assert.ok(Math.abs(end - m.muzzle[2]) < .25, `ends at ${end}, muzzle ${m.muzzle[2]}`); assert.ok(Math.min(...G.map((v) => v[2])) < .1, 'starts inside the shield');
  const [x, y] = m.muzzle, left = used(tur.geo).filter((v) => v[2] > g.pivot[2] + .8 && Math.hypot(v[0] - x, v[1] - g.pivot[1]) < .2); assert.equal(left.length, 0, 'corners of a gun left on the turret');
});

// The M901 drives with its launcher folded down. Whatever the order, it has to stand when the first missile leaves, and it has to be down on a long drive.
test('the M901 folds its launcher down for the road and has it up before it shoots', () => {
    for (const [how, type] of [['attack', 'tank'], ['amove', 'ifv']]) for (const seed of [1, 2, 3]) {
      const w = build({ map: 5, seed, credits: 9000, players: [0, 1].map((i) => ({ faction: i, nat: 0, color: i, level: null, team: i, name: 'P' + i, start: i })) }); for (const u of w.units.slice()) w.remove(u);
      const a = w.freeNear(33, -118, 'td'), c = w.freeNear(33, -10, type), u = w.addUnit('td', 0, a.x, a.z), q = w.addUnit(type, 1, c.x, c.z); q.hp = q.mhp = 1e5; exec(w, 0, ['order', [u.id], how === 'attack' ? { t: 'attack', id: q.id } : { t: 'amove', x: 33, z: -10 }]);
      let v, low = 1, at = null; for (let i = 0; i < 800 && at === null; i++) { w.step(); v = stand(w, u, v, .05); low = Math.min(low, v); if (w.events.some((e) => e.t === 'fire' && e.e === u)) at = v; w.events.length = 0; }
      assert.ok(low === 0, `${how}: never folded, lowest ${low}`); assert.ok(at > .97, `${how}: fired with the launcher at ${at}`); }
});
