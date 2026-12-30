// A match can begin however long somebody has sat in the menu. Behind the menu one scene follows another, and what that leaves in the game must not
// stand in the way of stop(), with which every match begins. (Once the count of black pictures was called `held`, like the function that stop() calls.)
import test from 'node:test'; import assert from 'node:assert/strict'; import { registerHooks } from 'node:module';
registerHooks({ load: (u, c, next) => (/\.(css|webp|png|json|glb)(\?|$)/.test(u) && !u.includes('node_modules') && !u.endsWith('.json') ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(u, c)) });
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : any()), set: () => true, apply: () => any(), construct: () => any(), has: () => true });
for (const k of ['document', 'localStorage', 'sessionStorage', 'location', 'Image', 'matchMedia']) if (!(k in globalThis) || k.endsWith('Storage')) Object.defineProperty(globalThis, k, { value: any(), configurable: true, writable: true });
Object.assign(globalThis, { window: globalThis, innerWidth: 1512, innerHeight: 860, addEventListener() {}, requestAnimationFrame() {} });
const { Game } = await import('../src/game.js');

test('a match begins after the menu has changed its scene', () => {
  const g = Object.create(Game.prototype), v = { x: 0, y: 0, z: 0 }; let cuts = 0; Object.assign(g, { audio: { quiet() {} }, cut: {}, stage: { view: v, o: {}, over: true, next() { cuts++; this.over = false; }, step: () => 0 }, eng: { pw: 1512, rx: 0, ry: 0, r: { domElement: { style: {} } }, plate: { ready: () => true }, look2() {}, fresh() {}, render() {} } });
  for (let i = 0; i < 120; i++) g.roll(1 / 60); assert.equal(cuts, 1, 'the scene did not change, so nothing was tested'); assert.equal(g.black, undefined, 'the screen stayed black'); g.stop(); assert.equal(g.starting, false);
});
