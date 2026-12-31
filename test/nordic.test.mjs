// The Nordic side stands in the western one's place when the address says so, which must be there before the first import
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
globalThis.location = { search: '?nordic' };
const { setReal } = await import('../src/render/real.js'), { model } = await import('../src/render/models.js'), { WHEELS, places } = await import('../src/render/tyres.js'), { wrongWheels } = await import('./roundwheels.mjs');
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
test('the Nordic lorries, the launchers and the jeep have all their wheels, round and on the ground', () => {
  const ON = { truck: ['sba111'], mlay: ['sbaplough', 'ffv'], scud: ['sbat'], mlrs: ['rm70'], jeep: ['tgb11'] };
  assert.deepEqual(Object.entries(ON).flatMap(([t, l]) => wrongWheels(t, model(t, 0).parts[0].geo, l.flatMap((n) => places(n)), l.reduce((s, n) => s + WHEELS[n].front.length * 2, 0))), []);
});
