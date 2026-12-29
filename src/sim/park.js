// Where new units wait. Each gets a place of its own at the rally point, in rows and looking the way it has come, or everybody would drive at the same square metre
// and push until the crowd is one lump. Methods of World, kept in a file of their own.
import { sin, cos, atan2, sq } from './dm.js';
import { cellOf } from './world.js';
import { N } from './map.js';

export const LOT = { veh: [9, 12], inf: [7, 7], across: 2, deep: 4, own: 6.5, door: 8, dump: 14 }; // metres from one to the next, places to each side, rows each way, how near somebody else's place may be, what stays free before the door, and round supplies, where trucks load
// from nearest to farthest; among equals the one that comes first here
const order = ([w, l]) => { const o = []; for (let r = -LOT.deep; r <= LOT.deep; r++) for (let c = -LOT.across; c <= LOT.across; c++) o.push([c * w, r * l]); return o.map((p, i) => [p, sq(p[0]) + sq(p[1]), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((p) => p[0]); };
const LOTS = { veh: order(LOT.veh), inf: order(LOT.inf) };
export const parking = {
  // b: the building the unit comes out of, r: the point it was told, u: the unit or the first of a squad. The point itself while it is free. Gives { x, z, a }
  lot(b, r, u) {
    const inf = u.d.cls === 'inf', a = atan2(r.x - b.x, r.z - b.z), s = sin(a), c = cos(a), d = this.door(b, 0), isle = this.lands?.[cellOf(r.z) * N + cellOf(r.x)], near = LOT.own * LOT.own * (inf ? .8 : 1), held = [];
    for (const o of this.units) { if (o.p !== u.p || o === u || o.inside || o.d.alt || o.d.cls === 'ship' || o.d.harv || u.sq && o.sq === u.sq) continue; const t = o.order, go = (t.t === 'move' || t.t === 'amove') && t.x !== undefined, x = go ? t.x : o.x, z = go ? t.z : o.z; if (sq(x - r.x) + sq(z - r.z) < 3600) held.push([x, z]); }
    for (const [p, q] of LOTS[inf ? 'inf' : 'veh']) {
      const x = r.x + c * p + s * q, z = r.z - s * p + c * q; if (isle !== undefined && this.lands[cellOf(z) * N + cellOf(x)] !== isle || sq(x - d.x) + sq(z - d.z) < LOT.door * LOT.door || held.some((h) => sq(h[0] - x) + sq(h[1] - z) < near)) continue;
      if (this.nodes.some((n) => n.amt > 0 && sq(n.x - x) + sq(n.z - z) < LOT.dump * LOT.dump)) continue;
      if (inf ? this.passAt(x, z, u) : this.stands(x, z, Math.PI / 2 - a /* that one counts its angle from the other axis */, u)) return { x, z, a };
    }
    return { x: r.x, z: r.z, a };
  },
};
