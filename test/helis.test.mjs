// The glass of the transport helicopters lies on their skin: seen from outside, nothing of the scan comes through it, and it does not hang in the air.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { fuse, setReal } from '../src/render/real.js'; import { feel } from '../src/render/feel.js'; import { model } from '../src/render/models.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
test('windows of the transport helicopters: no skin through the glass, none in the air, on every side', () => {
  for (const f of [0, 1]) {
    const F = feel(fuse([{ n: 'lift' + f }], null)), g = model('lift', f).parts[0].geo, P = g.attributes.position.array, K = g.attributes.aMat, I = g.index.array, seen = { left: 0, right: 0, front: 0 }, bad = []; let hole = 0;
    for (let i = 0; i < I.length; i += 3) { if (Math.round(K.getW(I[i])) !== 3) continue; const v = [0, 1, 2].map((k) => [0, 1, 2].map((e) => P[I[i + k] * 3 + e])), c = [0, 1, 2].map((e) => (v[0][e] + v[1][e] + v[2][e]) / 3), u = v[1].map((q, e) => q - v[0][e]), w = v[2].map((q, e) => q - v[0][e]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-6) continue;
      const s = Math.sign(c[0]), side = Math.abs(n[0] / l) > .8, gap = side ? Math.abs(c[0]) - s * F.side(s, c[1], c[2]) : Math.abs(n[2] / l) > .8 ? c[2] - F.front(c[0], c[1]) : n[1] / l > .8 ? c[1] - F.top(c[0], c[2]) : NaN; seen[side ? s > 0 ? 'left' : 'right' : 'front']++; if (Number.isNaN(gap)) continue; if (gap > 1) { hole++; continue; } /* the scan itself is open there */ if (gap < 0 || gap > .09) bad.push(c.map((q) => +q.toFixed(2)).join() + ' ' + gap.toFixed(3)); }
    assert.ok(Math.min(...Object.values(seen)) > 60, `lift${f}: ${JSON.stringify(seen)}`); assert.ok(hole < 12, `lift${f}: ${hole} over holes`); assert.deepEqual(bad.slice(0, 6), [], `lift${f}: ${bad.length} pieces of glass`);
  }
});
