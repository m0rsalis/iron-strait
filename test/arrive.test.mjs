// How a match begins: the troops arrive by road, by sea or by air, and everybody takes over at the same moment with the same things.
import test from 'node:test'; import assert from 'node:assert/strict'; import { build } from '../src/sim/match.js'; import { exec } from '../src/sim/cmd.js'; import { MAPS } from '../src/sim/map.js'; import { LASTS } from '../src/sim/arrive.js'; import { freeze, thaw } from '../src/sim/save.js';
const mk = (map, o = {}) => build({ map, seed: 9, credits: 10000, arrive: true, players: Array.from({ length: MAPS[map].seats || 4 }, (_, i) => ({ faction: i & 1, nat: 0, color: i, level: o.level ?? null, team: i, start: i, name: 'p' + i })), ...o.cfg }), at = (id) => MAPS.findIndex((m) => m.id === id);
const land = (w, f) => { while (w.camp) { f?.(w); w.step(); if (w.camp) w.events.length = 0; } return w; }, has = (w) => w.players.map((p) => [...w.units.filter((u) => u.p === p.id && !u.guest).map((u) => u.type).sort(), ...w.blds.filter((b) => b.p === p.id).map((b) => b.type)].join());

test('on every map the troops come the way that suits it, and everybody ends up with what a match has always begun with', () => {
  const ways = new Set(); MAPS.forEach((m, i) => { const w = mk(i); assert.ok(LASTS[m.arrive], m.id + ' says how'); assert.deepEqual(w.camp.map((c) => c.way), w.players.map(() => m.arrive), m.id); ways.add(m.arrive); assert.ok(!w.blds.some((b) => b.p >= 0 && !b.given), 'nothing stands yet'); land(w); assert.ok(w.time > 8 && w.time <= LASTS[m.arrive] + .1, `${m.id}: ${w.time}`); const old = mk(i, { cfg: { arrive: false } }); assert.deepEqual(has(w), has(old), m.id);
    for (const p of w.players) { const hq = (v) => v.blds.find((x) => x.p === p.id && !x.given), b = hq(w), o = hq(old); assert.ok(b.x === o.x && b.z === o.z, m.id + ': the headquarters stands where it always did'); for (const u of w.units) if (u.p === p.id && !u.guest) assert.ok(!u.inside && !(u.drop > 0) && Math.hypot(u.x - p.start.x, u.z - p.start.z) < 95, `${m.id} ${u.type}`); } }); assert.equal(ways.size, 3);
});

test('the headquarters is there in time by itself, not only because time is up', () => { for (const m of MAPS) { const w = land(mk(MAPS.indexOf(m))); assert.ok(w.time < LASTS[m.arrive] - .2, `${m.id}: ${w.time.toFixed(1)} of ${LASTS[m.arrive]} s`); } });

test('nobody can give orders before that, neither a player nor the computer; giving up is possible', () => {
  const w = mk(3), t = w.units.find((u) => u.p === 0 && u.type === 'tank'); w.step(); assert.equal(exec(w, 0, ['order', [t.id], { t: 'stop' }]), false); assert.equal(exec(w, 0, ['make', 'power', 1]), false); land(w); assert.equal(exec(w, 0, ['order', [t.id], { t: 'move', x: 0, z: 0 }]), true); assert.equal(exec(w, 0, ['make', 'power', 1]), true);
  const c = mk(3, { level: 2 }); land(c, () => assert.ok(c.players.every((p) => !p.q.s.length && p.credits === 10000))); for (let i = 0; i < 100; i++) c.step(); assert.ok(c.players.every((p) => p.q.s.length), 'now it builds'); const g = mk(3); g.step(); assert.equal(exec(g, 0, ['quit']), true); land(g); assert.equal(g.players[0].alive, false); assert.ok(!g.blds.some((b) => b.p === 0)); const d = mk(3); for (let i = 0; i < 60; i++) d.step(); assert.equal(d.over, null); for (const p of [1, 2, 3]) exec(d, p, ['quit']); assert.equal(d.over?.team, 0, 'with nobody left to fight it ends at once');
});

test('it is part of the rules: two computers see the same, and a match saved in the middle of it goes on', () => {
  for (const id of ['skerries', 'grauwald', 'severny']) { const a = mk(at(id)), b = mk(at(id)); for (let i = 0; i < 110; i++) { a.step(); b.step(); assert.equal(a.sum(), b.sum(), id); a.events.length = b.events.length = 0; } const c = thaw(JSON.parse(JSON.stringify(freeze(a)))); land(b); land(c); assert.equal(c.time, b.time); for (let i = 0; i < 300; i++) { b.step(); c.step(); } assert.equal(c.sum(), b.sum(), id + ' from a save'); }
});

test('the ships that bring the troops are nobody\'s to command, and leave', () => {
  const w = mk(at('varnholm')); while (w.units.some((u) => u.guest && u.cargo.length)) w.step(); w.allThere(); /* they are on their way back, and everybody may give orders */ const l = w.units.filter((u) => u.guest); assert.ok(l.length > 0 && l.every((u) => u.type === 'lander' && !u.cargo.length)); const s = l[0], o = s.order; exec(w, s.p, ['order', [s.id], { t: 'stop' }]); assert.equal(s.order, o); for (let i = 0; i < 600; i++) w.step(); assert.ok(!w.units.some((u) => u.guest));
});

test('whatever happens on the way, everybody begins with all of it', () => {
  const w = mk(at('varnholm')); for (let i = 0; i < 40; i++) w.step(); for (const u of w.units) if (u.guest && u.p === 0) u.order = { t: 'idle' }; /* the ships of one player stop at sea */ const n = has(mk(at('varnholm'), { cfg: { arrive: false } })); land(w); assert.ok(w.time >= LASTS.sea); assert.deepEqual(has(w), n); for (const u of w.units) if (u.p === 0 && !u.guest) assert.ok(!u.inside && w.h(u.x, u.z) > 0);
});

test('the soldiers come riding: on the tank and in the carrier, and get off once it has parked', () => {
  for (const id of ['grauwald', 'varnholm', 'bir-tamar']) for (const nat of [0, 3]) {
    const m = MAPS[at(id)]; if (m.arrive === 'air') continue; const w = build({ map: at(id), seed: 9, credits: 0, arrive: true, players: Array.from({ length: m.seats || 4 }, (_, i) => ({ faction: i & 1, nat, color: i, level: null, team: i, start: i, name: 'p' + i })) }), way = w.camp.map((c) => c.way), men = w.units.filter((u) => u.type === 'rifle'), late = new Map(); assert.ok(men.length > 8);
    for (const u of men) if (way[u.p] !== 'air') { const c = w.ents.get(u.inside); assert.ok(['tank', 'ifv'].includes(c?.type), `${id}: he comes on ${c?.type}`); if (c.type === 'tank') assert.ok(u.ride, 'on the deck'); }
    land(w, () => { for (const u of men) if (!u.inside && !late.has(u.id)) late.set(u.id, w.time); }); for (const u of men) { assert.ok(!u.inside && !u.ride); if (way[u.p] !== 'air') { const t = late.get(u.id); assert.ok(t > 4, `${id}: off already at ${t}`); } }
  }
});
