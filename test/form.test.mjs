// Groups move in formation: who drives where, together and not one after the other, over a bridge, and what does not hold them up.
import test from 'node:test'; import assert from 'node:assert/strict'; import { World, angDiff } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { places } from '../src/sim/lines.js'; import { freeze, thaw } from '../src/sim/save.js';
const mk = (id, open = id === 'ain-zaghra' /* a flat without houses, to drive on */) => { const w = new World({ map: open ? { ...MAPS.find((m) => m.id === id), folk: null } : MAPS.find((m) => m.id === id), seed: 5, credits: 0, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, team: i, name: 'p' })) }); for (const u of w.units.slice()) w.remove(u); return w; };
const LIST = [...Array(5).fill('tank'), 'heavy', 'ifv', 'ifv', 'ifv', 'arty', 'spaa', 'fixer'], ids = (l) => l.map((u) => u.id), mean = (l, k) => l.reduce((a, u) => a + u[k], 0) / l.length;
// twelve vehicles and three squads, standing in no order at all, the soldiers in front, and looking to the side
const group = (w, x, z, hd = 1, list = LIST, squads = 3, ahead = 18) => { const us = []; list.forEach((t, i) => { const c = w.freeNear(x + ((i * 5) % 4 - 1.5) * 8, z + ((i >> 2) - 1) * 8, t), u = w.addUnit(t, 0, c.x, c.z); u.hd = u.phd = hd; us.push(u); }); for (let i = 0; i < squads; i++) us.push(...w.addSquad('rifle', 0, x + (i - 1) * 10, z + ahead)); return us; };
const run = (w, s, f) => { for (let i = 0; i < s * 20; i++) { w.step(); w.events.length = 0; if (f?.()) return true; } return false; };
const send = (w, us, x, z, t = 'amove', o = {}) => w.command(0, ids(us), { t, x, z, ...o });
// when each of them has arrived
const arrive = (w, us, s = 150) => { const at = new Map(), t0 = w.time; run(w, s, () => { for (const u of us) if (!at.has(u.id) && u.order.t === 'idle') at.set(u.id, w.time - t0); return at.size === us.length; }); return us.map((u) => at.get(u.id) ?? 999); };
const FAR = { x: 70, z: -262 }, OPEN = [74, -150, 70, 0]; // a stretch of flat desert, from north to south, and a place far behind it

