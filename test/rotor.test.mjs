// The rotors of helicopters: no picture rate at which they seem to stand still or to turn backwards, and they come to rest on the ground.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { turn, trace, smear, FULL, TAIL, SOLID } from '../src/render/rotor.js'; import { UNITS, mayHave } from '../src/sim/data.js'; import { setReal } from '../src/render/real.js'; import { model } from '../src/render/models.js';
const P = new URL('../public/models/', import.meta.url), J = (n) => JSON.parse(readFileSync(new URL(n + '.json', P))), B = (n) => { const b = readFileSync(new URL(n + '.bin', P)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
setReal(J('real').models, B('real'), J('hero').models, B('hero'), 0, J('bld').models, B('bld'), 0, 0);
test('one picture is never more than half a gap away from the last, unless the blades have become an even disc', () => {
  let discs = 0; for (const n of [2, 3, 4, 5]) for (const dt of [1 / 120, 1 / 60, 1 / 50, 1 / 30, 1 / 20, 1 / 15]) for (let v = 0; v <= FULL * TAIL; v += .5) { const gap = Math.PI * 2 / n, t = trace(v, n, dt); assert.ok(t <= gap + 1e-9); if (v * dt >= gap * .5) { discs++; assert.ok(gap - t < 1e-9, `${n} blades, ${v} rad/s, ${dt}`); assert.equal(smear(v), 1); } } assert.ok(discs > 50);
});
test('it idles on the ground, stops after a while and starts again', () => {
  const s = {}, run = (landed, sec) => { for (let i = 0; i < sec * 60; i++) turn(s, landed, 1 / 60); return s.rv; }; assert.ok(run(false, 1) > .99); assert.ok(Math.abs(run(true, 3.9) - .5) < .1); assert.ok(run(true, 3) < .3); assert.equal(run(true, 15), 0); const a = s.ra; run(true, 1); assert.equal(s.ra, a); assert.ok(run(false, 2) > .98); assert.equal(turn({}, true, .016).rv, 0);
  const o = { }; turn(o, false, 1 / 60); let last = 1; for (let i = 0; i < 900; i++) { turn(o, true, 1 / 60); assert.ok(o.rv <= last && last - o.rv < .02); last = o.rv; }
});
test('every helicopter has a main and a tail rotor, level and evenly spaced', () => {
  const seen = []; for (let f = 0; f < 8; f++) for (const t in UNITS) { if (!UNITS[t].alt || UNITS[t].role || t === 'harrier' || !mayHave(UNITS[t], { faction: f & 1, nat: f >> 1 })) continue; const m = model(t, f); seen.push(t);
    for (const spin of ['rotor', 'tail']) { const l = m.parts.filter((p) => p.spin === spin), hub = l.find((p) => p.disc), b = l.find((p) => p.blade); assert.ok(hub && b && l.length === 2, `${t}${f} ${spin}: ${l.length}`); const { n, R } = hub.disc, a = b.geo.attributes.position.array, far = new Set(); let max = 0, lo = 9, hi = -9;
      for (let i = 0; i < a.length; i += 3) { const [x, y, z] = spin === 'rotor' ? [a[i], a[i + 1], a[i + 2]] : [a[i + 1], a[i], a[i + 2]], q = Math.hypot(x, z); max = Math.max(max, q); lo = Math.min(lo, y); hi = Math.max(hi, y); if (q > R * .9) far.add(Math.round((Math.atan2(x, z) / (Math.PI * 2) * n + n) * 8) % (n * 8) >> 3); }
      assert.ok(Math.abs(max - R) < R * .06, `${t}${f} ${spin}: ${max.toFixed(2)} of ${R}`); assert.ok(hi - lo < R * .12, `${t}${f} ${spin} is tilted: ${(hi - lo).toFixed(2)}`); assert.equal(far.size, n, `${t}${f} ${spin}`); } } assert.ok(new Set(seen).size >= 3, String(seen));
});
