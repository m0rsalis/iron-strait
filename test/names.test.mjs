// A class or object with two methods of the same name silently keeps only the last one. That once left every trench flat on the grass.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : /\.m?js$/.test(e.name) ? [path.join(d, e.name)] : []);
export const doubled = (text) => { const out = []; let seen = new Map(), n = 0; for (const l of text.split('\n')) { if (/^\S/.test(l)) seen = new Map(); /* a new block starts */ const m = /^  (?:static )?(?:async )?(get |set )?([A-Za-z_$][\w$]*)\(.*\{/.exec(l); if (!m || ['if', 'for', 'while', 'switch', 'catch', 'return'].includes(m[2])) continue; n++; const k = (m[1] || '') + m[2]; if (seen.has(k)) out.push(k); seen.set(k, 1); } return { out, n }; };
test('no class has two methods of the same name', () => {
  assert.deepEqual(doubled('class A {\n  work(a) { }\n  other() { }\n  work(b = f(1)) { }\n  get x() { }\n  set x(v) { }\n}\nclass B {\n  work() { }\n}').out, ['work'], 'the search itself'); let n = 0;
  for (const f of ['src', 'server', 'accounts'].flatMap(files)) { const r = doubled(fs.readFileSync(f, 'utf8')); n += r.n; assert.deepEqual(r.out, [], f); } assert.ok(n > 500, `only ${n} methods looked at`);
});
