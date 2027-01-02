// What the kinds of strongpoint are good for (kinds.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { MAPS } from '../src/sim/map.js'; import { World } from '../src/sim/world.js'; import { build } from '../src/sim/match.js'; import { freeze, thaw } from '../src/sim/save.js'; import { KINDS, kindsOf, told } from '../src/sim/kinds.js'; import { POINT } from '../src/sim/ground.js';
const at = (id) => MAPS.findIndex((m) => m.id === id);
const mk = (map, kind, teams = [0, 1]) => { const w = build({ map: at(map), seed: 5, credits: 0, hold: true, players: teams.map((t, i) => ({ faction: i % 2, nat: 0, level: null, color: i, team: t, name: 'P' + i, start: i })) }); for (const u of w.units.slice()) if (u.d.w.length || u.d.harv) w.remove(u); w.step(); const o = w.points[1]; o.kind = kind; o.p = 0; o.by = 0; o.up = 1; return { w, o }; };
const run = (w, T) => { const t = w.time + T, l = []; while (w.time < t - 1e-6) { w.step(); l.push(...w.events.splice(0)); } return l; };
const put = (w, type, p, o, dx = 6) => { const c = w.freeNear(o.x + dx, o.z + 6, type); return w.addUnit(type, p, c.x, c.z); };

test('every map has strongpoints that are good for something, and the two of a pair are alike', () => {
  const sets = new Set(); for (const m of MAPS) {
    const w = new World({ map: m, seed: 3, credits: 0, hold: true, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' + i })) }), P = w.points; if (!P.length) continue;
    assert.ok(P.some((o) => o.kind), m.id + ' has plain ones only'); for (const o of P) if (o.kind) assert.ok(KINDS[o.kind], m.id + ': ' + o.kind); sets.add(P.map((o) => o.kind).join()); const say = told(m.id).toLowerCase(), mid = P.length % 2 ? P[0] : null; for (const o of P) assert.ok(say.includes(KINDS[o.kind].name.toLowerCase()), m.id + ': the menu says nothing of ' + o.kind); assert.equal(/in the middle/.test(say), !!mid, m.id + ': ' + say);
    for (const o of P) { const q = P.reduce((a, b) => (Math.hypot(b.x + o.x, b.z + o.z) < Math.hypot(a.x + o.x, a.z + o.z) ? b : a)); assert.equal(q.kind, o.kind, `${m.id}: one side has a ${o.kind || 'plain one'} where the other has a ${q.kind || 'plain one'}`); }
  } assert.ok(sets.size > 12, sets.size + ' different sets');
  assert.deepEqual(kindsOf('hohenfeld', 2), ['shop', 'shop'], 'none in the middle'); assert.deepEqual(kindsOf('no such map', 3), ['', '', '']);
});
test('a fuel point pays twice', () => { const pay = (k) => { const { w } = mk('hohenfeld', k), p = w.players[0]; p.credits = 0; run(w, 20); return p.credits; }; const a = pay(''), b = pay('fuel'); assert.ok(Math.abs(b - a - POINT.pay * 20) < POINT.pay, `${b} against ${a}`); });
test('beside a workshop vehicles and soldiers of the side that holds it recover, others do not, and nobody while shells fall', () => {
  const { w, o } = mk('hohenfeld', 'shop', [0, 1, 0]), mine = put(w, 'tank', 0, o), ally = put(w, 'tank', 2, o, -6), man = put(w, 'at', 0, o, 2), far = put(w, 'tank', 0, { x: o.x + 40, z: o.z }), hit = put(w, 'tank', 0, o, 11), all = [mine, ally, man, far, hit]; for (const u of all) u.hp = u.mhp / 2; const t = w.time + 20;
  while (w.time < t) { hit.lastHit = w.time; w.step(); w.events.length = 0; } for (const u of [mine, ally, man]) assert.ok(u.hp > u.mhp * .6, u.type + ' ' + u.hp / u.mhp); for (const u of [far, hit]) assert.ok(u.hp < u.mhp * .52, u.type + ' ' + u.hp / u.mhp);
  const x = mk('hohenfeld', 'shop'), foe = put(x.w, 'tank', 1, x.o); foe.hp = foe.mhp / 2; run(x.w, 20); assert.ok(foe.hp < foe.mhp * .52, 'the enemy is mended'); });
test('a listening post shows its holder what is around it, and goes blind when it is lost', () => {
  const see = (k) => { const { w, o } = mk('hohenfeld', k), e = put(w, 'truck', 1, o, 40); run(w, 3); const a = w.ownerSeen ? w.visible?.(0, e) ?? w.players[0].vis[(Math.floor((e.z + w.map.HALF) / 4)) * w.map.N + Math.floor((e.x + w.map.HALF) / 4)] : 0; o.p = -1; o.by = -1; o.up = 0; run(w, 4); const b = w.players[0].vis[(Math.floor((e.z + w.map.HALF) / 4)) * w.map.N + Math.floor((e.x + w.map.HALF) / 4)]; return [!!a, !!b]; };
  assert.deepEqual(see('mast'), [true, false]); assert.deepEqual(see(''), [false, false]); });
test('a replacement camp sends a squad every ninety seconds, until three stand there', () => {
  const { w, o } = mk('hohenfeld', 'camp'), n = () => new Set(w.units.filter((u) => u.p === 0 && u.sq && !u.dead).map((u) => u.sq)).size; run(w, KINDS.camp.every - 5); assert.equal(n(), 0); const e = run(w, 8); assert.equal(n(), 1); assert.ok(e.some((x) => x.t === 'fresh' && x.p === 0)); run(w, KINDS.camp.every * 4.5); assert.equal(n(), KINDS.camp.most);
  const u = w.units.find((q) => q.p === 0 && q.sq), s = u.sq; for (const q of w.units.slice()) if (q.sq === s) w.remove(q); run(w, 2); assert.equal(n(), KINDS.camp.most, 'the next one was waiting'); o.p = 1; o.by = 1; run(w, 2); assert.equal(o.wait < 5, true, 'whoever takes it waits from the start'); });
test('a match put away goes on with the same kinds and the same clock', () => { const { w } = mk('hohenfeld', 'camp'); run(w, 30); const v = thaw(freeze(w)); assert.deepEqual(v.points, w.points); run(w, 70); run(v, 70); assert.equal(v.units.length, w.units.length); assert.deepEqual(v.points, w.points); });
