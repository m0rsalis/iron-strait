// The packed models may hold nothing that is never drawn.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
for (const f of ['hero', 'bld', 'real']) test(`${f}.bin: every corner is drawn and every index has a corner`, () => {
  const J = JSON.parse(readFileSync(new URL(`../public/models/${f}.json`, import.meta.url))), B = readFileSync(new URL(`../public/models/${f}.bin`, import.meta.url)); let n = 0;
  for (const [name, m] of Object.entries(J.models)) for (const [part, l] of Object.entries(m.parts)) for (const e of l) { const T = e.w === 2 ? Uint16Array : Uint32Array, get = (o, k) => new T(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + k * e.w)), used = new Set(get(e.i, e.ni)), eye = used.size; for (const v of get(e.s, e.ns)) used.add(v); let top = 0; for (const v of used) top = Math.max(top, v); n++;
    assert.ok(eye > 0 && e.ni % 3 === 0 && e.ns % 3 === 0, `${name} ${part} is empty or broken`); assert.equal(top, e.nv - 1, `${name} ${part} points past its corners`); assert.equal(used.size, e.nv, `${name} ${part} carries corners nobody uses`); }
  assert.ok(n > 0); });
