// How a soldier holds himself is part of the rules: lying down saves his life and costs him his speed. Methods of World.
//   u.pst: 0 on his feet, 1 on one knee, 2 flat on the ground.   u.low: until then somebody is shooting at him, and he stays down in the open.
//   u.cv: 0 no cover, 1 beside something (a hull, a wall, his own heap of earth), 2 behind rubble or bricks.   u.out: until then he leans out of it for his shot.
import { DT, CELL, COVER } from './data.js'; import { HALF, N } from './map.js';
export const POSE = { down: 5 /* seconds he stays down after the last bullet that came close */, up: .55 /* to get to his feet again */, crawl: 1.25 /* metres a second */, out: .8, rush: 3 /* seconds: one half gets up and runs, the other one shoots */,
  flat: [3.9, 3.3, 2.1], steep: [2.6, 2.3, 1.5], /* what is left of a bullet that comes in flat and of a shell from above, by posture */ };
const SHELL = new Set(['ap', 'heat', 'he', 'rocket', 'naval', 'demo']), PRONE = { mgun: 1, spec: 1 }, KNEEL = new Set(['at', 'aa', 'flame', 'rifle', 'eng']);
export const posture = {
  // somebody shoots at him, or close to him
  down(u, s = POSE.down) { if (u.d.cls === 'inf' && !(u.drop > 0)) u.low = Math.max(u.low || 0, this.time + s); },
  // Who has his turn to run while the others lie and shoot: the men of a squad are two halves, and squads next to each other do not all move at once
  turn(u) { return ((Math.floor(this.time / POSE.rush) + u.id + (u.sq || 0)) & 1) === 0; },
  tickPosture(u, scan) {
    const T = this.time; if (u.hole || scan && this.holes.size) this.tickHole(u); if (u.drop > 0 || u.inside || u.d.crewed) { u.pst = 0; u.cv = 0; return; } if (scan || u.cv === undefined) { const c = this.dug(u) ? 0 : this.cover(u); u.cv = c; }
    const o = u.order.t, pinned = u.sup > T, low = pinned || u.low > T, going = u.moving, told = o === 'move' || o === 'man' || o === 'enter' || o === 'dig' || o === 'refill' || o === 'load' || u.take > T; let p = 0;
    if (this.dug(u)) p = 0; else if (going) p = low && !told && !u.cv && (pinned || !this.turn(u)) ? 2 : 0; else if (u.cv) p = 1; else if (low && o !== 'dig') p = 2; else if (u.tgt) p = PRONE[u.type] || u.type === 'rifle' && u.id % 5 === 0 ? 2 : KNEEL.has(u.type) && u.id % 4 ? 1 : 0; else if (u.pst === 2 && u.low > T - 2) p = 1;
    if (u.pst === 2 && p < 2) u.rise = T + POSE.up; u.pst = p;
  },
  // trees around him
  wooded(u) { const k = Math.floor((u.z + HALF) / CELL) * N + Math.floor((u.x + HALF) / CELL); return this.block[k] === 2 && !(this.burnt?.[k] > 1); },
  // he has cover here and does not leave it to run after somebody who is out of his reach
  settled(u) { return u.d.cls === 'inf' && !!(u.cv || this.wooded(u)); },
  // how fast he may go, by posture
  gait(u, want) { if (u.rise > this.time) return 0; if (u.pst === 2) return Math.min(want, POSE.crawl); return u.sup > this.time ? want * .65 : want; },
  // what gets through to him in the open, and in cover. flat: comes in flat
  shelter(u, flat, high) { return flat ? POSE.flat[high ? 0 : u.pst || 0] /* lying down is no help against somebody who shoots from the air */ : POSE.steep[u.pst || 0]; },
  behind(u, c, how, wh) { const q = how !== 'flat' ? 'arc' : SHELL.has(wh) ? 'shell' : 'shot'; return how !== 'flat' ? POSE.steep[2] / c.arc : POSE.flat[2] / c[q] * (u.out > this.time ? COVER.out : COVER.hides); },
};
