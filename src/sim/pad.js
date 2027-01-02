// Helicopters at their heliport. They all used to come down on the same few metres, through one another and onto the roof of the hall. Now everybody gets a place of his own: first the painted
// pad, then open ground beside the heliport where the crews bring fuel and ammunition to. Who finds no place free hangs in the air beside it, whoever has waited longest comes down next, and who is ready
// makes room at once. With more than one heliport they go where it is quickest. Methods of World, kept in a file of their own.
//   order rearm: pad: id of the heliport, spot: which of its places, or -1 while there is none; ring: where it hangs in the air until then; came: since when
import { hyp, sq, sin, cos } from './dm.js';
import { DT } from './data.js';
import { cellOf } from './world.js';
import { N } from './map.js';
import { FACE } from './works.js';

// rotor: metres between two places; near: from so far off one asks for a place, those further away would only keep it empty; most: places beside one heliport; ring: how far from its middle those hang who wait,
// gap: and how far from each other; low: above this height whoever takes off has left his place; long: about so many seconds one stays down; look: seconds between two looks at the other heliports
export const PAD = { rotor: 13, near: 46, most: 4, ring: 31, gap: 13.5, low: 6, long: 12, look: 3 };
// seen from the middle of the building, before it is turned: the pad as it is painted (pad() in render/real.js), then round it. Those further out are for a base with little room
const PLACES = [[5.2, 2.8], [18.4, 2.8], [-17, 2.8], [5.2, -15], [18.4, -10.4], [-17, -10.4], [-8, -15], [5.2, 16], [-8, 16], [18.4, 16], [-17, 16], [31.6, 2.8], [-30.2, 2.8], [5.2, -28.2], [18.4, -23.6], [-8, -28.2], [31.6, -10.4], [-30.2, -10.4], [5.2, 29.2], [-8, 29.2]], LAND = { d: { loc: 'wheel' } };
const flies = (u) => u.d.alt && !u.d.role && !u.inside && !u.dead;
export const padding = {
  // it is at a heliport, or on its way there, and has no place to come down on yet
  circles(u) { return u.order.t === 'rearm' && u.order.pad > 0 && !(u.order.spot >= 0); },
  heliports(p) { return this.blds.filter((b) => b.p === p && b.type === 'airfield' && b.build >= 1 && !b.dead); },
  padAt(b, i) { const [s, c] = FACE[b.face || 0], [x, z] = PLACES[i]; return { x: b.x + x * c + z * s, z: b.z - x * s + z * c }; },
  // the places one can come down on, the pad first. Beside it only on open ground: not in a wood, on a road, in the supplies or close to a wall
  padPlaces(b) {
    if (b.padT > this.time) return b.padL; b.padT = this.time + 5; const l = b.padL = [0]; for (let i = 1; i < PLACES.length && l.length < PAD.most; i++) { const { x, z } = this.padAt(b, i); let ok = this.roomFor(LAND, x, z, null); for (const [f, s] of [[0, 0], [5, 5], [5, -5], [-5, 5], [-5, -5]]) { const k = cellOf(z + s) * N + cellOf(x + f); if (ok && (!this.passAt(x + f, z + s, LAND) || this.map.roadCell[k] || this.tops?.[k] > 4)) ok = false; } if (ok) l.push(i); }
    return l;
  },
  // who has this place: whoever has been given it, or has not lifted off it yet
  padTaken(b, i, u) { const { x, z } = this.padAt(b, i); return this.units.some((o) => o !== u && flies(o) && (o.order.t === 'rearm' && o.order.pad === b.id && o.order.spot === i || o.alt < PAD.low && sq(o.x - x) + sq(o.z - z) < 64)); },
  padFree(b, u) { for (const i of this.padPlaces(b)) if (!this.padTaken(b, i, u)) return i; return -1; },
  // those who are on their way there and have no place yet
  padQueue(b, u) { return this.units.filter((o) => o !== u && o.p === u.p && flies(o) && o.order.t === 'rearm' && o.order.pad === b.id && !(o.order.spot >= 0)); },
  // the heliport where it will be ready first: the way there, and everybody before it at his place
  choosePad(u, L) { let b = null, bs = 1e9; for (const q of L) { const n = this.units.filter((o) => o !== u && flies(o) && o.order.t === 'rearm' && o.order.pad === q.id).length, m = this.padPlaces(q).length, s = hyp(q.x - u.x, q.z - u.z) / u.d.speed + Math.max(0, n + 1 - m) / m * PAD.long + n * .1 + (q.id === u.order.pad ? -2 : 0); if (s < bs) { bs = s; b = q; } } return b; },
  // a free piece of air beside the heliport, the nearest one
  ringAt(b, k) { const n = Math.floor(6.2832 * PAD.ring / PAD.gap), r = PAD.ring + (k / n | 0) * PAD.gap, a = k % n * 6.2832 / n; return { x: b.x + sin(a) * r, z: b.z + cos(a) * r }; },
  ringFree(b, u) {
    const l = this.units.filter((o) => o !== u && flies(o) && !(o.order.spot >= 0)).map((o) => (o.order.ring >= 0 && o.order.t === 'rearm' && this.ents.get(o.order.pad) ? this.ringAt(this.ents.get(o.order.pad), o.order.ring) : o.order.t === 'move' ? o.order : o)); for (const i of this.padPlaces(b)) l.push(this.padAt(b, i)); let best = 0, bd = 1e9;
    for (let k = 0; k < 42; k++) { const q = this.ringAt(b, k), d = sq(q.x - u.x) + sq(q.z - u.z) + (k > 13 ? 1e4 * (k / 14 | 0) : 0); if (d < bd && this.passAt(q.x, q.z, u) && !l.some((o) => sq(o.x - q.x) + sq(o.z - q.z) < 144)) { bd = d; best = k; } } return best;
  },
  tickPad(u, o, scan) {
    const L = this.heliports(u.p); if (!L.length) { // none left: the crew helps itself, slowly, and not to everything
      o.pad = 0; o.spot = -1; if (u.path || u.wantPath) return; if (!u.d.ammo) return this.nextOrder(u); u.ammo = Math.min(u.d.ammo, u.ammo + Math.max(.25, u.d.ammo / 48) * DT); if (u.ammo >= Math.max(4, u.d.ammo / 3)) this.nextOrder(u); return; }
    let b = L.find((q) => q.id === o.pad); if (!b || !(o.spot >= 0) && !(o.look > this.time)) { o.look = this.time + PAD.look; const q = this.choosePad(u, L); if (q !== b) { b = q; o.pad = b.id; o.spot = o.ring = -1; o.came = 0; } }
    if (o.spot > 0 && !this.padPlaces(b).includes(o.spot)) o.spot = -1; // somebody has built on it
    if (!(o.spot >= 0) && hyp(b.x - u.x, b.z - u.z) < PAD.near) {
      o.came ||= this.time; if (!this.padQueue(b, u).some((q) => q.order.came && (q.order.came < o.came || q.order.came === o.came && q.id < u.id))) { const i = this.padFree(b, u); if (i >= 0) { o.spot = i; o.ring = -1; const c = this.padAt(b, i); this.requestPath(u, c.x, c.z); return; } }
    }
    if (o.spot >= 0) {
      const c = this.padAt(b, o.spot), d = hyp(c.x - u.x, c.z - u.z); if (u.path || u.wantPath) return; if (d > 4 && (o.tries = (o.tries || 0) + 1) < 40) return this.requestPath(u, c.x, c.z);
      if (d > .1) { const m = Math.min(d, 2.5 * DT); u.x += (c.x - u.x) / d * m; u.z += (c.z - u.z) / d * m; this.hashMove(u); } if (u.alt >= 3) return;
      if (u.d.ammo) u.ammo += Math.max(2.2, u.d.ammo / 6) * DT; u.hp = Math.min(u.mhp, u.hp + 22 * DT); if (!this.refill(u) || !(u.ammo >= (u.d.ammo || 0)) || u.hp <= u.mhp * .95) return; u.ammo = u.d.ammo || 0;
      // ready: back to what it was doing, and if there is nothing it does not stay above the place the next one needs
      if (o.back) return this.setOrder(u, o.back); if (u.queue.length) return this.nextOrder(u); const r = this.ringAt(b, this.ringFree(b, u)); return this.setOrder(u, { t: 'move', x: r.x, z: r.z });
    }
    if (!(o.ring >= 0)) { o.ring = this.ringFree(b, u); const c = this.ringAt(b, o.ring); return this.requestPath(u, c.x, c.z); } if (u.path || u.wantPath) return; if (scan) { const c = this.ringAt(b, o.ring); if (hyp(c.x - u.x, c.z - u.z) > 7) this.requestPath(u, c.x, c.z); }
  },
};
