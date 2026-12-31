// How the game gives up pixels when it gets slow: in two steps, never more, and only after a lasting drop.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
// Game itself needs a browser, so its method is taken out of the file as it stands
const src = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8').split('\n').find((l) => l.startsWith('  adapt(dt)')), adapt = new Function('return ({' + src.trim().replace(/,?$/, '') + '}).adapt')();
globalThis.document = { hasFocus: () => true };
const run = (fps, s) => { const g = { age: 10, slow: 0, opt: { res: 'full' }, eng: { two: true, fps: 60, n: 0, resize() { this.n++; if (this.plain) this.two = false; } } }; for (let i = 0; i < s * 20; i++) { g.eng.fps = fps(i / 20, g.eng); adapt.call(g, .05); } return g.eng; };
test('a game that keeps its pace keeps its pixels, and so does one that stumbles for a second', () => { assert.equal(run(() => 60, 30).n, 0); assert.equal(run((t) => t % 10 < 1.5 ? 40 : 60, 60).n, 0); });
test('a lasting drop costs one step, and if that was enough no more', () => { const e = run((t, e) => e.less ? 59 : 52, 30); assert.ok(e.less); assert.ok(!e.plain); assert.equal(e.n, 1); });
test('if it was not enough the picture has the pixels of the screen', () => { const e = run(() => 52, 30); assert.ok(e.plain); assert.equal(e.n, 2); });
test('a very slow game does not try the middle first', () => { const e = run(() => 38, 30); assert.ok(e.plain); assert.equal(e.n, 1); });
