// The training. A player made of orders goes through all of it: whatever a step asks for can be done, and is not done before.
import test from 'node:test'; import assert from 'node:assert/strict';
import { build } from '../src/sim/match.js'; import { exec } from '../src/sim/cmd.js'; import { defOf, cellOf, cellPos } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { training, Lesson, STEPS } from '../src/school.js';
const begin = () => { const cfg = training(), w = build(cfg), me = w.players[0], eye = { cam: { ...me.start }, sel: [] }, L = new Lesson(w, me, () => eye); return { w, me, eye, L }; };
// what a player does in each step, once and then every five seconds
const near = (w, pid, t, s) => { const d = defOf(t); let b = null, bd = 1e9; for (let z = 0; z < w.map.N; z++) for (let x = 0; x < w.map.N; x++) { const r = Math.hypot(cellPos(x) + d.w * 2 - s.x, cellPos(z) + d.h * 2 - s.z); if (r < bd && w.canPlace(pid, t, x, z)) { bd = r; b = [x, z]; } } return b; };
const raise = (g, t, s) => { const it = g.me.q.s[0]; if (!it) exec(g.w, 0, ['make', t, 1]); else if (it.done) { const c = near(g.w, 0, t, s); assert.ok(c, 'a place for ' + t); exec(g.w, 0, ['place', t, ...c]); } };
const go = (g, l, o) => exec(g.w, 0, ['order', l.map((u) => u.id), o]);
const DO = [
  (g) => { g.eye.cam = { x: g.L.house.x, z: g.L.house.z }; }, (g) => { g.eye.sel = [g.L.men()[0]]; }, (g) => go(g, g.L.men().slice(0, 6), { t: 'move', x: g.L.spot.x, z: g.L.spot.z }), (g) => go(g, g.L.men().slice(0, 6), { t: 'enter', id: g.L.house.id }),
  (g, n) => { if (!n) go(g, g.L.mine('tank').slice(0, 1), { t: 'move', x: g.L.spot.x, z: g.L.spot.z, a: g.L.aim }); }, () => {}, (g) => raise(g, 'power', g.me.start), (g) => raise(g, 'depot', g.L.dump), (g) => raise(g, 'barracks', g.me.start),
  (g, n) => { if (!n) exec(g.w, 0, ['make', 'rifle', 1]); }, (g) => go(g, g.L.men().filter((u) => !u.inside), { t: 'move', x: g.L.point.x, z: g.L.point.z }), (g, n) => { if (n % 6 === 0) go(g, g.w.units.filter((u) => u.p === 0 && !u.inside && u.d.w.length), { t: 'amove', x: g.L.post.x, z: g.L.post.z }); },
];
test('every step can be done, in its turn, and the last one wins the match', { timeout: 240000 }, () => {
  const g = begin(); assert.equal(DO.length, STEPS.length); const took = [];
  for (let i = 0; i < STEPS.length; i++) {
    assert.equal(g.L.i, i); assert.ok(g.L.now() < 1, `"${STEPS[i].title}" is done before anybody has done anything`); const t0 = g.w.time; let n = 0;
    for (let k = 0; k < 20 * 60; k++) { g.w.step(); g.w.events.length = 0; } // a minute of nothing finishes no step, except the fight, which comes by itself
    if (STEPS[i].title !== 'Fight') assert.ok(g.L.now() < 1, `"${STEPS[i].title}" does itself`);
    while (g.L.i === i) { DO[i](g, n++); for (let k = 0; k < 100 && !g.L.tick(); k++) { g.w.step(); g.w.events.length = 0; } assert.ok(g.L.i > i || g.w.time - t0 < 420, g.L.i > i || `"${STEPS[i].title}" takes for ever, at ${g.L.now().toFixed(2)}`); } took.push(Math.round(g.w.time - t0 - 60));
  }
  assert.ok(g.L.over); for (let k = 0; k < 40; k++) g.w.step(); assert.equal(g.w.over?.team, 0); console.log('# seconds a step takes: ' + took.join(' '));
});
test('whoever skips everything still gets to the end, with what the later steps need', () => {
  const g = begin(); for (let i = 0; i < STEPS.length; i++) { assert.ok(g.L.now() < 1, STEPS[i].title); const m = STEPS[i].mark?.(g.L); if (STEPS[i].mark && STEPS[i].title !== 'Fight') assert.ok(Number.isFinite(m.x) && Number.isFinite(m.z), STEPS[i].title); g.L.skip(); for (let k = 0; k < 100; k++) g.w.step(); }
  assert.ok(g.L.over); assert.equal(g.w.over, null); for (const t of ['power', 'depot', 'barracks']) assert.equal(g.w.blds.filter((b) => b.p === 0 && b.type === t && b.build >= 1).length, 1, t); assert.ok(g.w.powered(g.me)); assert.ok(g.L.mine('truck').length); assert.ok(g.w.canBuild(g.me, 'factory'), 'the match can go on from here');
});
test('nobody gets stuck: lost troops are replaced when a step needs them', () => {
  const g = begin(); while (STEPS[g.L.i].title !== 'Occupy a house') g.L.skip(); for (const u of g.L.mine('tank')) g.w.kill(u, null); g.L.skip(); assert.equal(g.L.mine('tank').length, 1); while (STEPS[g.L.i].title !== 'Train a squad') g.L.skip(); for (const u of g.L.men().slice()) g.w.kill(u, null); g.L.skip(); assert.ok(g.L.men().length >= 4);
});
test('the tank has to look at the enemy, and stands in the open', () => {
  const g = begin(); while (STEPS[g.L.i].title !== 'Turn a tank to the front') g.L.skip(); const { spot, aim } = g.L, w = g.w, N = w.map.N; for (let d = 0; d < 20; d += 4) assert.equal(w.block[cellOf(spot.z + Math.cos(aim) * d) * N + cellOf(spot.x + Math.sin(aim) * d)], 0, `free ${d} m ahead`);
  const send = (a) => { go(g, g.L.mine('tank'), { t: 'move', x: spot.x, z: spot.z, a }); for (let k = 0; k < 20 * 30; k++) w.step(); return g.L.now(); }; assert.ok(send(aim + 3) < 1, 'turned away'); assert.equal(send(aim), 1);
});
test('two more tanks come for the last step', () => { const g = begin(); while (g.L.i < STEPS.length - 1) g.L.skip(); assert.equal(g.L.mine('tank').length, 3); assert.ok(g.L.men().length >= 6); });
test('the enemy only guards: one squad and a headquarters, and nobody who gives it orders', () => {
  const g = begin(), l = g.w.units.filter((u) => u.p === 1); assert.ok(l.length >= 4 && l.every((u) => u.type === 'rifle')); assert.equal(new Set(l.map((u) => u.sq)).size, 1); for (let k = 0; k < 20 * 90; k++) g.w.step(); assert.equal(g.w.units.filter((u) => u.p === 1).length, l.length); assert.equal(g.w.blds.filter((b) => b.p === 1).length, 1); assert.equal(MAPS[training().map].id, 'rothenfurt');
});
test('what a step points at in the side panel is there', async () => { const { TYPES } = await import('../src/ui/hud.js'); for (const s of STEPS) if (s.look) { const [tab, t] = s.look; assert.ok(TYPES[tab].includes(t)); assert.ok(defOf(t)); } });
test('the texts keep to the rules for texts', () => { for (const s of STEPS) { assert.ok(s.text.length <= 300, `${s.title}: ${s.text.length}`); assert.doesNotMatch(s.text + s.title, /[–—]|not just|isn't/); } });
