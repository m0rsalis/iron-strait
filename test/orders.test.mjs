// Orders a player gives with the mouse, checked end to end in the simulation.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World, cellOf } from '../src/sim/world.js'; import { MAPS, N } from '../src/sim/map.js'; import { between, hullOf, longOf } from '../src/sim/lines.js';
const make = (m = 0) => new World({ map: MAPS[m], seed: 5, credits: 20000, players: [{ faction: 0, color: 0, level: null, team: 0, name: 'A' }, { faction: 1, color: 1, level: null, team: 1, name: 'B' }] });
const run = (w, s, until) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; if (until?.()) return true; } return !until; };
const spot = (w, b, t) => w.freeNear(b.x + b.d.w * 2 + 5, b.z + b.d.h * 2 + 5, t);
const SIDES = [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [1, 0], [0, -1], [-1, 0]];
MAPS.forEach((def, m) => test(`houses can be entered and pumps captured from every side: ${def.name}`, () => {
  const w = make(m), bad = []; let n = 0, cliff = 0; for (const e of w.units.filter((e) => e.p === 1)) w.remove(e); // guards near a pump would shoot the engineer
  for (const b of w.blds.filter((b) => b.d.neutral)) for (const [dx, dz] of SIDES) {
    const t = b.d.slots ? 'rifle' : 'eng', c = w.freeNear(b.x + dx * (b.d.w * 2 + 7), b.z + dz * (b.d.h * 2 + 7), t), u = w.addUnit(t, 0, c.x, c.z), done = () => b.d.slots ? u.inside === b.id : b.p === 0; w.command(0, [u.id], { t: 'enter', id: b.id }); n++;
    if (!run(w, 30, done) && !(Math.abs(w.h(c.x, c.z) - w.h(b.x, b.z)) > 4 && ++cliff < 3) /* from the foot of a gorge it is a long way round */) bad.push(`${b.type} ${b.id} from ${dx},${dz}: ${u.order.t} at ${w.distTo(u, b).toFixed(2)} m`); if (b.d.slots) { w.eject(b); assert.ok(!u.inside); } if (!u.dead) w.remove(u); b.p = -1;
  }
  assert.ok(n >= 80 /* ten buildings on the small maps */, `only ${n} approaches tried`); assert.deepEqual(bad, []);
}));
test('a demolition team blows up a building it approaches from a corner', () => {
  const w = make(), hq = w.blds.find((b) => b.p === 1), b = w.addBuilding('power', 1, hq.cx + 6, hq.cz, true), c = w.freeNear(b.x + b.d.w * 2 + 2, b.z + b.d.h * 2 + 2, 'spec', 6), u = w.addUnit('spec', 0, c.x, c.z); for (const e of w.units.filter((e) => e.p === 1)) w.remove(e);
  w.command(0, [u.id], { t: 'attack', id: b.id }); const h0 = b.hp; run(w, 8); assert.ok(b.dead || b.hp < h0 - 500, `building at ${b.hp}/${h0}`);
});
test('sell pays back and removes, repair heals and costs', () => {
  const w = make(), hq = w.blds.find((b) => b.p === 0); const cx = hq.cx + 6, b = w.addBuilding('power', 0, cx, hq.cz, true); b.hp = b.mhp * .4; const c0 = w.players[0].credits; b.repair = true; run(w, 10); assert.ok(b.hp > b.mhp * .4 + 1, 'healed'); assert.ok(w.players[0].credits < c0, 'paid');
  const c1 = w.players[0].credits, v = w.sellValue(b); w.sell(0, b); assert.equal(w.players[0].credits, c1 + v); assert.ok(!w.blds.includes(b)); w.sell(1, hq); assert.ok(w.blds.includes(hq), 'cannot sell an enemy building');
});
test('paradrop lands two squads and a rocket team, only on scouted ground', () => {
  const w = make(), p = w.players[0], hq = w.blds.find((b) => b.p === 0); run(w, 1); p.powers.para.ok = true; p.powers.para.t = 0; const n = w.units.filter((u) => u.p === 0).length; const k = p.seen.findIndex((s) => !s); assert.ok(k >= 0); assert.equal(w.usePower(0, 'para', (k % N + .5) * 4 - 288, ((k / N | 0) + .5) * 4 - 288), false);
  assert.ok(w.usePower(0, 'para', hq.x + 14, hq.z + 14)); w.players[0].powers.para.ok = true; run(w, 12); assert.equal(w.units.filter((u) => u.p === 0).length, n + 19);
});
test('losing every building and command truck ends the match', () => { const w = make(); let over = null; for (const b of w.blds.filter((b) => b.p === 1)) w.kill(b, null); for (let i = 0; i < 60 && !over; i++) { w.step(); over = w.events.find((e) => e.t === 'over') || over; w.events.length = 0; } assert.ok(over, 'match over'); assert.equal(over.team, 0); });

