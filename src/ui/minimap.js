import { badge } from './ground.js'; import { N, HALF, HN } from '../sim/map.js';
import { COLORS } from '../sim/data.js';
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// Shaded relief of a generated map, one pixel per cell.
export function relief(m, snow) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N), d = im.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, h = m.H[(j * 2 + 1) * HN + i * 2 + 1], hx = m.H[(j * 2 + 1) * HN + Math.min(HN - 1, i * 2 + 3)], sh = Math.max(.55, Math.min(1.35, 1 + (h - hx) * .16)); let c = snow ? [150, 158, 164] : [88, 92, 66]; if (h < .35) c = h < -1.5 ? [24, 40, 50] : [40, 62, 70]; else if (m.block[k] === 2) c = snow ? [70, 84, 80] : [42, 54, 38]; else if (m.road[(j * 2 + 1) * HN + i * 2 + 1] > .4) c = [142, 126, 100]; else if (m.block[k] === 1) c = [104, 100, 94]; else if (m.crop?.kind[k]) c = [0, [138, 122, 72], [92, 74, 54], [74, 96, 48]][m.crop.kind[k]]; for (let q = 0; q < 3; q++) d[k * 4 + q] = c[q] * (h < .35 ? 1 : sh); d[k * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return cv;
}
// how a supply dump is drawn on the radar: the side of its filling (by area, so half full looks half full), how strong the frame is, and the colour, orange when it runs low
export const left = (n) => { const k = Math.sqrt(Math.max(0, Math.min(1, n.amt / n.max))); return { k, frame: k > .45 ? 1 : .6, fill: k <= .2 ? null : k > .55 ? '#e9b44c' : '#d9793a' }; };
export class Minimap {
  constructor(cv, world, snow, pid) { this.cv = cv; this.x = cv.getContext('2d'); this.w = world; this.pid = pid; this.S = 500; cv.width = cv.height = this.S; this.base = relief(world.map, snow); this.fog = document.createElement('canvas'); this.fog.width = this.fog.height = N; this.fx = this.fog.getContext('2d'); this.fi = this.fx.createImageData(N, N); this.k = this.S / 2 / (HALF * Math.SQRT2) * Math.SQRT1_2 * 1.06; this.pings = []; this.blips = new Map(); this.t = 0; }
  // the map is turned 45 degrees so that up on the scope is up on the screen
  toMap(px, py) { const u = (px - .5) * this.S / this.k, v = (py - .5) * this.S / this.k; return { x: (u + v) / 2, z: (v - u) / 2 }; }
  ping(x, z, c = '#ff6a4a') { this.pings.push({ x, z, c, t: 0 }); if (this.pings.length > 8) this.pings.shift(); }
  // about: it is somewhere within so many metres
  blip(id, x, z, about = 0) { this.blips.set(id, { x, z, about, t: 0 }); }
  draw(dt, eng, on, ghost) {
    for (const p of this.pings) p.t += dt; this.pings = this.pings.filter((p) => p.t < 3); for (const [k, b] of this.blips) if ((b.t += dt) > 10) this.blips.delete(k); this.t += dt; if (this.t < .1) return; this.t = 0; const x = this.x, S = this.S, k = this.k; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#060905'; x.fillRect(0, 0, S, S); if (!on) { const n = 900; for (let i = 0; i < n; i++) { x.fillStyle = `rgba(255,190,110,${Math.random() * .16})`; x.fillRect(Math.random() * S, Math.random() * S, 6, 2); } return; }
    const p = this.w.players[this.pid], world = () => x.setTransform(k, k, -k, k, S / 2, S / 2); world(); x.imageSmoothingEnabled = true; x.drawImage(this.base, -HALF, -HALF, HALF * 2, HALF * 2);
    if (p) { const d = this.fi.data; for (let i = 0; i < N * N; i++) d[i * 4 + 3] = p.vis[i] ? 0 : p.seen[i] ? 105 : 255; this.fx.putImageData(this.fi, 0, 0); x.drawImage(this.fog, -HALF, -HALF, HALF * 2, HALF * 2); }
    const seen = (e) => !p || e.p === p.id || e.shown; for (const n of this.w.nodes) if ((!p || p.seen[Math.floor((n.z + HALF) / 4) * N + Math.floor((n.x + HALF) / 4)])) { /* the frame is the whole dump, the filling is what is left of it */ const { k, frame, fill } = left(n), r = 6.5; x.strokeStyle = '#e9b44c'; x.globalAlpha = frame; x.lineWidth = 1.8; x.strokeRect(n.x - r, n.z - r, r * 2, r * 2); x.globalAlpha = 1; if (fill) { x.fillStyle = fill; x.fillRect(n.x - r * k, n.z - r * k, r * 2 * k, r * 2 * k); } }
    for (const b of this.w.blds) { const own = this.w.ownerSeen(this.pid, b); if (own < 0 && b.type !== 'oil') continue; if (!seen(b) && !p?.known.has(b.id)) continue; if (own < 0 && p && !p.known.has(b.id)) continue; x.fillStyle = own < 0 ? '#c9c5b5' : hex(COLORS[this.w.players[own].color]); x.fillRect(b.x - b.d.w * 2.4, b.z - b.d.h * 2.4, b.d.w * 4.8, b.d.h * 4.8); }
    for (const u of this.w.units) { if (u.inside || !seen(u)) continue; x.fillStyle = hex(COLORS[this.w.players[u.p].color]); const r = u.d.cls === 'inf' ? 2.6 : 3.8; x.fillRect(u.x - r, u.z - r, r * 2, r * 2); if (u.dive) { /* a boat under water: a ring around it */ x.strokeStyle = x.fillStyle; x.lineWidth = 2.6; x.beginPath(); x.arc(u.x, u.z, 9.5, 0, 7); x.stroke(); } }
    for (const o of this.w.points) { /* a ring with the letter upright; the radar is turned by an eighth */ x.save(); x.translate(o.x, o.z); x.rotate(-Math.PI / 4); badge(x, this.w, o, 0, 0, HALF / 15); x.restore(); }
    for (const b of this.blips.values()) { /* a diamond where a hidden gun fired, fading */ const r = 9; x.globalAlpha = Math.min(1, (10 - b.t) / 5); x.fillStyle = '#ff6a4a'; x.strokeStyle = 'rgba(8,10,6,.9)'; x.lineWidth = 3; x.beginPath(); x.rect(b.x - r / 2, b.z - r / 2, r, r); x.stroke(); x.fill(); if (b.about) { x.lineWidth = 2.6; x.strokeStyle = '#ff6a4a'; x.beginPath(); x.arc(b.x, b.z, b.about, 0, 7); x.stroke(); } if (b.t < .6) { x.lineWidth = 2; x.strokeStyle = '#ff6a4a'; x.beginPath(); x.arc(b.x, b.z, 8 + b.t * 40, 0, 7); x.stroke(); } x.globalAlpha = 1; }
    x.strokeStyle = '#f2efe0'; x.lineWidth = 3; x.beginPath(); [[0, 0], [eng.w - (this.side || 0), 0], [eng.w - (this.side || 0), eng.h], [0, eng.h]].forEach(([a, b], i) => { const g = eng.flat(a, b); i ? x.lineTo(g.x, g.z) : x.moveTo(g.x, g.z); }); x.closePath(); x.stroke();
    for (const q of this.pings) { x.strokeStyle = q.c; x.globalAlpha = 1 - q.t / 3; x.lineWidth = 4; x.beginPath(); x.arc(q.x, q.z, 10 + (q.t * 1.2 % 1) * 46, 0, 7); x.stroke(); x.globalAlpha = 1; }
    // sweep
    x.setTransform(1, 0, 0, 1, 0, 0); const a = performance.now() / 1400; const g = x.createConicGradient(a, S / 2, S / 2); g.addColorStop(0, 'rgba(255,190,90,0)'); g.addColorStop(.9, 'rgba(255,190,90,0)'); g.addColorStop(1, 'rgba(255,190,90,.13)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  }
}
