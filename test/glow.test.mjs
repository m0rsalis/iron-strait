// The glow round lamps: it may only leave out what cannot be seen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const air = readFileSync(new URL('../src/render/air.js', import.meta.url), 'utf8');

// the same sums as in the shader: where a line of sight from `o` along `r` (length 1) passes through the beam of a lamp at 0 that shines along `d`
function inBeam(o, r, d, w, R) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], b = dot(o, r), D2 = dot(o, o) - b * b; if (D2 > R * R) return null; const h = Math.sqrt(R * R - D2); let t0 = -b - h, t1 = -b + h;
  const c2 = w * w, m = dot(r, d), n = dot(o, d), A = m * m - c2, B = n * m - c2 * b, C = n * n - c2 * dot(o, o);
  if (A < -1e-3) { let q = B * B - A * C; if (q <= 0) return null; q = Math.sqrt(q); const u0 = (-B + q) / A, u1 = (-B - q) / A; if (n + m * (u0 + u1) * .5 <= 0) return null; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); }
  return t1 > t0 ? [t0, t1] : null;
}
test('the piece of a line of sight that is worked out holds every lit point of a headlight beam', () => {
  let s = 7, lit = 0, left = 0; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647 * 2 - 1, unit = () => { const v = [rnd(), rnd(), rnd()], l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  for (let i = 0; i < 4000; i++) {
    const d = unit(), r = unit(), o = [rnd() * 30, rnd() * 30, rnd() * 30], w = .915, R = 31, p = inBeam(o, r, d, w, R);
    for (let t = -70; t < 70; t += .5) { const x = o.map((v, k) => v + r[k] * t), l = Math.hypot(...x); if (l > R || l < .01) continue; if ((x[0] * d[0] + x[1] * d[1] + x[2] * d[2]) / l > w + 1e-6) { lit++; assert.ok(p && t >= p[0] - 1e-6 && t <= p[1] + 1e-6, `lit point left out: ${i} ${t}`); } else if (!p) left++; }
  }
  assert.ok(lit > 2000 && left > 2000, 'both lit and dark points were tried');
});
test('the shader uses these sums', () => {
  for (const part of ['A = m * m - c2, B = n * m - c2 * b, C = n * n - c2 * dot(oc, oc)', 'if (n + m * (u0 + u1) * .5 <= 0.) discard;', 't0 = max(t0, u0); t1 = min(t1, u1);']) assert.ok(air.includes(part), part);
});
