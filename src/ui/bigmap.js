// The chosen map, large, with the places where the sides begin. The pictures are made by tools/maps/overview.js: the whole island as the game shows it.
import { MAPS, generateMap, HALF } from '../sim/map.js';
import { COLORS } from '../sim/data.js';
import { el } from './hud.js';
import { menu } from './pick.js';
import { BRIEF } from './brief.js';
import { WorldMap } from './worldmap.js';
const PITCH = Math.sin(42 * Math.PI / 180); // see globals.js, which the menu must not load twice
export const RATIO = PITCH; // height of a picture for its width
export const pic = (i, small) => `maps/${i}${small ? 's' : ''}.jpg`;
const LAND = []; const land = (i) => LAND[i] ||= (({ starts, nodes }) => ({ starts, nodes }))(generateMap(MAPS[i]));
// where a point of the map lies in the picture, from 0 to 1. North-east is up, as in the game
export const spot = (p) => [.5 + (p.x - p.z) / (4 * HALF), .5 + (p.x + p.z) / (4 * HALF)];
export class BigMap {
  constructor(pick) { this.el = el('div', 'big-map', '<div class="land"><img alt=""><div class="marks"></div></div><h3></h3><p class="say"></p><small></small>'); this.map = -1; this.world = new WorldMap(pick); this.el.prepend(this.world.el); }
  // who: [{ n: name, c: colour, s: start or null, may: whether it can be moved }]; put(k, start or null) moves player k
  draw(map, who, put, choose = true) {
    this.world.show(map, choose);
    const q = (s) => this.el.querySelector(s), L = land(map), M = q('.marks'); if (map !== this.map) { this.map = map; const im = q('img'); im.src = pic(map, true); /* at once, then sharp */ const big = new Image(); big.onload = () => { if (this.map === map) im.src = big.src; }; big.src = pic(map); q('h3').textContent = MAPS[map].name; q('.say').textContent = BRIEF[MAPS[map].id].desc; }
    const can = who.some((p) => p.may); q('small').textContent = can ? 'Click a number to choose who starts there. The rest is drawn by lot, allies next to each other.' : 'The numbers are the starting positions.';
    const at = (e, p) => { const [x, y] = spot(p); e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; return e; };
    M.replaceChildren(...L.nodes.map((n) => { const e = at(el('i', 'dump'), n); e.title = 'Supply dump'; return e; }), ...L.starts.map((s, i) => {
      const k = who.findIndex((p) => p.s === i), p = who[k], b = at(el('button', 'spot' + (p ? ' on' : '')), s); b.type = 'button'; b.append(String(i + 1)); if (p) { b.style.background = '#' + COLORS[p.c].toString(16).padStart(6, '0'); const t = el('span'); t.textContent = p.n; b.append(t); } b.setAttribute('aria-label', `Starting position ${i + 1}` + (p ? ': ' + p.n : '')); b.title = p ? p.n + ' starts here' : 'Free: whoever has no place of their own may start here';
      const acts = who.flatMap((o, j) => o.may && j !== k ? [[o.n, () => put(j, i), o.c]] : []); if (p?.may) acts.push(['By lot again', () => put(k, null)]); b.disabled = !acts.length; b.onclick = () => (acts.length === 1 ? acts[0][1]() : menu(b, 'Starts at ' + (i + 1), acts)); return b;
    }));
  }
}
