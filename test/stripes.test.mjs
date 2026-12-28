// One stripe for each rank, wherever a unit shows it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripes } from '../src/ui/stripes.js';
import { World } from '../src/sim/world.js';
import { MAPS } from '../src/sim/map.js';
import { UNITS } from '../src/sim/data.js';
test('a rank is one stripe, no rank is none', () => {
  for (const rank of [0, 1, 2]) { let begun = 0; const x = { beginPath() { begun = 0; }, moveTo() { begun++; }, lineTo() {}, stroke() { assert.equal(begun, rank); this.drawn = true; } }; stripes(x, rank, 10, 10); assert.equal(!!x.drawn, rank > 0); }
  const hud = readFileSync(new URL('../src/ui/hud.js', import.meta.url), 'utf8'); assert.equal(hud.match(/stripes\(x, e\.rank/g).length, 3, 'bar, squad and idle unit'); assert.doesNotMatch(hud, /<=? *e\.rank/, 'stripes drawn by hand');
});
test('with a Division HQ every second armed crew arrives with one stripe, planes too; without it nobody does', () => {
  for (const school of [true, false]) { const w = new World({ map: MAPS[0], seed: 3, credits: 90000, players: [0, 1].map((i) => ({ faction: i, color: i, level: null, name: 'p' + i })) }), p = w.players[0], { x, z } = p.start, put = (t, d) => { for (let r = 4; r < 60; r += 2) for (let a = 0; a < 48; a++) { const cx = Math.floor((x + Math.cos(a / 48 * 6.283) * r + 288) / 4), cz = Math.floor((z + Math.sin(a / 48 * 6.283) * r + 288) / 4); for (let f = 0; f < (t === 'hangar' ? 4 : 1); f++) if (w.canPlace(0, t, cx, cz, f)) return w.addBuilding(t, 0, cx, cz, true, f); } assert.fail('no room for ' + t); };
    put('power'); put('barracks'); put('factory'); put('airport'); put('runway'); put('hangar'); if (school) put('tech'); w.refreshPlayers(); const plane = Object.keys(UNITS).find((k) => UNITS[k].role && UNITS[k].side !== 1), made = (t) => { const s = new Set(w.units); w.deliver(p, t); return w.units.filter((u) => !s.has(u)); };
    for (const t of ['rifle', 'tank', plane]) for (const n of [0, 1]) { const l = made(t); assert.ok(l.length, t + ' was not made'); for (const u of l) assert.equal(u.rank, school ? n : 0, t); } }
});
