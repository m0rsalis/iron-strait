// What a base puts up between its buildings: trenches, walls, sandbags, wire, steel traps, concrete teeth, mines and tank positions.
// One purchase buys a set of pieces. They are made one after another, each can be laid as soon as it is there, and a line is drawn by
// dragging. Defences that stand right beside a trench belong to it: men pass from one to the other. Methods of World.
import { BUILDINGS, CELL } from './data.js';
import { N } from './map.js';
export const DITCH = 6; // value of World.block for a trench: men walk through it, vehicles crawl over it
export const WIRE = 7; // barbed wire: men wade through it, vehicles flatten it
export const BAGS = 9; // sandbags: men climb over them, vehicles flatten them
export const FACE = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // which way a tank position looks: quarter turns, as in b.face
// squares from one end of a line to the other, every one beside the last, so that a slanting trench has no gaps
export function lineCells(x0, z0, x1, z1, most = 24) { const l = [[x0, z0]], ax = Math.abs(x1 - x0), az = Math.abs(z1 - z0), sx = Math.sign(x1 - x0), sz = Math.sign(z1 - z0); for (let i = 0, j = 0; (i < ax || j < az) && l.length < most;) { if ((1 + 2 * i) * az < (1 + 2 * j) * ax) i++; else j++; l.push([x0 + sx * i, z0 + sz * j]); } return l; }
// the same for pieces of any size: the squares of their corners
// Concrete is laid two squares wide, because a plane needs both, along one side and then along the other with a single corner. Squares that are paved already do not count
const road = (a) => { const dx = a[2] - a[0], dz = a[3] - a[1], sx = Math.sign(dx), sz = Math.sign(dz), P = [[a[0], a[1]]], S = new Set(), l = []; const go = (n, x, z) => { for (let i = 0; i < n && P.length < 48; i++) { const q = P[P.length - 1]; P.push([q[0] + x, q[1] + z]); } }; if (Math.abs(dx) >= Math.abs(dz)) { go(Math.abs(dx), sx, 0); go(Math.abs(dz), 0, sz); } else { go(Math.abs(dz), 0, sz); go(Math.abs(dx), sx, 0); }
  for (const [x, z] of P) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (z + j) * 1024 + x + i; if (!S.has(k)) { S.add(k); l.push([x + i, z + j]); } } return l; };
