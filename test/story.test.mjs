// The texts about the places, and the world map they are shown on
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { MAPS } from '../src/sim/map.js'; import { BRIEF } from '../src/ui/brief.js'; import { LAND, LAKES, SIDES, FRONT, TAKEN, TOWNS } from '../src/ui/coast.js';
const inside = (P, [x, y]) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) k = !k; } return k; };
const off = (Q, [x, y]) => { let m = 1e9; const c = Math.cos(y * Math.PI / 180); for (const P of Q) for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ax = (P[i][0] - x) * c, ay = P[i][1] - y, dx = (P[j][0] - x) * c - ax, dy = P[j][1] - y - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(ax + t * dx, ay + t * dy)); } return m; };
const land = (p) => LAND.some((P) => inside(P, p)) && !LAKES.some((P) => inside(P, p)), side = (p) => { const t = TAKEN.find((q) => inside(q.at, p)); return t ? t.by : SIDES.findIndex((l) => l.some((P) => inside(P, p))); };

test('every battlefield has its place, its operation and its briefing, in the story as well', () => {
  assert.deepEqual(Object.keys(BRIEF).sort(), MAPS.map((m) => m.id).sort()); const story = fs.readFileSync(new URL('../docs/story.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  for (const m of MAPS) { const b = BRIEF[m.id]; assert.ok(b.desc.length > 80 && b.desc.length <= 260, `${m.id}: ${b.desc.length}`); assert.ok(b.brief.length >= 300 && b.brief.length <= 600, `${m.id}: ${b.brief.length}`); assert.ok(b.op.length <= 24 && b.place.length <= 32); assert.match(story, new RegExp(`\\*\\*${m.name}\\*\\*`), m.name); for (const o of b.op.split(' / ')) { assert.ok(b.brief.includes(o), `${m.id}: ${o}`); assert.ok(story.includes(o), o); }
    for (const [a, h] of [[b.at[1], 'N'], [Math.abs(b.at[0]), b.at[0] < 0 ? 'W' : 'E']]) assert.ok(story.includes(`${a} ${h}`), `${m.id}: ${a} ${h}`); }
});

test('texts do not sound like a machine: no dashes, no contrast for weight, no trailer words', () => {
  const bad = /[—–]|\bnot (just|only|merely)\b|\bisn.t\b.{0,40}\bit.s\b|\b(relentless|unforgiving|brutal|crucible|looms|testament|vibrant|pivotal|crucial|delve)\b|, (ensuring|marking|turning|making) /i; assert.match('It is not just a river', bad);
  for (const [k, b] of Object.entries(BRIEF)) for (const t of [b.desc, b.brief]) assert.doesNotMatch(t, bad, k); const tips = [...fs.readFileSync(new URL('../src/sim/data.js', import.meta.url), 'utf8').matchAll(/tip: (?:'([^']*)'|\[([^\]]*)\])/g)].map((m) => m[1] ?? m[2]); assert.ok(tips.length > 80); for (const t of tips) assert.doesNotMatch(t, bad); assert.doesNotMatch(fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8').replace(/https?:\S+/g, ''), bad);
});

test('the world map: towns stand on land, places near it, and the front runs between the two sides', () => {
  for (const t of TOWNS) assert.ok(land(t.at) || off(LAND, t.at) < .25, t.n); for (const p of [[3, 56], [19, 56], [34, 43.5], [-30, 50], [50, 40]]) assert.ok(!land(p), 'sea at ' + p); for (const [k, b] of Object.entries(BRIEF)) assert.ok(land(b.at) || off(LAND, b.at) < 1.5, k);
  assert.equal(side([37.6, 55.8]), 1); assert.equal(side([2.3, 48.9]), 0); assert.equal(side([18, 59.3]), -1); assert.equal(side([10, 53.6]), 0, 'Hamburg is held'); assert.equal(side([10.7, 53.87]), 1, 'Lübeck is not'); assert.equal(side([16.4, 48.2]), 1, 'nor Vienna');
  let n = 0; for (const P of FRONT) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = [-(b[1] - a[1]) / l * .12, (b[0] - a[0]) / l * .12], left = [m[0] + w[0], m[1] + w[1]], right = [m[0] - w[0], m[1] - w[1]]; if (land(left)) { assert.notEqual(side(left), 0, 'the Pact is on the left hand at ' + m); n++; } if (land(right)) assert.notEqual(side(right), 1, 'and the west on the right at ' + m); } assert.ok(n > 25, n);
});
