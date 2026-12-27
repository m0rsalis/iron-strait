// A tower that units stand behind is cut open. Once it has been open for a while it goes into the kept landscape (src/render/entities.js),
// and it must come out again when it closes: a tower that stays cut, or one that is there twice, would be seen at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Entities, OPEN, shown } from '../src/render/entities.js';
import { lib, useDetail } from '../src/render/models.js';
import { Kit } from '../src/render/kit.js';

// the towers are files the browser loads; here a plain block of forty metres stands in for them
useDetail(() => { const k = new Kit(); k.box(12, 40, 12, 0, 0, 0, lib.M.conc); const g = k.geo(); g.setIndex([...Array(g.attributes.position.count).keys()]); return { parts: [{ geo: g }], h: 40, isB: 1 }; });

const make = () => { const jobs = [], e = Object.create(Entities.prototype); Object.assign(e, { kept: new Map(), plate: { change: (r, apply, done) => jobs.push([apply, done]) }, dmg: () => 0, color: () => new THREE.Color(), rect: () => [0, 0, 1, 1] });
  const b = { id: 7, type: 'high', p: -1, build: 1, x: 0, y: 0, z: 0, hp: 1, mhp: 1, d: { neutral: 1, w: 3, h: 3, tall: 40 } }, s = { M: new THREE.Matrix4(), hide: 0, cut: 0 }, lk = { f: 0, sw: [1, 0, 0, 0] };
  e.b = b; return { e, b, s, lk, jobs, go: () => { e.keep(b, s, lk); for (const [a, d] of jobs.splice(0)) { a(); d?.(); } return e.kept.get(7); } }; };

test('in quiet a tower slides, and is kept again only once it has been open for a while', () => {
  const q = (s, cut) => shown(s, cut, false); assert.equal(q({ hide: 0 }, 0), 'shut'); assert.equal(q({ hide: 1, live: false, kept: 'x' }, 0), '', 'has to slide open');
  assert.equal(q({ hide: 1, live: true, kept: '', cut: OPEN - 1 }, 1), '', 'too soon'); assert.equal(q({ hide: 1, live: true, kept: '', cut: OPEN + 1 }, .9), '', 'still opening'); assert.equal(q({ hide: 1, live: true, kept: '', cut: OPEN + 1 }, 1), 'cut'); assert.equal(q({ hide: 1, live: false, kept: 'x|cut', cut: 0 }, 1), 'cut', 'stays kept'); assert.equal(q({ hide: 0, live: false, kept: 'x|cut' }, 1), '', 'has to slide shut');
});
test('in a fight one kept picture takes the place of the other, and the tower is never drawn live', () => {
  const { e, s, lk, jobs, go } = make(); go(); e.plate.war = true; for (let i = 0; i < 6; i++) { s.hide = 1 - (i & 1); const r = go(); assert.equal(s.live, false); assert.equal(r.sw[1], s.hide, 'the picture'); assert.equal(lk.sw[1], s.hide, 'and what is known of it'); assert.equal(!!r.parts.some((p) => p[0] === 'n'), !!s.hide); go(); assert.equal(s.live, false); }
  // the units leave again before the open picture is finished, and the fight ends in between: still no gap
  s.hide = 1; e.keep(e.b, s, lk); e.plate.war = false; s.hide = 0; e.keep(e.b, s, lk); for (const [a, d] of jobs.splice(0)) { a(); d?.(); } const r = e.kept.get(7); assert.ok(r); assert.equal(r.sw[1], 0); assert.equal(s.live, false); assert.equal(lk.sw[1], 0);
});
test('in quiet, closed, opening, open, closing, closed: kept, live, kept with its rooms, live, kept', () => {
  const { s, lk, go } = make(); let r = go(); assert.ok(r); assert.equal(s.live, false); assert.equal(r.solid, true); assert.ok(!r.parts.some((p) => p[0] === 'n'));
  s.hide = 1; assert.equal(go(), undefined); assert.equal(s.live, true);
  lk.sw[1] = 1; s.cut = 1; assert.equal(go(), undefined, 'not at once'); assert.equal(s.live, true);
  s.cut = OPEN + .1; r = go(); assert.equal(s.live, false); assert.equal(r.sw[1], 1); assert.equal(r.solid, false, 'the quick paint cannot cut'); assert.ok(r.parts.some((p) => p[0] === 'n'), 'the rooms belong to it');
  s.hide = 0; s.cut = 0; assert.equal(go(), undefined); assert.equal(s.live, true);
  lk.sw[1] = 0; r = go(); assert.equal(s.live, false); assert.equal(r.sw[1], 0); assert.equal(r.solid, true);
});
