// Sparks are stretched along the way they fly. The two edges of that small strip have to stand to each other like those of the square it is made
// from: mirrored, the graphics card takes it for a back side and drops it. For months no spark of the game was ever seen, and nothing complained.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
test('a spark shows its front', () => {
  const m = readFileSync(new URL('../src/render/fx.js', import.meta.url), 'utf8').match(/vec2 pp = d \* q\.y \* s \* \([^)]*\) \+ vec2\((-?)d\.([xy]), (-?)d\.([xy])\) \* q\.x \* s/); assert.ok(m, 'the line is not where it was');
  for (const d of [{ x: .6, y: .8 }, { x: -.8, y: .6 }, { x: 0, y: -1 }]) { const ax = (m[1] ? -1 : 1) * d[m[2]], ay = (m[3] ? -1 : 1) * d[m[4]]; assert.ok(ax * d.y - ay * d.x > .99); assert.ok(Math.abs(ax * d.x + ay * d.y) < 1e-9); }
});
