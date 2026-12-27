import test from 'node:test'; import assert from 'node:assert/strict'; import { share } from '../src/render/shell.js';
const c = (x, t, o = {}) => ({ x, z: 0, t, k: 1, slow: 1, life: 5, w: 18, thin: 0, sh: .74, ...o });
const left = (on, t) => share(on, t).reduce((q, s, i) => q * (1 - on[i].sh * s), 1); // light that still reaches the spot
test('one cloud keeps its whole shadow', () => { assert.deepEqual(share([c(0, 0)], 1), [1]); });
test('ten clouds over one tank are never darker than one', () => { const on = Array.from({ length: 10 }, (_, i) => c(i * .3, i * .05)); for (const t of [.6, 1, 2, 3]) assert.ok(left(on, t) > .25, `${t}: ${left(on, t)}`); });
test('clouds far apart do not take each other’s shadow', () => { assert.deepEqual(share([c(0, 0), c(60, 0)], 1), [1, 1]); });
test('a new blast does not make the shadow of the old one jump', () => { const a = c(0, 0), b = c(0, 1); const s0 = share([a, b], 1)[0], s1 = share([a, b], 1.02)[0]; assert.ok(s0 === 1 && Math.abs(s1 - s0) < .05, `${s0} ${s1}`); assert.ok(share([a, b], 1.5)[0] < .6); });
test('a cloud that has blown away gives the shadow back', () => { assert.equal(share([c(0, 0), c(0, 3.9)], 5.1)[1], 1); });
