// Puffs of dust may be paler or darker than one another, never of another hue
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { pale } from '../src/render/fx.js';
test('a puff keeps its hue whatever its brightness', () => {
  const c = [.6, .5, .4], seen = new Set(); for (let i = 0; i < 50; i++) { const p = pale(c); assert.ok(Math.abs(p[0] / p[1] - 1.2) < 1e-9 && Math.abs(p[2] / p[1] - .8) < 1e-9, 'hue moved: ' + p); seen.add(p[0].toFixed(3)); } assert.ok(seen.size > 10, 'all puffs alike');
});
test('no effect rolls dice for each colour channel on its own', () => {
  const dir = new URL('../src/render/', import.meta.url), bad = /map\(\(?\w+\)? => [^)]*\b(R|Math\.random)\(\)/; assert.match('C0.map((q) => q * (.8 + R() * .3))', bad);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) { const m = readFileSync(new URL(f, dir), 'utf8').match(bad); assert.ok(!m, f + ': ' + m?.[0]); }
});
