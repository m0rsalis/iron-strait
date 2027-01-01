// The vehicles have the proportions of the real ones. The eye forgives a hull that is a quarter too wide for its length as long as nothing stands beside it, a measure does not.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { SIZES, MAY } from '../tools/models/sizes.mjs';
const dir = process.env.MODELS || new URL('../public/models/', import.meta.url).pathname, all = {};
for (const f of ['hero', 'hero_n']) { let j, b; try { j = JSON.parse(readFileSync(dir + f + '.json')); b = readFileSync(dir + f + '.bin'); } catch { continue; } for (const n in j.models) all[n] = [j.models[n], b]; }
// how far a part reaches along an axis, without the last thousandth of its points: an aerial is no length
// whole: with all its parts, as a launcher is measured with its missile on it
const ON = { tos: 'tank1' }; // what stands on the hull of another vehicle is measured with that hull
function reach(name, axis, whole) {
  const lo = [], hi = [];
  for (const [m, b] of [all[name], ...(ON[name] && all[ON[name]] ? [all[ON[name]]] : [])]) for (const [g] of whole ? Object.values(m.parts) : [m.parts.hull]) { const p = new Uint16Array(b.buffer.slice(b.byteOffset + g.p, b.byteOffset + g.p + g.nv * 6)), v = []; for (let i = axis; i < p.length; i += 3) v.push(p[i]); v.sort((a, c) => a - c); const sc = Array.isArray(g.sc) ? g.sc[axis] : g.sc, at = (q) => v[Math.round((v.length - 1) * q)] * sc + g.lo[axis]; lo.push(at(.001)); hi.push(at(.999)); }
  return Math.max(...hi) - Math.min(...lo);
}
const named = (k) => all[k] ? k : Object.keys(all).find((n) => n.startsWith(k));
test('every vehicle is as long and as wide as the real one', () => {
  const bad = []; let n = 0;
  for (const k in SIZES) {
    const [L, W, name, , whole] = SIZES[k], m = named(k); if (!m) { if (process.env.MODELS) continue; bad.push(`${k} ${name}: no such model`); continue; } n++;
    const [dl, dw] = MAY[k] || [.065, .065], l = reach(m, 2, whole), w = reach(m, 0);
    if (Math.abs(l / L - 1) > dl) bad.push(`${name}: ${l.toFixed(2)} m long, the real one ${L}`);
    if (Math.abs(w / W - 1) > dw) bad.push(`${name}: ${w.toFixed(2)} m wide, the real one ${W}`);
  }
  assert.ok(n >= 20, `only ${n} vehicles measured`); assert.deepEqual(bad, []);
});
