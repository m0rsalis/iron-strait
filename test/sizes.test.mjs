// The vehicles have the proportions of the real ones. The eye forgives a hull that is a quarter too wide for its length as long as nothing stands beside it, a measure does not.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { SIZES, MAY } from '../tools/models/sizes.mjs';
const dir = process.env.MODELS || new URL('../public/models/', import.meta.url).pathname, all = {};
for (const f of ['hero', 'hero_n']) { let j, b; try { j = JSON.parse(readFileSync(dir + f + '.json')); b = readFileSync(dir + f + '.bin'); } catch { continue; } for (const n in j.models) all[n] = [j.models[n], b]; }
// how far a part reaches along an axis, without the last thousandth of its points: an aerial is no length
function reach(name, axis) {
  const [m, b] = all[name], g = m.parts.hull[0], p = new Uint16Array(b.buffer.slice(b.byteOffset + g.p, b.byteOffset + g.p + g.nv * 6)), v = []; for (let i = axis; i < p.length; i += 3) v.push(p[i]);
  v.sort((a, c) => a - c); const at = (q) => v[Math.round((v.length - 1) * q)], sc = Array.isArray(g.sc) ? g.sc[axis] : g.sc; return (at(.999) - at(.001)) * sc;
}
const named = (k) => all[k] ? k : Object.keys(all).find((n) => n.startsWith(k));
test('every vehicle is as long and as wide as the real one', () => {
  const bad = []; let n = 0;
  for (const k in SIZES) {
    const [L, W, name] = SIZES[k], m = named(k); if (!m) { if (process.env.MODELS) continue; bad.push(`${k} ${name}: no such model`); continue; } n++;
    const [dl, dw] = MAY[k] || [.065, .065], l = reach(m, 2), w = reach(m, 0);
    if (Math.abs(l / L - 1) > dl) bad.push(`${name}: ${l.toFixed(2)} m long, the real one ${L}`);
    if (Math.abs(w / W - 1) > dw) bad.push(`${name}: ${w.toFixed(2)} m wide, the real one ${W}`);
  }
  assert.ok(n >= 20, `only ${n} vehicles measured`); assert.deepEqual(bad, []);
});