// Vehicles stand beside each other, not in each other. Seen as rectangles, because a tank is much longer than it is wide.
const stuckIn = (a, b) => { let d = 9; const L = (u) => u.r * 1.55, W = (u) => u.r * .78; for (const [p, q] of [[a, b], [b, a]]) for (const t of [0, Math.PI / 2]) { const x = Math.sin(p.hd + t), z = Math.cos(p.hd + t), c = Math.abs((q.x - p.x) * x + (q.z - p.z) * z); d = Math.min(d, (t ? W(p) : L(p)) + L(q) * Math.abs(Math.sin(q.hd) * x + Math.cos(q.hd) * z) + W(q) * Math.abs(Math.cos(q.hd) * x - Math.sin(q.hd) * z) - c); } return d; };
const parking = () => new World({ map: { ...MAPS[5], folk: null }, seed: 3, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' + i, start: i })) });
test('vehicles sent one by one to the same point settle there, and stop', () => {
  const w = parking(), V = []; for (let i = 0; i < 12; i++) { const c = w.freeNear(-60 + i * 3, 10, 'tank'); V.push(w.addUnit(['tank', 'ifv', 'heavy'][i % 3], 0, c.x, c.z)); } V.forEach((u) => w.setOrder(u, { t: 'move', x: -90, z: 40 })); run(w, 30); const p = V.map((u) => [u.x, u.z]); run(w, 5);
  assert.ok(V.every((u) => u.order.t === 'idle'), 'some never arrive'); const far = Math.max(...V.map((u, i) => Math.hypot(u.x - p[i][0], u.z - p[i][1]))); assert.ok(far < .5, `still shuffling: ${far.toFixed(1)} m`); assert.ok(Math.max(...V.map((u) => Math.hypot(u.x + 90, u.z - 40))) < 30, 'scattered');
});
test('two tanks parked nose to tail roll apart until neither sticks into the other', () => {
  const w = parking(), a = w.addUnit('tank', 0, -90, 40), b = w.addUnit('tank', 0, -90, 44.6); a.hd = b.hd = 0; assert.ok(stuckIn(a, b) > 1.5, 'they have to overlap at the start'); run(w, 8); assert.ok(stuckIn(a, b) < .4, `overlap left: ${stuckIn(a, b).toFixed(2)} m`);
});
test('trucks load side by side with their noses to the pile, and are not pushed away from it', () => {
  const w = parking(), n = w.nodes[0], T = [0, 1, 2, 3, 4].map((i) => { const c = w.freeNear(n.x + 14 + i, n.z + i * 3, 'truck'); return w.addUnit('truck', 0, c.x, c.z); }); T.forEach((u) => w.setOrder(u, { t: 'harvest', node: n.id })); let L = [], t = 0; for (; t < 30 && L.length < 4; t++) { run(w, 1); L = T.filter((u) => u.loading); } run(w, 4); L = L.filter((u) => u.loading); assert.ok(L.length >= 3, 'only ' + L.length + ' loading');
  for (const u of L) { const d = Math.hypot(n.x - u.x, n.z - u.z), c = ((n.x - u.x) * Math.sin(u.hd) + (n.z - u.z) * Math.cos(u.hd)) / d; assert.ok(d > 8.6 && d < 10.2, 'not at the edge of the crates: ' + d.toFixed(1)); assert.ok(c > .9, 'not facing the pile: ' + c.toFixed(2)); }
});
test('trucks that come from the same side each get a place of their own at the pile', () => {
  const w = parking(), n = w.nodes[0], T = [0, 1, 2, 3, 4].map((i) => { const c = w.freeNear(n.x + 22, n.z - 8 + i * 5, 'truck'); return w.addUnit('truck', 0, c.x, c.z); }); T.forEach((u) => { u.d = { ...u.d, harv: 5000 }; w.setOrder(u, { t: 'harvest', node: n.id }); }); run(w, 14); assert.ok(T.every((u) => u.loading && !u.moving), 'not all have settled'); assert.equal(new Set(T.map((u) => u.order.bay)).size, 5, 'two share a place');
  let near = 99; for (const a of T) for (const b of T) if (a !== b) near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); assert.ok(near > 5, `stand in each other: ${near.toFixed(1)} m apart`);
});
test('helicopters that hover leave room for each other\'s rotors, and still rearm at the pad', () => {
  const w = parking(), V = []; for (let i = 0; i < 4; i++) { const u = w.addUnit('heli', 0, -60 + i * 3, 20, { alt: 13 }); w.setOrder(u, { t: 'move', x: -80, z: 30 }); V.push(u); } run(w, 25); let near = 99; for (const a of V) for (const b of V) if (a !== b) near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); assert.ok(near > 10.5, `rotors touch: ${near.toFixed(1)} m apart`); const p = V.map((u) => [u.x, u.z]); run(w, 5); assert.ok(V.every((u, i) => Math.hypot(u.x - p[i][0], u.z - p[i][1]) < .3), 'never come to rest');
  const s = w.players[0].start; let pad = null; for (let r = 4; r < 20 && !pad; r++) for (let i = -r; i <= r && !pad; i++) { const cx = Math.round((s.x + 288) / 4) + i, cz = Math.round((s.z + 288) / 4) + r; if (w.canPlace(0, 'airfield', cx, cz)) pad = w.addBuilding('airfield', 0, cx, cz, true); } assert.ok(pad, 'no room for a heliport'); for (const u of V) { u.ammo = 0; } run(w, 60); assert.ok(V.every((u) => u.ammo >= u.d.ammo - .5), 'not rearmed: ' + V.map((u) => u.ammo.toFixed(1)));
});

