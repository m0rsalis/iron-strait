// Every sound the code can ask for has a file. A missing one is only a quiet warning in the browser, so it is caught here.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { POWERS } from '../src/sim/data.js';
const DIR = new URL('../public/audio/', import.meta.url), has = (f) => fs.existsSync(new URL(f + '.m4a', DIR)), src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const audio = src('audio/audio.js'), code = ['game.js', 'ui/hud.js', 'ui/input.js', 'audio/audio.js'].map(src).join('\n'), lines = JSON.parse(fs.readFileSync(new URL('v/lines.json', DIR)));

test('every announcement is spoken on both sides', () => {
  const keys = new Set(); for (const m of code.matchAll(/\.say\(([^;]*?)\)(?=[;,)\s}])/g)) for (const q of m[1].matchAll(/'([a-z]+)'/g)) keys.add(q[1]); for (const c of ['inf', 'veh', 'air', 'b', 'd']) keys.delete(c); for (const k in POWERS) keys.add(POWERS[k].say || k);
  assert.ok(keys.size > 24, 'only found ' + [...keys]); for (const k of keys) for (const f of [0, 1]) assert.ok(has(`v/${k}_${f}`), `${k} for side ${f}`);
});
test('units have as many lines as lines.json promises', () => {
  const files = fs.readdirSync(new URL('v/', DIR)); for (const c of 'ivgate') for (const k of 'sma') { if (k === 'a' && 'te'.includes(c)) continue; const n = lines[`${c}_${k}`]; assert.ok(n >= 3, `${c}_${k} has ${n}`); for (let i = 1; i <= n; i++) for (const f of [0, 1]) assert.ok(files.includes(`${c}_${k}${i}_${f}.m4a`), `${c}_${k}${i}_${f}`); }
});
test('every loop and engine sound has a file', () => {
  const loops = [...audio.match(/const LOOPS = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map((m) => m[1]), revs = [...new Set([...audio.matchAll(/'(rev_\w+)'/g)].map((m) => m[1]))]; assert.ok(loops.length > 20 && revs.length >= 6); for (const n of [...loops, ...revs]) assert.ok(has(n), n);
});
