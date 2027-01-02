// The paint of vehicles and soldiers is cut down to the kinds of surface they have (fold in kit.js). Whatever falls away must be what no pixel of theirs would have done.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { fold, SETS, MEN, setOf } from '../src/render/kit.js';
const src = readFileSync(new URL('../src/render/kit.js', import.meta.url), 'utf8');
// every question about the kind F that the paint asks, and its answer for one kind
const asks = [...new Set([...src.matchAll(/\bF (?:==|!=|<|>) (?:\d+\.\d*|\d*\.\d+)(?: && F (?:==|!=|<|>) (?:\d+\.\d*|\d*\.\d+))?/g)].map((m) => m[0]))];
const say = (q, F) => Function('F', 'step', 'return +(' + q + ')')(F, (a, b) => b >= a ? 1 : 0);
test('a paint cut down to some kinds answers for each of them like the whole one', () => {
  assert.ok(asks.length > 12, asks.length + ' questions found'); let cut = 0;
  for (const has of SETS) for (const q of [...asks, 'step(F, 4.5)', 'step(8.5, F)']) { const t = fold(q, has); if (!/F/.test(t)) cut++; for (const f of has) assert.equal(say(t, f), say(q, f), `${q} became ${t} for kind ${f} of ${has}`); }
  assert.ok(cut > 50, cut + ' answered beforehand');
});
test('a shape gets the smallest paint that has all its kinds', () => {
  const geo = (...k) => ({ userData: {}, attributes: { aMat: { count: k.length, getW: (i) => k[i] } } });
  assert.deepEqual(SETS[setOf(geo(9, 9))], [9]); assert.deepEqual(SETS[setOf(geo(9, 0))], [0, 9]); assert.deepEqual(SETS[setOf(geo(1))], [0, 1]); assert.equal(SETS[setOf(geo(2, 9))], MEN); assert.equal(setOf(geo(4, 5, 9)), SETS.length - 1); assert.equal(setOf(geo(0, 7)), -1, 'scanned surfaces have the whole paint');
});
