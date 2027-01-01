// What the ground is painted with: the slow noise behind every patch must not repeat, and the grass has to know where the ground has snow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/render/terrain.js', import.meta.url), 'utf8'), glsl = readFileSync(new URL('../src/render/globals.js', import.meta.url), 'utf8');
const plain = (t) => t.match(/texture2D\(uNoise, (?:P|gp) \* \.0(?:11|61)\)/g) || [];
test('the two slow noises of the ground are never read as they are: that picture comes back every 16 and 91 metres', () => {
  assert.equal(plain('vec4 nf = texture2D(uNoise, P * .061);').length, 1, 'the search itself finds such a place'); assert.deepEqual(plain(src), []);
});
test('ground and grass read the same noise at the same scale', () => {
  const of = (v) => [...src.matchAll(new RegExp(`freeNoise\\(${v} \\* (\\.\\d+)`, 'g'))].map((m) => m[1]); assert.deepEqual(of('P'), ['.011', '.061']); assert.deepEqual(of('gp'), of('P'));
  for (const v of ['P * .27 + nf.ab', 'gp * .27 + n2.ab']) assert.ok(src.includes(v), v);
});
test('there is one rule for where thin snow lies, and both ask it', () => {
  assert.equal((glsl.match(/float lies\(/g) || []).length, 1); assert.equal((src.match(/float lies\(/g) || []).length, 0); assert.ok(src.includes('lies(P, nz, nf, nd,')); assert.ok(src.includes('lies(gp, n1, n2, n3,')); assert.equal(src.split('${SNOW_GLSL}').length - 1, 2);
});
