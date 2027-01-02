// Room between vehicles that have nothing to do. Orders to one spot, or a fight that has just ended, leave a heap of hulls with barrels in each other's decks. No crew stays parked like that:
// whoever stands too tight and has open ground beside it drives a few metres off, those at the edge first and the ones in the middle once there is a way out.
// Methods of World, kept in a file of their own.
import { hyp, sq, sin, cos, atan2 } from './dm.js';
import { boxes, hullOf } from './lines.js';
import { cellOf } from './world.js';
import { N } from './map.js'; import { armyOf } from './data.js';

// tight: metres between two hulls below which it is too close; room: what it looks for between the middles of two hulls; far: how far it goes at most; tries: so often for one halt
export const ELBOW = { tight: 1.5, room: 9.6, far: 19, tries: 4, wait: 1.8, others: 25, yard: 40 }; // others: so long it waits for friends who are still on their way here
const WAYS = 16;
// On the move. room: metres between two hulls that a driver likes to have beside him; force and most: how hard he steers for it, against 1 for the way he is going; meet: whoever comes towards him within so many metres to
// the side is passed on the right; see: how far it looks ahead for that; end: so near its goal it goes straight there; home: and so near it no longer swings out for those who are parked, or the last ones circle round the others
export const ASIDE = { room: 2.8, force: .3, meet: 5.4, most: .4, see: 34, end: 14, home: 34 };

