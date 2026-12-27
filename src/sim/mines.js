// Mine layers, on land and at sea. A layer carries a few fields and fills up at home; it also finds what the other side has laid and clears it.
// The fields themselves are buildings that nobody bumps into (mines, seamines). Methods of World, kept in a file of their own.
import { hyp } from './dm.js';
import { DT, BUILDINGS, CELL } from './data.js';
import { N, HALF } from './map.js';
import { cellOf, cellPos } from './world.js';

// seconds to lay a field, to clear one, to take one on board, and what one costs; how far from its post an idle layer goes to clear, and how close to one it stops
export const MINE = { lay: 3.5, clear: 4.5, fill: 5, price: 110, seek: 46, reach: 5.5 };
const HOME = { veh: ['factory', 'hq', 'repair'], ship: ['yard'] };

export const sapping = {
  // the nearest building where a layer takes mines on board, and how near it has to come
  rackHome(u) { let b = null, bd = 1e9; const l = HOME[u.d.cls]; for (const q of this.blds) if (q.p === u.p && q.build >= 1 && l.includes(q.type)) { const d = hyp(q.x - u.x, q.z - u.z); if (d < bd) { bd = d; b = q; } } return b && { b, d: bd, R: u.d.cls === 'ship' ? 27 : b.r + 9 }; },
  // may a field lie here? Nothing in the way, ground that has been seen, and at sea no other field
  fieldOk(p, type, cx, cz) {
    const d = BUILDINGS[type]; if (cx < 1 || cz < 1 || cx + d.w > N - 1 || cz + d.h > N - 1) return false; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const k = (cz + j) * N + cx + i; if (d.afloat ? !this.wet[k] || this.owner[k] || !p.seen[k] : !this.cellOk(p, cx + i, cz + j)) return false; }
    return !d.afloat || !this.blds.some((b) => b.d.afloat && this.visible(p.id, b) && Math.abs(b.cx - cx) < d.w && Math.abs(b.cz - cz) < d.h);
  },
  // the free place nearest to a point, as the first square of the field
  fieldSpot(p, type, x, z) { const d = BUILDINGS[type], X = cellOf(x - (d.w - 1) * CELL / 2), Z = cellOf(z - (d.h - 1) * CELL / 2); let best = null, bd = 1e9; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const q = i * i + j * j; if (q < bd && this.fieldOk(p, type, X + i, Z + j)) { bd = q; best = [X + i, Z + j]; } } return best; },
  // the squares to go round, or null: a side's own fields, and those of the enemy it knows of. Soldiers do
  // not set off the enemy's, so they mind only their own
  mined(u) { let s = null; const sea = u.d.cls === 'ship'; for (const b of this.blds) if (b.d.hidden && !b.d.afloat === !sea && (this.enemy(u.p, b.p) ? b.spotted & 1 << u.p && u.d.cls !== 'inf' : b.p >= 0)) { s ||= new Set(); const e = this.enemy(u.p, b.p) ? 1 : 0; for (let j = -e; j < b.d.h + e; j++) for (let i = -e; i < b.d.w + e; i++) s.add((b.cz + j) * N + b.cx + i); } return s; },
  // whoever has the eyes or the instruments for it finds hidden fields
  spotMines() {
    for (const m of this.blds) if (m.d.hidden && m.p >= 0) {
      this.near(m.x, m.z, 50, (u, q) => { const r = m.d.afloat ? (u.d.cls === 'ship' ? u.d.finds || u.d.sonar && 20 : 0) : u.d.cls === 'ship' ? 0 : u.d.finds || u.d.eng && 16; if (r && q < r * r && this.enemy(u.p, m.p)) m.spotted |= this.teamBits(u.p); });
      if (!m.d.afloat) for (const b of this.blds) if (b.d.detect && b.build >= 1 && b.p >= 0 && this.enemy(b.p, m.p) && hyp(b.x - m.x, b.z - m.z) < b.d.detect) m.spotted |= this.teamBits(b.p);
    }
  },
  // a hull or a track sets one off
  tickMines(b) {
    let hit = null; const sea = b.d.afloat; this.near(b.x, b.z, sea ? 13 : 5.6, (u) => { if (!hit && u.d.cls === (sea ? 'ship' : 'veh') && this.enemy(b.p, u.p) && this.distTo(u, b) < u.d.r * .5) hit = u; }); if (!hit) return;
    b.wait = this.time + (sea ? 1.7 : .7); if (sea) this.blast(hit.x, hit.z, 5, 480, 'torp', b.p, 'seamine', b, hit); else this.blast(hit.x, hit.z, 3.6, 420, 'mine', b.p, 'mine', b, hit); b.spotted |= hit.p >= 0 ? this.teamBits(hit.p) : 0; b.hp -= b.mhp / b.d.charges; if (b.hp <= 1) this.remove(b);
  },
  // the enemy field a layer should see to: near its post when it has nothing to do, right in front of it when it is on its way
  nextField(u) { const go = u.order.t !== 'idle', x = go ? u.x : u.hx, z = go ? u.z : u.hz; let best = null, bd = go ? 17 : MINE.seek; for (const b of this.blds) if (b.d.hidden && b.type === u.d.lays && this.enemy(u.p, b.p) && b.spotted & 1 << u.p) { const d = hyp(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } } return best; },
  tickLayer(u) {
    const o = u.order, p = this.players[u.p], d = u.d, stand = !u.path && !u.wantPath && u.spd < .6; if (o.t !== 'lay' && o.t !== 'sweep') u.work = 0;
    if ((this.tick + u.id) % 10 === 0) {
      if (u.rack < d.rack && stand && (o.t === 'idle' || o.home)) { const h = this.rackHome(u); if (h && h.d < h.R && p.credits >= MINE.price && (u.fillT = (u.fillT || 0) + 10 * DT) >= MINE.fill) { u.fillT = 0; u.rack++; p.credits -= MINE.price; p.stats.spent += MINE.price; } }
      if (o.t === 'idle' || o.t === 'move' || o.t === 'amove' || o.t === 'lay' && !o.home) { const f = this.nextField(u); if (f) { if (o.t !== 'idle') u.queue.unshift({ ...o, tries: 0 }); u.path = null; this.setOrder(u, { t: 'sweep', id: f.id }); return; } }
    }
    if (o.t === 'lay') {
      if (!u.rack && !o.home) o.home = 1; if (o.home) { // first back for more
        if (u.rack >= d.rack || u.rack && p.credits < MINE.price) { o.home = 0; o.tries = 0; u.path = null; if (o.fill) this.nextOrder(u); return; } const h = this.rackHome(u); if (!h || (o.tries || 0) > 9) { this.ev('msg', { p: u.p, s: 'No place to take on mines' }); u.queue.length = 0; this.nextOrder(u); return; }
        if (h.d > h.R - 2 && !u.path && !u.wantPath) { o.tries = (o.tries || 0) + 1; const l = h.d || 1, c = this.freeNear(h.b.x + (u.x - h.b.x) / l * (h.R - 5), h.b.z + (u.z - h.b.z) / l * (h.R - 5), u.type, 20); this.requestPath(u, c.x, c.z); } return; }
      if (!o.at || !u.work && !this.fieldOk(p, d.lays, o.at[0], o.at[1])) { o.at = this.fieldSpot(p, d.lays, o.x, o.z); if (!o.at) { this.ev('msg', { p: u.p, s: 'No room for mines there' }); this.nextOrder(u); return; } }
      const D = BUILDINGS[d.lays], x = (o.at[0] + D.w / 2) * CELL - HALF, z = (o.at[1] + D.h / 2) * CELL - HALF; if (hyp(x - u.x, z - u.z) < (D.afloat ? 9 : 7)) { /* a vehicle calls that arrived */ u.path = null; u.wantPath = false; if (u.spd > .6) return; u.work = (u.work || 0) + DT; if (u.work < MINE.lay) return; u.work = 0; if (this.fieldOk(p, d.lays, o.at[0], o.at[1])) { u.rack--; this.addBuilding(d.lays, u.p, o.at[0], o.at[1], true); p.stats.built++; } if (!u.rack && !u.queue.length && this.rackHome(u)) u.queue.push({ t: 'lay', fill: 1, home: 1, x: u.x, z: u.z }); /* the last one is laid: home for more */ this.nextOrder(u); return; }
      u.work = 0; if (!u.path && !u.wantPath) { if ((o.tries = (o.tries || 0) + 1) > 7 || u.nopath > 2) { u.nopath = 0; this.nextOrder(u); } else this.requestPath(u, x, z); }
    } else if (o.t === 'sweep') {
      const f = this.ents.get(o.id); if (!f || f.type !== d.lays || !this.enemy(u.p, f.p) || !this.visible(u.p, f)) { u.work = 0; this.nextOrder(u); return; }
      if (this.distTo(u, f) < MINE.reach + d.r) { u.path = null; u.wantPath = false; if (u.spd > .6) return; u.work = (u.work || 0) + DT; if (u.work < MINE.clear) return; u.work = 0; this.ev('cleared', { e: f, p: u.p, x: f.x, z: f.z }); this.remove(f); this.nextOrder(u); return; }
      u.work = 0; if (!u.path && !u.wantPath) { if ((o.tries = (o.tries || 0) + 1) > 7 || u.nopath > 2) { u.nopath = 0; this.nextOrder(u); } else { const l = hyp(u.x - f.x, u.z - f.z) || 1, R = f.r + MINE.reach + d.r - 1, c = this.freeNear(f.x + (u.x - f.x) / l * R, f.z + (u.z - f.z) / l * R, u.type, 10); this.requestPath(u, c.x, c.z); } }
    }
  },
};
