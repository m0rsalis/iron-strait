import test from 'node:test'; import assert from 'node:assert/strict'; import { WEAPONS } from '../src/sim/data.js'; import { BY, plumeOf } from '../src/render/missile.js'; import { ROCKET } from '../src/render/entities.js';
const flying = Object.keys(WEAPONS).filter((w) => WEAPONS[w].p === 'missile' || ROCKET.has(w));
test('every missile and rocket in the rules has its own smoke and flame', () => { assert.ok(flying.length > 10, flying.join()); assert.deepEqual(flying.filter((w) => !BY[w]), []); });
test('bigger missiles leave more behind', () => { for (const k of ['w', 'a', 't', 'f', 'blast']) assert.ok(plumeOf('at')[k] < plumeOf('sam')[k] && plumeOf('sam')[k] < plumeOf('ssm')[k], k); });
test('fired from an aircraft: nothing is kicked up from the ground', () => { for (const w of ['aam', 'agm', 'as30', 'heli', 'sneb']) assert.equal(plumeOf(w).blast, 0, w); });