test('armour in front, soldiers just behind it, guns and repair at the back, light vehicles on the flanks', () => {
  /* from eight starting places: how a crowd untangles itself differs with every metre. One or two of them may be caught at a bad moment, most of them may not */ const bad = []; for (let k = 0; k < 8; k++) try { const w = mk('ain-zaghra'), us = group(w, OPEN[0] - 4.3 + k * 1.7, OPEN[1], 1, LIST, 3, -18); send(w, us, OPEN[2], OPEN[3]); run(w, 26); const of = (...t) => us.filter((u) => t.includes(u.type)), z = (...t) => mean(of(...t), 'z');
  const front = of('tank', 'heavy').map((u) => u.z).sort((a, b) => b - a), van = (front[0] + front[1] + front[2]) / 3; assert.ok(van > z('rifle') + 4, `armour ${van}, soldiers ${z('rifle')}`); assert.ok(z('rifle') > z('arty', 'spaa', 'fixer') + 5, `soldiers ${z('rifle')}, support ${z('arty', 'spaa', 'fixer')}`); assert.ok(front[2] > Math.max(...of('arty', 'spaa', 'fixer').map((u) => u.z)), 'a gun in the first line');
  // the flanks of the first line, measured across the way they are going just now, which bends here
  const A = of('tank', 'heavy').sort((p, q) => q.z - p.z).slice(0, 3), hx = A.reduce((n, u) => n + Math.sin(u.hd), 0), hz = A.reduce((n, u) => n + Math.cos(u.hd), 0), h = Math.hypot(hx, hz), side = (u) => (u.x * hz - u.z * hx) / h, x = of('ifv').map(side), a = A.map(side); assert.ok(Math.min(...x) < Math.min(...a) && Math.max(...x) > Math.max(...a), 'nobody watches the flanks'); } catch (e) { bad.push(e.message); }
  assert.ok(bad.length <= 3, `${bad.length} of 8: ` + bad.join('; '));
});
test('they arrive together, look the way they came and stand on free ground with room between them', () => {
  const w = mk('ain-zaghra'), us = group(w, OPEN[0], OPEN[1]); send(w, us, OPEN[2], OPEN[3]); const F = [...w.forms.values()][0], end = F.X.length - 1, to = Math.atan2(F.A[end], F.B[end]), at = arrive(w, us).sort((a, b) => a - b); assert.ok(at.at(-1) < 45, 'last ' + at.at(-1)); assert.ok(at[27] - at[2] < 9, `between ${at[2]} and ${at[27]} s`);
  run(w, 3); for (const u of us) { assert.ok(w.passAt(u.x, u.z, u)); assert.ok(Math.abs(angDiff(u.hd, to)) < .75, `${u.type} looks ${angDiff(u.hd, to).toFixed(2)} away`); } const V = us.filter((u) => u.d.cls === 'veh'); for (const a of V) for (const b of V) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 5, `${a.type} and ${b.type} are ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)} m apart`); assert.equal(w.forms.size, 0);
});
test('tanks go at the pace of the soldiers beside them', () => {
  for (const t of ['move', 'amove']) { const w = mk('ain-zaghra'), us = group(w, OPEN[0], OPEN[1]); send(w, us, OPEN[2], OPEN[3], t); let far = 0; run(w, 24, () => { if (w.time > 16) far = Math.max(far, Math.abs(mean(us.filter((u) => u.type === 'tank'), 'z') - mean(us.filter((u) => u.type === 'rifle'), 'z'))); }); assert.ok(far < 20, `${t}: ${far.toFixed(0)} m apart`); }
});
test('a group gets over a bridge without a jam and without a bath', () => {
  /* from four starting places: how long one crossing takes differs by five seconds with every metre */ for (const [id, a, b, most] of [['rothenfurt', [-14, -88], [40, 90], 64], ['kurudere', [-112, -52] /* on the road, before the village */, [75, 75], 56]]) { const last = []; for (let k = 0; k < 4; k++) { const w = mk(id), us = group(w, a[0] - 3 + k * 2, a[1] + k % 2 * 3); send(w, us, ...b); const at = arrive(w, us); last.push(Math.max(...at.filter((_, i) => us[i].d.cls === 'veh'))); assert.ok(Math.max(...at) < most * 1.4, `${id}: somebody only after ${Math.max(...at)} s`); for (const u of us) assert.ok(Math.hypot(u.x - b[0], u.z - b[1]) < 60 && u.x * (b[0] - a[0]) + u.z * (b[1] - a[1]) > 0, `${id}: ${u.type} stayed behind`); } const mean = last.reduce((x, y) => x + y) / 4; assert.ok(mean < most && Math.max(...last) < most * 1.15, `${id}: the last ones after ${last.map((x) => x.toFixed(1))} s`); }
});
test('one that is far away catches up alone, the others do not wait for it', () => {
  const time = (far) => { const w = mk('ain-zaghra'), us = group(w, OPEN[0], OPEN[1]), late = w.addUnit('tank', 0, ...(far ? [FAR.x, FAR.z] : [OPEN[0], OPEN[1] - 24])); send(w, [...us, late], OPEN[2], OPEN[3]); const at = arrive(w, us); return at.sort((a, b) => a - b)[20]; }; const a = time(false), b = time(true); assert.ok(b < a * 1.12 && b < 40, `${a} s with it beside them, ${b} s with it far away`);
  // and tanks do not walk because of soldiers who are far behind
  const w = mk('ain-zaghra'), us = group(w, OPEN[0], OPEN[1], 0, ['tank', 'tank', 'tank', 'tank'], 0), men = w.addSquad('rifle', 0, FAR.x, FAR.z), v = us[0].d.speed; send(w, [...us, ...men], OPEN[2], OPEN[3]); run(w, 2); assert.ok(us[0].order.cap > v * .95 || !us[0].order.cap, `tanks at ${us[0].order.cap} of ${v}`); assert.ok(men[0].d.speed * 1.1 < v); const at = arrive(w, us); assert.ok(Math.max(...at) < 34, 'last ' + Math.max(...at));
});
test('whoever is on the left stays on the left: a turn does not send them across each other', () => {
  const G = Array.from({ length: 5 }, (_, i) => ({ i, k: 0, car: true, f: 0, s: (i * 3 % 5) * 9 })); places(G); const l = [...G].sort((a, b) => a.s - b.s).map((g) => g.l); for (let i = 1; i < l.length; i++) assert.ok(l[i] > l[i - 1], l.join()); for (const a of G) for (const b of G) if (a !== b) assert.ok(Math.hypot(a.l - b.l, a.b - b.b) > 9);
});
test('light ones alone, soldiers alone: the front is never empty and no two have the same place', () => {
  for (const ks of [[1, 1, 1], [2, 2, 2, 2, 2], [3, 3], [0, 3], [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3]]) { const G = ks.map((k, i) => ({ i, k, car: k !== 2, f: i % 3, s: i * 7 % 11 })); places(G); assert.ok(Math.min(...G.map((g) => g.b)) < 6, 'nobody in front'); for (const a of G) for (const b of G) if (a.i < b.i) assert.ok(Math.hypot(a.l - b.l, a.b - b.b) > 5, `${ks}: ${a.i} and ${b.i}`); }
});
test('waypoints: a queued formation begins where the first one ends', () => {
  const w = mk('ain-zaghra'), us = group(w, OPEN[0], OPEN[1], 0, ['tank', 'tank', 'tank', 'ifv'], 1); send(w, us, 60, -90, 'move'); send(w, us, 90, -90, 'move', { queue: true }); assert.equal(w.forms.size, 2); const F = [...w.forms.values()][1]; assert.ok(Math.hypot(F.X[F.M] - 60, F.Z[F.M] + 90) < 26); assert.ok(Math.max(...arrive(w, us, 80)) < 60); assert.ok(Math.hypot(mean(us, 'x') - 90, mean(us, 'z') + 90) < 26); assert.equal(w.forms.size, 0);
});
test('told the same twice they go on; one alone and a helicopter need no formation', () => {
  const w = mk('ain-zaghra'), us = group(w, OPEN[0], OPEN[1]); send(w, us, OPEN[2], OPEN[3]); run(w, 4); const o = us.map((u) => u.order); send(w, us, OPEN[2], OPEN[3]); assert.ok(us.every((u, i) => u.order === o[i])); send(w, us, OPEN[2], OPEN[3] - 30); assert.ok(us.every((u, i) => u.order !== o[i]));
  const v = mk('ain-zaghra'), t = v.addUnit('tank', 0, 60, -120), h = v.addUnit('heli', 0, 60, -140), h2 = v.addUnit('heli', 0, 70, -140); send(v, [t, h, h2], 60, -40); assert.equal(v.forms.size, 0); assert.ok([t, h, h2].every((u) => u.order.t === 'amove'));
});
test('they fight as always, and take their places again when it is over', () => {
  const w = mk('ain-zaghra'), us = group(w, OPEN[0], OPEN[1]), foe = w.addUnit('ifv', 1, 60, -75); send(w, us, OPEN[2], OPEN[3]); let shot = 0; w.players[0].reveals.push({ x: 60, z: -75, r: 40, until: 1e9 }); run(w, 60, () => { if (us.some((u) => u.tgt === foe.id)) shot++; return foe.dead; }); assert.ok(foe.dead && shot); const l = us.filter((u) => !u.dead), at = arrive(w, l); assert.ok(l.length > 24); assert.ok(Math.max(...at) < 60, 'last ' + Math.max(...at)); assert.ok(Math.hypot(mean(l, 'x') - OPEN[2], mean(l, 'z') - OPEN[3]) < 40);
});
test('two runs are the same to the last digit, and a match saved on the way goes on the same', () => {
  const go = () => { const w = mk('hohenfeld'), us = group(w, -150, 0); send(w, us, 150, 0); run(w, 25); return w; }, a = go(), b = go(); assert.equal(a.sum(), b.sum()); assert.ok(a.forms.size); const c = thaw(freeze(a)); run(a, 25); run(c, 25); run(b, 25); assert.equal(a.sum(), b.sum()); assert.equal(c.sum(), a.sum());
});