test('a column keeps its distance: vehicles on the road do not drive inside one another, and all arrive', () => {
  const w = make(0), s = w.map.starts[0], U = [];
  for (let i = 0; i < 24; i++) { const c = w.freeNear(s.x + (i % 6) * 7 - 14, s.z + 24 + Math.floor(i / 6) * 7, 'tank'); U.push(w.addUnit(['tank', 'ifv', 'tank', 'apc'][i % 4], 0, c.x, c.z)); }
  w.command(0, U.map((u) => u.id), { t: 'move', x: 0, z: 0 }); let inside = 0, n = 0;
  while (w.time < 95 /* 80 s on average over 24 marches: this is about who never gets there */) { w.step(); w.events.length = 0; if (w.tick % 5 || w.time < 4 || w.time > 34) continue; const D = U.filter((u) => u.moving && u.spd > 1); n += D.length;
    for (const a of D) for (const b of D) { if (a === b || Math.cos(a.hd - b.hd) < .8) continue; const x = b.x - a.x, z = b.z - a.z, al = x * Math.sin(a.hd) + z * Math.cos(a.hd), side = Math.abs(x * Math.cos(a.hd) - z * Math.sin(a.hd)); if (al > 0 && al < 4.6 && side < 2) inside++; } }
  assert.ok(n > 1500, `only ${n} driving vehicles looked at`); assert.ok(inside / n < .04, `${inside} of ${n} drove inside the one in front`); const late = U.filter((u) => u.order.t !== 'idle' || Math.hypot(u.x, u.z) > 100); /* the first line stops where one has clicked, the last of the 24 up to 90 m behind it, because the village leaves no room beside the road */ assert.equal(late.length, 0, 'some never arrived');
});