export const runOf = (type, a) => { if (BUILDINGS[type].slab) return road(a); const w = BUILDINGS[type].w; return lineCells(0, 0, Math.round((a[2] - a[0]) / w), Math.round((a[3] - a[1]) / w)).map(([x, z]) => [a[0] + x * w, a[1] + z * w]); };
const post = (b) => b.d.tab === 'd' && !b.d.minor || b.d.pit; // what a trench can lead on from
export const works = {
  // ---- a set in the queue. t runs from 0 to 1 while its pieces are made, used counts those that lie on the ground
  left(it) { return Math.floor(it.t * BUILDINGS[it.type].set + 1e-6) - (it.used || 0); },
  ready(p, type) { let n = 0; for (const it of p.q.d) if (it.type === type) n += this.left(it); return n; },
  // what comes back for an order that is given up: everything but the pieces that were laid
  refund(it) { const s = BUILDINGS[it.type]?.set; return Math.max(0, it.paid - (s ? it.cost / s * (it.used || 0) : 0)); },
  use(p, type) { const q = p.q.d, i = q.findIndex((it) => it.type === type && this.left(it) > 0); if (i < 0) return false; const it = q[i]; it.used = (it.used || 0) + 1; if (it.used >= BUILDINGS[type].set) q.splice(i, 1); return true; },
  // a: first and last square of a line, or the square of a tank position and the way it looks. Returns how many pieces were laid
  dig(pid, type, a) {
    const p = this.players[pid], d = BUILDINGS[type]; if (!d?.set || !p.alive) return 0; let n = 0; const line = !d.pit, lone = line && a[0] === a[2] && a[1] === a[3], hq = lone && this.blds.find((b) => b.p === pid && b.type === 'hq');
    for (const [x, z] of line ? runOf(type, a) : [[a[0], a[1]]]) {
      if (!this.canPlace(pid, type, x, z)) continue; if (!this.use(p, type)) break; const b = this.addBuilding(type, pid, x, z); b.delay = n++ * .35; p.stats.built++;
      // a piece on its own stands across the way to the headquarters, one in a line along it
      if (d.pit) b.face = a[2] & 3; else if (d.shapes) b.face = (lone ? hq && Math.abs(b.x - hq.x) > Math.abs(b.z - hq.z) : Math.abs(a[2] - a[0]) < Math.abs(a[3] - a[1])) ? 1 : 0;
      this.pushOut(b);
    }
    return n;
  },
  // ---- trenches and the defences beside them
  // the squares along one side of a building, the middle ones first
  side(b, f) { const [x, z] = FACE[f], l = [], n = x ? b.d.h : b.d.w; for (let i = 0; i < n; i++) l.push(x ? [x > 0 ? b.cx + b.d.w : b.cx - 1, b.cz + i] : [b.cx + i, z > 0 ? b.cz + b.d.h : b.cz - 1]); return l.sort((p, q) => Math.abs(p[0] + .5 - b.cx - b.d.w / 2) + Math.abs(p[1] + .5 - b.cz - b.d.h / 2) - Math.abs(q[0] + .5 - b.cx - b.d.w / 2) - Math.abs(q[1] + .5 - b.cz - b.d.h / 2)); },
  mineAt(x, z, pid) { if (x < 0 || z < 0 || x >= N || z >= N) return null; const e = this.ents.get(this.owner[z * N + x]); return e && !e.dead && e.p === pid ? e : null; },
  // Places in and around a trench for n men, the nearest to b first: two to a square, in line with the trench. A defence in between is passed through
  spots(b, n) {
    const taken = new Set(), out = [], seen = new Set([b.id]), Q = [b]; for (const u of this.units) if (u.hold) taken.add(u.hold); const at = (x, z) => { const e = this.mineAt(x, z, b.p); return e && (e.type === 'trench' || post(e)) ? e : null; };
    for (let i = 0; i < Q.length && out.length < n && i < 200; i++) {
      const c = Q[i]; if (c.type !== 'trench') { for (let f = 0; f < 4; f++) for (const [x, z] of this.side(c, f)) { const e = at(x, z); if (e && !seen.has(e.id)) { seen.add(e.id); Q.push(e); } } continue; }
      const k = c.cz * N + c.cx, near = FACE.map(([x, z]) => at(c.cx + x, c.cz + z)); for (const e of near) if (e && !seen.has(e.id)) { seen.add(e.id); Q.push(e); }
      const [S, E, T, W] = near, L = (S || T) && !(E || W) ? [[0, 1], [0, -1]] : !(S && T) && !(E && W) && (S || T) && (E || W) ? [[E ? 1 : -1, 0], [0, S ? 1 : -1]] : [[1, 0], [-1, 0]];
      L.forEach(([x, z], j) => { const key = k * 2 + j + 1; if (!taken.has(key) && out.length < n) out.push({ key, x: c.x + x, z: c.z + z }); });
    } return out;
  },
  // ---- cover: men close behind a wall or a row of sandbags are as safe as in rubble. k: square of the map
  lee(k) { const x = k % N, z = (k / N) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (x + i < 0 || x + i >= N || z + j < 0 || z + j >= N) continue; const o = this.owner[k + j * N + i]; if (!o) continue; const b = this.ents.get(o); if (b?.d.lee && b.build >= 1) return b.d.lee; } return 0; },
  // vehicles roll wire and sandbags flat, whoever put them up
  flatten(k, by) { const b = this.ents.get(this.owner[k]); if ((b?.d.block === WIRE || b?.d.block === BAGS) && !b.dead) this.kill(b, by); },
};
