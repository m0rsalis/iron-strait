// A gun that rises is a piece of its own and turns as one, so it cannot bend. (The shader turns what lies past a line across the turret: a tube that crosses the line comes out as a ramp.)
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { setReal } from '../src/render/real.js'; import { rigOf } from '../src/render/battery.js'; import { model } from '../src/render/models.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
const all = [['arty', 0], ['arty', 1], ['dana', 1]];
for (const [t, f] of all) test(`the gun of ${t}${f} is a straight piece that reaches from the shield to the muzzle, and the turret keeps none of it`, () => {
  assert.ok(rigOf(t, f).lift > .3 && !rigOf(t, f).box); const m = model(t, f), g = m.parts.find((p) => p.high), tur = m.parts.find((p) => p.spin === 'tur'); assert.ok(g?.on === 1 && g.spin === 'guns', 'no gun of its own');
  const used = (geo) => { const p = geo.attributes.position.array, o = []; for (const [a, n] of geo.userData.draw || [[0, geo.index.count]]) for (let i = a; i < a + n; i++) { const v = geo.index.array[i] * 3; o.push([p[v], p[v + 1], p[v + 2]]); } return o; }, G = used(g.geo), end = Math.max(...G.map((v) => v[2])) + g.pivot[2];
  assert.ok(G.length > 600, 'corners ' + G.length); assert.ok(Math.abs(end - m.muzzle[2]) < .25, `ends at ${end}, muzzle ${m.muzzle[2]}`); assert.ok(Math.min(...G.map((v) => v[2])) < .1, 'starts inside the shield');
  const [x, y] = m.muzzle, left = used(tur.geo).filter((v) => v[2] > g.pivot[2] + .8 && Math.hypot(v[0] - x, v[1] - g.pivot[1]) < .2); assert.equal(left.length, 0, 'corners of a gun left on the turret');
});
