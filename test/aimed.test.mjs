// "Fire at that spot": every unit with something to shoot at the ground does it, whether anybody can be seen there or not.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { MAPS } from '../src/sim/map.js'; import { UNITS, WEAPONS } from '../src/sim/data.js'; import { exec, check } from '../src/sim/cmd.js';
const make = () => { const w = new World({ map: MAPS[5], seed: 5, credits: 90000, players: [{ faction: 0, color: 0, level: null, team: 0, name: 'A' }, { faction: 1, color: 1, level: null, team: 1, name: 'B' }] }); for (const u of w.units.slice()) w.remove(u); return w; };
const run = (w, s, f) => { for (let i = 0; i < s * 20; i++) { w.step(); for (const e of w.events) f?.(e); w.events.length = 0; } };
// open ground with room all around, on dry land or in deep water
const place = (w, t, x, z) => { const c = w.freeNear(x, z, t, 30, false); return c; };
const LAND = Object.keys(UNITS).filter((t) => { const d = UNITS[t]; return d.cls !== 'ship' && !d.role && !d.setup && d.w.some((k) => WEAPONS[k].g && !WEAPONS[k].soft); });
test('soldiers, vehicles and helicopters all fire at a place, and hurt who is hidden there', () => {
  assert.ok(LAND.length >= 18, LAND.join()); const bad = [];
  for (const t of LAND) { const w = make(), a = place(w, t, -60, 0), u = w.addUnit(t, 0, a.x, a.z), g = w.ground(u), c = place(w, 'heavy', a.x + g.range * 1.3, a.z), v = w.addUnit('truck', 1, c.x, c.z); let n = 0, off = 0; w.players[0].vis.fill(0); const ok = exec(w, 0, ['order', [u.id], { t: 'fire', x: v.x, z: v.z }]); v.hp = v.mhp = 1e6; const h = v.hp; v.order = { t: 'guard', x: v.x, z: v.z }; const X = v.x, Z = v.z;
    run(w, 40, (e) => { if (e.t === 'fire' && e.e === u) { n++; if (Math.hypot(e.x - X, e.z - Z) > 1) off++; } }); if (!ok || !n || off || u.order.t !== 'fire' && !(u.d.ammo && n >= u.d.ammo) /* a helicopter goes for more when it is empty */ || !(v.hp < h)) bad.push(`${t}: ${n} shots, ${off} elsewhere, ${u.order.t}, ${h - v.hp} damage`); }
  assert.deepEqual(bad, []);
});
test('an empty place is fired at too, with the gun kept on it, until the next order in line', () => {
  const w = make(), a = place(w, 'tank', -60, 0), u = w.addUnit('tank', 0, a.x, a.z); u.hd = u.tur = 3; const x = a.x + 20, z = a.z; let n = 0; exec(w, 0, ['order', [u.id], { t: 'fire', x, z }]); run(w, 20, (e) => { if (e.t === 'fire') n++; }); assert.ok(n >= 6, `${n} shots`); assert.ok(Math.abs(Math.atan2(Math.sin(u.tur - Math.atan2(x - u.x, z - u.z)), Math.cos(u.tur - Math.atan2(x - u.x, z - u.z)))) < .02, 'the turret points there'); assert.equal(u.order.t, 'fire');
  exec(w, 0, ['order', [u.id], { t: 'move', x: a.x, z: a.z + 20, queue: true }]); run(w, 14); assert.notEqual(u.order.t, 'fire', 'the queued order had its turn');
});
test('a machine gun fires whole bursts at a place, not single rounds', () => {
  const w = make(), a = place(w, 'mgun', -60, 0), u = w.addUnit('mgun', 0, a.x, a.z), g = w.ground(u); let n = 0; exec(w, 0, ['order', [u.id], { t: 'fire', x: a.x + 15, z: a.z }]); run(w, 10, (e) => { if (e.t === 'fire') n++; }); assert.ok(g.burst > 1 && n > 10 / g.cd * g.burst * .7, `${n} rounds`);
});
test('a gun with a least distance backs off first, and a howitzer hits where it was told', () => {
  const w = make(), a = place(w, 'arty', -60, 0), u = w.addUnit('arty', 0, a.x, a.z), x = a.x + 6, z = a.z; let near = 0, n = 0; exec(w, 0, ['order', [u.id], { t: 'fire', x, z }]); run(w, 45, (e) => { if (e.t === 'blast') { n++; if (Math.hypot(e.x - x, e.z - z) < 6) near++; } }); assert.ok(n >= 2 && near === n, `${near} of ${n}`); assert.ok(Math.hypot(u.x - x, u.z - z) >= WEAPONS.how.min);
});
test('men in a trench stay in it while they fire at a place in reach', () => {
  const w = make(), a = place(w, 'mgun', -60, 0), u = w.addUnit('mgun', 0, a.x, a.z); u.hold = 7; exec(w, 0, ['order', [u.id], { t: 'fire', x: a.x + 15, z: a.z }]); assert.equal(u.hold, 7); exec(w, 0, ['order', [u.id], { t: 'fire', x: a.x + 60, z: a.z }]); assert.equal(u.hold, 0);
});
test('ships and attack planes do it as well, fighters and engineers do not', () => {
  const w = make(); for (const t of ['eng', 'aa', 'truck']) { const u = w.addUnit(t, 0, -60, 0); exec(w, 0, ['order', [u.id], { t: 'fire', x: 0, z: 0 }]); assert.equal(u.order.t, 'idle', t); }
  for (const [t, want] of [['cas', 'fire'], ['bomber', 'amove'], ['fighter', 'idle'], ['scud', 'shell'], ['frigate', 'fire'], ['cruiser', 'fire']]) { const u = w.addUnit(t, 0, -60, 0); exec(w, 0, ['order', [u.id], { t: 'fire', x: 0, z: 0 }]); assert.equal(u.order.t, want, t); }
  const u = w.addUnit('cas', 0, -100, 0); Object.assign(u, { ph: 'fly', alt: 17, y: 20, fuel: 200, spd: 30, hd: Math.PI / 2, base: 0 }); let n = 0; w.players[0].vis.fill(1); w.setOrder(u, { t: 'fire', x: 0, z: 0 }); for (let i = 0; i < 400; i++) { w.players[0].vis.fill(1); w.strafe(u, u.order, i % 6 === 0); for (const e of w.events) if (e.t === 'fire' && e.e === u) { n++; assert.ok(Math.hypot(e.x, e.z) < .1); } w.events.length = 0; } assert.ok(n > 0, 'the plane fired');
});
test('the command needs a place', () => { assert.equal(check(['order', [5], { t: 'fire' }]), null); assert.equal(check(['order', [5], { t: 'fire', x: 1e4, z: 0 }]), null); assert.ok(check(['order', [5], { t: 'fire', x: 1, z: 2 }])); });