export const elbows = {
  // may this one be asked to move over? Not who was told to hold or to look a certain way, who digs, works, or has just been in a fight
  idling(u) { return u.d.cls === 'veh' && !u.d.alt && !u.d.harv && !u.d.still && !u.d.setup && !u.d.aid && !u.hold && !u.pit && !u.guest && u.front == null && !u.tgt && !u.inside && u.order.t === 'idle' && !u.path && !u.wantPath && !u.moving && this.time - (u.lastHit ?? -99) > 6; },
  elbow(u) {
    if (u.elbT > this.time || !this.idling(u)) return; if (u.elbO !== u.order) { u.elbO = u.order; u.elbN = 0; u.elbS = this.time; u.elbT = this.time + ELBOW.wait; return; } /* first everybody arrives */ u.elbT = this.time + ELBOW.wait; if (u.elbN >= ELBOW.tries) return;
    if (this.time - u.elbS < ELBOW.others && this.units.some((o) => o !== u && o.p === u.p && o.d.cls === 'veh' && !o.d.alt && !o.inside && (o.path || o.wantPath) && (o.order.t === 'move' || o.order.t === 'amove') && hyp(o.order.x - u.x, o.order.z - u.z) < ELBOW.room * 3)) return; /* who drives about in front of a bridge holds up those behind */
    const side = (o) => armyOf(this.players[o.p]), hu = hullOf(u.type, side(u)), l = [], least = u.ranked && this.players[u.p]?.level == null ? 0 : ELBOW.tight; /* where a person has put a formation everybody keeps his place in it, unless hulls touch. A computer sends one formation after another to the same spot */ let tight = false, mx = 0, mz = 0;
    this.near(u.x, u.z, ELBOW.far + ELBOW.room, (o) => { if (o === u || o.d.cls !== 'veh' || o.d.alt || o.inside) return; l.push(o); if (o.moving || this.enemy(u.p, o.p)) return; const d = hyp(o.x - u.x, o.z - u.z); if (d > 12) return; if (boxes(u, o, hu, hullOf(o.type, side(o)))[0] < least) { tight = true; mx += (u.x - o.x) / (d || 1); mz += (u.z - o.z) / (d || 1); } }); if (!tight) return; const bad = this.mined(u);
    // the nearest free place, rather away from those who stand too close. Taken is also where somebody else is driving to
    let best = null, bs = 1e9; const m = hyp(mx, mz) || 1; for (let r = 4; r <= ELBOW.far; r += 3) { for (let i = 0; i < WAYS; i++) { const a = i * 6.2832 / WAYS + (u.id % 7) * .06, sx = sin(a), sz = cos(a), x = u.x + sx * r, z = u.z + sz * r, s = r - (sx * mx + sz * mz) / m * 3; if (s >= bs || !this.roomFor(u, x, z, bad) || !this.clearWay(u, u.x, u.z, x, z, bad)) continue;
      if (l.some((o) => hyp(o.x - x, o.z - z) < ELBOW.room || (o.path || o.elbO === o.order) && hyp(o.hx - x, o.hz - z) < ELBOW.room || r > 6 && !o.moving && across(u, sx, sz, r, o))) continue; bs = s; best = { x, z }; } if (best) break; }
    u.elbN++; if (!best) return; u.hx = best.x; u.hz = best.z; this.requestPath(u, best.x, best.z);
  },
  // how much u steers to its right (or left, if less than nothing) because of o. fs, fc: the way it drives
  aside(u, o, fs, fc, hu) {
    if (this.enemy(u.p, o.p)) return 0; const x = u.x - o.x, z = u.z - o.z, lat = x * fc - z * fs, c = (fs * sin(o.hd) + fc * cos(o.hd)) * (o.bk ? -1 : 1);
    if (o.moving && c < -.5) return 0; /* see oncoming() */ if (x * x + z * z > 100 || !o.moving && sq(u.gx - u.x) + sq(u.gz - u.z) < ASIDE.home * ASIDE.home) return 0;
    const ho = hullOf(o.type, armyOf(this.players[o.p])); if (Math.abs(lat) < (hu[0] + ho[0]) * .5 && c > .5) return 0; /* one behind the other: that is a matter for the brake */ const g = boxes(u, o, hu, ho)[0]; return g >= ASIDE.room ? 0 : ASIDE.force * Math.min(1, (ASIDE.room - g) / ASIDE.room) * (lat < 0 ? -1 : 1);
  },
  // the same for whoever comes towards it. Two trucks close in on each other at twenty metres a second, so a driver looks far ahead for that, but only four times a second.
  // fs, fc: the way to go, not the way the hull looks: that one turns as soon as it steers, and whoever is thirty metres ahead would seem to be far off to the side
  oncoming(u, fs, fc) {
    if (!u.d.harv && sq(u.gx - u.x) + sq(u.gz - u.z) < ASIDE.home * ASIDE.home) return 0; let k = 0; this.near(u.x, u.z, ASIDE.see, (o) => { if (o === u || !o.moving || o.d.cls !== 'veh' || o.d.alt || o.inside || this.enemy(u.p, o.p) || (fs * sin(o.hd) + fc * cos(o.hd)) * (o.bk ? -1 : 1) > -.5) return; const x = u.x - o.x, z = u.z - o.z, lat = x * fc - z * fs; if (x * fs + z * fc > 0 || Math.abs(lat) > ASIDE.meet) return;
      const v = ASIDE.most * Math.min(1, (ASIDE.meet - Math.abs(lat)) / 2) * (lat < -1.2 ? -1 : 1); if (Math.abs(v) > Math.abs(k)) k = v; }); return k;
  },
  // One vehicle is sent to a spot. Is it promised to a friend already, or does one stand there, it gets the nearest free place instead of driving into the heap
  spotFor(u, x, z, yard) { /* yard: where a computer gathers its army. There is room all round, and it looks further */
    const far = yard ? ELBOW.yard : ELBOW.far;
    if (u.d.cls !== 'veh' || u.d.alt || u.d.harv || u.d.deploy || !yard && (u.d.still || u.d.setup) && this.players[u.p]?.level != null /* a computer reckons to the metre from where its guns still reach */) return { x, z }; const l = []; for (const o of this.units) { if (o === u || o.d.cls !== 'veh' || o.d.alt || o.inside || o.pit || this.enemy(u.p, o.p)) continue; const t = o.order, go = (t.t === 'move' || t.t === 'amove') && t.x !== undefined; if (!go && o.moving && !o.elbO) continue; const px = go ? t.x : o.x, pz = go ? t.z : o.z; if (hyp(px - x, pz - z) < far + ELBOW.room) l.push([px, pz]); }
    const free = (a, b) => l.every((q) => hyp(q[0] - a, q[1] - b) >= ELBOW.room - .5); if (free(x, z)) return { x, z }; const from = atan2(u.x - x, u.z - z), bad = this.mined(u);
    for (let r = ELBOW.room - .4; r <= far; r += 3) for (let i = 0; i < WAYS; i++) { const a = from + (i & 1 ? 1 : -1) * (i + 1 >> 1) * 6.2832 / WAYS, px = x + sin(a) * r, pz = z + cos(a) * r; if (free(px, pz) && this.roomFor(u, px, pz, bad) && this.clearWay(u, x, z, px, pz, bad)) return { x: px, z: pz }; } /* the side it comes from first */ return { x, z };
  },
  // Several sent to the same point one after another: each has a place by now, in the order of the clicks. Two of them change places where that makes their ways shorter, so that
  // whoever is ahead goes to the far side and nobody has to squeeze through those who stand already. So do two of the same kind in a formation (g) on the last stretch
  trade(u, o) {
    if (u.d.cls !== 'veh' || u.d.alt || u.d.still || u.tgt || !u.path || o.qx !== undefined && o.fix || u.tradeT > this.time || hyp(o.x - u.x, o.z - u.z) < ASIDE.end) return; u.tradeT = this.time + 1; let b = null, bs = 60;
    for (const e of this.units) { const q = e.order; if (e === u || e.p !== u.p || q.t !== o.t || (o.g ? q.g !== o.g || q.f || e.type !== u.type : q.qx !== o.qx || q.qz !== o.qz || q.fix) || e.d.cls !== 'veh' || e.d.alt || e.d.still || e.tgt || !e.path || e.inside) continue; const s = sq(u.x - o.x) + sq(u.z - o.z) + sq(e.x - q.x) + sq(e.z - q.z) - sq(u.x - q.x) - sq(u.z - q.z) - sq(e.x - o.x) - sq(e.z - o.z); if (s > bs) { bs = s; b = e; } }
    if (!b) return; const q = b.order, { x, z, a } = o; o.x = q.x; o.z = q.z; q.x = x; q.z = z; if (o.g) { o.a = q.a; q.a = a; } for (const e of [u, b]) { e.hx = e.order.x; e.hz = e.order.z; e.order.tries = 1; this.requestPath(e, e.hx, e.hz); } b.tradeT = this.time + 1;
  },
  // nothing solid between the two: a free place behind a wall or over the river would mean a drive round half the map
  clearWay(u, ax, az, bx, bz, bad) { const n = Math.ceil(hyp(bx - ax, bz - az) / 2); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (!this.passAt(x, z, u) || bad?.has(cellOf(z) * N + cellOf(x))) return false; } return true; },
  // the hull as it is drawn stands there, looking that way, without a corner in a wall
  hullFits(u, x = u.x, z = u.z, hd = u.hd) { const [w, l] = hullOf(u.type, armyOf(this.players[u.p])), s = sin(hd), c = cos(hd); for (const f of [-1, 1]) for (const q of [-1, 1]) { const a = f * (l - .3), b = q * (w - .2); if (!this.passAt(x + s * a + c * b, z + c * a - s * b, u)) return false; } return true; },
  // level ground for the whole hull, not half in a wall, not on a supply dump, and not in a minefield (bad: the squares with mines that this side knows of)
  roomFor(u, x, z, bad) { for (const [f, s] of [[0, 0], [3.8, 0], [-3.8, 0], [0, 3.8], [0, -3.8]]) if (!this.passAt(x + f, z + s, u) || bad?.has(cellOf(z + s) * N + cellOf(x + f))) return false; return !this.nodes.some((n) => n.amt > 0 && hyp(n.x - x, n.z - z) < 13); },
};
// does somebody stand in the way there? Those it touches now do not count, or nobody would ever get out
const across = (u, sx, sz, r, o) => { const x = o.x - u.x, z = o.z - u.z, a = x * sx + z * sz; return a > 4.5 && a < r && Math.abs(x * sz - z * sx) < 3.6; };
