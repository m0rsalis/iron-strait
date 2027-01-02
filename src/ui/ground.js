// What is to be seen of the strongpoints: a ring and a letter over each on the battlefield, the same letters at the top of the screen and on the radar
import { COLORS } from '../sim/data.js'; import { POINT, HOLD } from '../sim/ground.js'; import { KINDS } from '../sim/kinds.js'; import { heightAt } from '../sim/map.js';
export const letter = (i) => 'ABCDEFGHJ'[i], css = (c) => '#' + c.toString(16).padStart(6, '0'), NONE = '#b9b6a6';
export const hue = (w, o) => (o.p < 0 ? NONE : css(COLORS[w.players[o.p].color]));
// the colour of a side that is just raising its flag: that of somebody in it
export const comer = (w, o) => (o.by < 0 ? NONE : css(COLORS[(w.players.find((p) => p.team === o.by && p.alive) || w.players.find((p) => p.team === o.by)).color]));
// what the top of the screen says about the race for the ground: seconds still to go for my side and for the best of the others
export const race = (w, me) => { const left = (t) => Math.max(0, Math.ceil(HOLD - (w.score[t] || 0))), his = Object.keys(w.score).map(Number).filter((t) => t !== me.team); return { mine: 1 - left(me.team) / HOLD, his: Math.max(0, ...his.map((t) => 1 - left(t) / HOLD)) }; };
export function badge(x, w, o, X, Y, r) {
  const c = hue(w, o); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = 'rgba(12,14,9,.82)'; x.fill(); x.lineWidth = r * .24; x.strokeStyle = o.p < 0 ? 'rgba(185,182,166,.55)' : c; x.stroke();
  if (o.up > 0 && o.up < 1 || o.p < 0 && o.up > 0) { x.beginPath(); x.arc(X, Y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.up); x.strokeStyle = comer(w, o); x.lineWidth = r * .42; x.stroke(); }
  x.fillStyle = o.p < 0 ? '#e8e5d6' : c; x.font = `700 ${Math.round(r * 1.25)}px 'Saira Condensed'`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter(o.id), X, Y + r * .08); x.textAlign = 'start'; x.textBaseline = 'alphabetic';
}
// on the battlefield. The ring lies on the ground, so it is drawn point by point
export function drawPoints(x, w, E, W, H) {
  for (const o of w.points) {
    const p = E.project(o.x, o.y + 12.4, o.z); if (p.x < -160 || p.y < -160 || p.x > W + 160 || p.y > H + 160) continue; const busy = o.hot || o.up > 0 && o.up < 1; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, X = o.x + Math.cos(a) * POINT.r, Z = o.z + Math.sin(a) * POINT.r, q = E.project(X, heightAt(w.map.H, X, Z) + .15, Z); i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y); }
    x.lineWidth = 3.4; x.strokeStyle = 'rgba(8,10,6,.35)'; x.stroke(); x.lineWidth = 1.6; x.strokeStyle = hue(w, o); x.globalAlpha = busy ? .6 + .3 * Math.sin(performance.now() / 180) : .5; x.stroke(); x.globalAlpha = 1; badge(x, w, o, Math.round(p.x), Math.round(p.y), 11); const K = KINDS[o.kind]; if (K) { x.font = "600 13px 'Saira Condensed'"; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(8,10,6,.75)'; const Y = Math.round(p.y) + 27; x.strokeText(K.name, Math.round(p.x), Y); x.fillStyle = '#e8e5d6'; x.fillText(K.name, Math.round(p.x), Y); x.textAlign = 'start'; }
  }
}
// at the top of the screen
export class Bar {
  constructor(el, w, me, show) { this.w = w; this.me = me; this.el = el; el.id = 'ground'; el.hidden = !w.points?.length; this.c = document.createElement('canvas'); el.append(this.c); el.title = 'Strongpoints: soldiers standing there take them. Click to look.'; el.onclick = (e) => { const r = this.c.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / 32), o = w.points[i]; if (o) show(o.x, o.z); };
    el.onpointermove = (e) => { const o = w.points[Math.floor((e.clientX - this.c.getBoundingClientRect().left) / 32)]; if (o) el.title = `Strongpoint ${letter(o.id)}${KINDS[o.kind] ? ', ' + KINDS[o.kind].name.toLowerCase() + '. ' + KINDS[o.kind].tip : ''} Soldiers standing there take it. Click to look.`.replace(/^(Strongpoint .) S/, '$1. S'); }; }
  draw() {
    const w = this.w, P = w.points; if (this.el.hidden) return; const d = Math.min(2, devicePixelRatio || 1), W = P.length * 32, H = 46; if (this.c.width !== W * d || this.c.height !== H * d) { this.c.width = W * d; this.c.height = H * d; this.c.style.width = W + 'px'; this.c.style.height = H + 'px'; }
    const x = this.c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); for (const o of P) badge(x, w, o, 16 + o.id * 32, 16, 11); const r = race(w, this.me), foe = w.players.find((p) => p.team !== this.me.team && (w.score[p.team] || 0) >= Math.max(0, ...w.players.filter((q) => q.team !== this.me.team).map((q) => w.score[q.team] || 0)));
    [[r.mine, css(COLORS[this.me.color])], [r.his, css(COLORS[foe?.color ?? 1])]].forEach(([k, c], i) => { const y = 34 + i * 6; x.fillStyle = 'rgba(12,14,9,.8)'; x.fillRect(5, y, W - 10, 4); x.fillStyle = c; x.fillRect(5, y, (W - 10) * k, 4); });
  }
}