test('in a column nobody is drawn inside the one in front: the distance goes by the length one sees, on snow, sand and in the city', () => {
  let n = 0, inside = 0; for (const id of ['wildenjoch', 'bir-tamar', 'hudson']) { const w = new World({ map: MAPS.find((m) => m.id === id), seed: 5, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' })) }), s = w.map.starts[0], U = [];
    for (let i = 0; i < 12; i++) { const c = w.freeNear(s.x + (i % 4) * 9 - 14, s.z + 24 + Math.floor(i / 4) * 10, 'tank'); U.push(w.addUnit(['tank', 'ifv', 'jeep', 'truck', 'arty', 'apc'][i % 6], 0, c.x, c.z)); } w.command(0, U.map((u) => u.id), { t: 'move', x: 0, z: 0 });
    while (w.time < 70) { w.step(); w.events.length = 0; if (w.tick % 5 || w.time < 5) continue; const D = U.filter((u) => u.moving && u.spd > 1); for (const a of D) { let g = 12; for (const b of D) { if (a === b || Math.cos(a.hd - b.hd) < .8) continue; const x = b.x - a.x, z = b.z - a.z, al = x * Math.sin(a.hd) + z * Math.cos(a.hd); if (al > 0 && Math.abs(x * Math.cos(a.hd) - z * Math.sin(a.hd)) < 3.6 /* wider than the rule looks, or the test would miss what it lets by */) g = Math.min(g, al - longOf(a.type) - longOf(b.type)); } if (g < 12) { n++; if (g < 0) inside++; } } } }
  assert.ok(n > 900, `only ${n} looked at`); assert.ok(inside / n < .2, `${(inside / n * 100).toFixed(0)} % of ${n} drive inside the one in front`);
});
test('a tank parked with its nose or flank in a wall rolls clear of it, and stops', () => {
  for (const hd of [Math.PI, Math.PI / 2, Math.PI * .8]) {
    const w = make(0), hq = w.blds.find((b) => b.p === 0 && b.type === 'hq'); for (const o of w.units.slice()) w.remove(o);
    const u = w.addUnit('tank', 0, hq.x, hq.z + hq.d.h * 2 + .3); u.hd = u.phd = hd; const out = () => [[3, 1.4], [3, -1.4], [-3, 1.4], [-3, -1.4]].every(([f, s]) => w.passAt(u.x + Math.sin(u.hd) * f + Math.cos(u.hd) * s, u.z + Math.cos(u.hd) * f - Math.sin(u.hd) * s, u));
    assert.ok(!out(), 'the test starts with the tank clear of the wall'); run(w, 12); assert.ok(out(), `still in the wall, facing ${hd.toFixed(1)}`); const x = u.x, z = u.z; run(w, 5); assert.ok(Math.hypot(u.x - x, u.z - z) < .05, 'keeps creeping');
  }
});
test('vehicles stand and fight hull beside hull, not inside one another, and a jam does not hold anybody for ever', () => {
  const side = (w, u) => hullOf(u.type, w.players[u.p].faction), gap = (w, a, b) => between(a, b, side(w, a), side(w, b))[0]; let rest = 0, n = 0, drive = 0, m = 0, late = 0; for (const [id, seed, size] of [['hohenfeld', 1, 16], ['hudson', 2, 12] /* one on the inside of a street corner */, ['bir-tamar', 6, 16] /* one behind parked neighbours */]) for (const p of [0, 1]) {
    const w = new World({ map: MAPS.find((q) => q.id === id), seed, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' })) }); for (const u of [...w.units]) w.remove(u); w.camp = 0; const s = w.players[p].start, g = w.players[1 - p].start, U = ['tank', 'tank', 'ifv', 'heavy', 'jeep', 'tank', 'apc', 'ifv', 'tank', 'spaa', 'arty', size > 12 ? 'tank' : 'mlrs', 'ifv', 'mlrs', 'heavy', 'ifv'].slice(0, size).map((t, i) => { const c = w.freeNear(s.x + (i % 4 - 1.5) * 8, s.z + ((i >> 2) - 1.5) * 9, t, 40); return w.addUnit(t, p, c.x, c.z); }); w.command(p, U.map((u) => u.id), { t: 'move', x: (s.x + g.x) / 2, z: (s.z + g.z) / 2 });
    const look = () => { let bad = 0, all = 0; for (let i = 0; i < U.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(U[i].x - U[j].x, U[i].z - U[j].z) < 13) { all++; bad += gap(w, U[i], U[j]) < -.5; } return [bad, all]; };
    while (w.time < 190) { w.over = null; w.step(); w.events.length = 0; if (w.tick % 20 === 0 && w.time > 6 && w.time < 45) { const [b, a] = look(); drive += b; m += a; } } const [b, a] = look(); rest += b; n += a; late += U.filter((u) => u.moving).length;
  } assert.ok(n > 40 && m > 2000, `only ${n} and ${m} pairs`); assert.equal(rest, 0, 'they stand inside one another'); assert.ok(drive / m < .05, `${(100 * drive / m).toFixed(1)} % drive inside one another`); assert.equal(late, 0, 'still under way');
});
test('how often somebody was stuck is counted for one order, not for his whole life', () => {
  const w = make(0), c = w.freeNear(0, 0, 'tank'), u = w.addUnit('tank', 0, c.x, c.z); u.fails = 3; w.command(0, [u.id], { t: 'move', x: c.x + 30, z: c.z }); w.step(); assert.equal(u.fails || 0, 0);
});
test('a loaded truck backs out of the supply dump and nobody drives over the crates, not even to the far side', () => {
  const w = new World({ map: MAPS.find((m) => m.id === 'hohenfeld'), seed: 4, credits: 99999, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' })) }), s = w.players[0].start; for (const u of [...w.units]) w.remove(u); w.camp = 0; for (const p of w.players) p.seen.fill(1); let dep = null; const n = w.nodes.slice().sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
  for (let R = 6; R < 40 && !dep; R++) for (let k = 0; k < 24 && !dep; k++) { const x = Math.round(cellOf(n.x) + Math.cos(k * .262) * R), z = Math.round(cellOf(n.z) + Math.sin(k * .262) * R); if (R > 14 && w.canPlace(0, 'depot', x, z)) dep = w.addBuilding('depot', 0, x, z, true); } assert.ok(dep, 'no place for the depot');
  const U = [0, 1, 2, 3].map((i) => { const c = w.freeNear(dep.x + i * 6 - 9, dep.z + 16, 'truck'); const u = w.addUnit('truck', 0, c.x, c.z); w.setOrder(u, { t: 'harvest' }); return u; }), at = w.players[0].credits; let over = 0, back = 0, trips = 0; const was = new Map();
  run(w, 150, () => { for (const u of U) { const x = u.x - n.x, z = u.z - n.z, l = Math.hypot(x, z); if (l < 5.7) over += .05; if (l < 12 && u.order.home && !was.get(u.id)) trips++; was.set(u.id, u.order.home && l < 12 || u.order.home && was.get(u.id)); if (u.rev > 0 && u.spd < 0) { back += .05; assert.ok(x * Math.sin(u.hd) + z * Math.cos(u.hd) < 0, 'it backs into the crates'); } } });
  assert.ok(trips >= 6, trips + ' loads'); assert.ok(back / trips > .4 && back / trips < 3, `${(back / trips).toFixed(1)} s in reverse for each load`); assert.ok(over < 1, `${over.toFixed(1)} s in the crates`); assert.ok(w.players[0].credits > at, 'nothing was delivered');
  const a = w.freeNear(n.x - 34, n.z, 'tank'), t = w.addUnit('tank', 0, a.x, a.z); for (const u of U) w.remove(u); w.command(0, [t.id], { t: 'move', x: 2 * n.x - a.x, z: 2 * n.z - a.z }); let near = 99; run(w, 25, () => { near = Math.min(near, Math.hypot(t.x - n.x, t.z - n.z)); }); assert.ok(near > 5.7 && near < 15, `the tank came within ${near.toFixed(1)} m`); assert.ok(Math.hypot(t.x - n.x, t.z - n.z) > 20, 'and never got past');
});
test('trucks that are shoved while they load do not end up in the crates', () => {
  const w = parking(), n = w.nodes[0], T = [0, 1, 2, 3, 4].map((i) => { const c = w.freeNear(n.x + 22, n.z - 8 + i * 5, 'truck'), u = w.addUnit('truck', 0, c.x, c.z); u.d = { ...u.d, harv: 5000 }; w.setOrder(u, { t: 'harvest', node: n.id }); return u; }); run(w, 16); assert.ok(T.every((u) => u.loading && !u.moving), 'not all are loading');
  for (const u of T) { const x = u.x - n.x, z = u.z - n.z, l = Math.hypot(x, z), q = w.addUnit('tank', 0, n.x + x / l * (l + 4), n.z + z / l * (l + 4)); q.hd = u.hd; }
  let near = 99; run(w, 10, () => { for (const u of T) near = Math.min(near, Math.hypot(u.x - n.x, u.z - n.z)); }); assert.ok(near > 8.4, `shoved to ${near.toFixed(1)} m from the middle`); assert.ok(T.every((u) => u.loading), 'one was shoved off its place');
});
// how much of a truck is inside a wall: corners and middle of both sides
const walled = (w, u) => { for (const f of [-3.4, 0, 3.4]) for (const e of [-1.3, 1.3]) if (!w.passAt(u.x + Math.sin(u.hd) * f + Math.cos(u.hd) * e, u.z + Math.cos(u.hd) * f - Math.sin(u.hd) * e, u)) return true; return false; };
const yard = (R0, K, harv) => {
  const w = new World({ map: MAPS.find((m) => m.id === 'hohenfeld'), seed: 4, credits: 99999, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' })) }), s = w.players[0].start; for (const u of [...w.units]) w.remove(u); w.camp = 0; for (const p of w.players) p.seen.fill(1); const n = w.nodes.slice().sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; let dep = null;
  for (let R = R0; R < 60 && !dep; R += 2) for (let k = 0; k < 24 && !dep; k++) { const x = cellOf(n.x + Math.cos(k * .262) * R), z = cellOf(n.z + Math.sin(k * .262) * R); if (w.canPlace(0, 'depot', x, z)) dep = w.addBuilding('depot', 0, x, z, true); } assert.ok(dep, 'no place for the depot'); for (const u of [...w.units]) w.remove(u);
  const T = []; for (let i = 0; i < K; i++) { const c = w.freeNear(n.x + 26 - (i % 4) * 7, n.z + 22 + (i >> 2) * 8, 'truck'), u = w.addUnit('truck', 0, c.x, c.z); if (harv) u.d = { ...u.d, harv }; w.setOrder(u, { t: 'harvest', node: n.id }); T.push(u); } return { w, n, dep, T };
};
test('trucks unload along the walls of the depot, not in them', () => {
  const { w, dep, T } = yard(40, 4); let still = 0, bad = 0, along = 0; const p = w.players[0], at = p.credits; run(w, 170, () => { for (const u of T) if (u.order.home && !u.moving && w.distTo(u, dep) < 5) { still++; if (walled(w, u)) bad++; if (Math.abs(Math.sin(u.hd * 2)) < .3) along++; } });
  assert.ok(p.credits > at, 'nothing was delivered'); assert.ok(still > 200, `only ${still} looks at a truck that unloads`); assert.ok(bad / still < .05, `${(bad / still * 100).toFixed(0)} % of the time in the wall`); assert.ok(along / still > .6, `along the wall only ${(along / still * 100).toFixed(0)} % of the time`);
});
test('beside a depot that stands close to the pile, trucks load where they fit', () => {
  const { w, n, dep, T } = yard(14, 5, 5000); assert.ok(Math.hypot(dep.x - n.x, dep.z - n.z) < 20, 'the depot is not close'); run(w, 25); assert.ok(T.every((u) => u.loading), 'not all are loading'); assert.equal(T.filter((u) => walled(w, u)).length, 0, 'trucks in the wall');
});
test('when the places at the crates are taken, trucks load from a second row and do not stand in one another', () => {
  const { w, n, T } = yard(40, 11, 5000); run(w, 45); assert.equal(T.filter((u) => u.loading).length, 11, 'not all are loading'); assert.equal(new Set(T.map((u) => u.order.bay)).size, 11, 'two share a place'); let near = 99; for (const a of T) for (const b of T) if (a !== b) near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); assert.ok(near > 4, `${near.toFixed(1)} m apart`); assert.ok(T.some((u) => Math.hypot(u.x - n.x, u.z - n.z) > 12), 'nobody in the second row');
});
