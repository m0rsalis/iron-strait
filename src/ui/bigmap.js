// What somebody sees who sets up a match, on one sheet: the chosen map with the places where the sides begin, where in the world it lies and what has
// happened there, and the army they take with the one thing only it has. The pictures are made by tools/maps/overview.js: the whole island as the game shows it.
import { MAPS, generateMap } from '../sim/map.js';
import { COLORS, NATIONS, UNITS, BUILDINGS } from '../sim/data.js';
import { el } from './hud.js';
import { menu } from './pick.js';
import { BRIEF, ARMY } from './brief.js'; import { told } from '../sim/kinds.js';
import { WorldMap } from './worldmap.js';
const PITCH = Math.sin(42 * Math.PI / 180); // see globals.js, which the menu must not load twice
export const RATIO = PITCH; // height of a picture for its width
export const pic = (i, small) => `maps/${i}${small ? 's' : ''}.jpg`;
const LAND = []; const land = (i) => LAND[i] ||= (({ starts, nodes, HALF }) => ({ starts, nodes, HALF }))(generateMap(MAPS[i]));
// where a point of the map lies in the picture, from 0 to 1. North-east is up, as in the game
export const spot = (p, half) => [.5 + (p.x - p.z) / (4 * half), .5 + (p.x + p.z) / (4 * half)];
export class BigMap {
  constructor(pick) { this.el = el('div', 'big-map', '<div class="sheet"><div class="land"><img alt=""><div class="marks"></div></div><h3></h3><p class="op"></p><small></small></div><div class="strip"><div class="tells"><b></b><p class="say"></p><p class="pts"></p></div></div><div class="strip army"><img alt=""><div class="tells"><b></b><p></p><p class="own"></p></div></div>'); this.map = -1; this.world = new WorldMap(pick); this.el.querySelector('.strip').prepend(this.world.el); }
  // the army somebody has chosen; nothing for those who only look on
  army(p) {
    const A = this.el.querySelector('.army'); A.hidden = !p || !!p.rnd; if (A.hidden) return; const N = NATIONS[p.faction], n = N[p.nat] ? p.nat : 0, id = p.faction + '-' + n; if (A.id === id) return; A.id = id; const t = N[n].own, d = UNITS[t] || BUILDINGS[t], name = Array.isArray(d.name) ? d.name[p.faction] : d.name;
    const [b, say, own] = A.querySelectorAll('.tells > *'), im = A.querySelector('img'); im.src = `armies/${t}.jpg`; im.alt = name; b.textContent = N[n].name; say.textContent = ARMY[p.faction][n]; const u = el('strong'); u.textContent = name; own.replaceChildren(u, ' ' + d.tip);
  }
  // me: { faction, nat } of whoever is looking. who: [{ n: name, c: colour, s: start or null, may: whether it can be moved }]; put(k, start or null) moves player k
  draw(map, me, who, put, choose = true) {
    this.world.show(map, choose); this.army(me);
    const q = (s) => this.el.querySelector(s), L = land(map), M = q('.marks'); if (map !== this.map) { this.map = map; const im = q('img'); im.src = pic(map, true); /* at once, then sharp */ const big = new Image(); big.onload = () => { if (this.map === map) im.src = big.src; }; big.src = pic(map); const B = BRIEF[MAPS[map].id]; q('h3').textContent = MAPS[map].name; q('.op').textContent = B.op; q('.tells b').textContent = `${B.day} 1985, ${B.place}`; q('.say').textContent = B.desc; q('.pts').textContent = told(MAPS[map].id); }
    const can = who.some((p) => p.may); q('small').textContent = can ? 'Click a number to choose who starts there. The rest is drawn by lot, allies next to each other.' : 'The numbers are the starting positions.';
    const at = (e, p) => { const [x, y] = spot(p, L.HALF); e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; return e; };
    M.replaceChildren(...L.nodes.map((n) => { const e = at(el('i', 'dump'), n); e.title = 'Supply dump'; return e; }), ...L.starts.map((s, i) => {
      const k = who.findIndex((p) => p.s === i), p = who[k], b = at(el('button', 'spot' + (p ? ' on' : '')), s); b.type = 'button'; b.append(String(i + 1)); if (p) { b.style.background = '#' + COLORS[p.c].toString(16).padStart(6, '0'); const t = el('span'); t.textContent = p.n; b.append(t); } b.setAttribute('aria-label', `Starting position ${i + 1}` + (p ? ': ' + p.n : '')); b.title = p ? p.n + ' starts here' : 'Free: whoever has no place of their own may start here';
      const acts = who.flatMap((o, j) => o.may && j !== k ? [[o.n, () => put(j, i), o.c]] : []); if (p?.may) acts.push(['By lot again', () => put(k, null)]); b.disabled = !acts.length; b.onclick = () => (acts.length === 1 ? acts[0][1]() : menu(b, 'Starts at ' + (i + 1), acts)); return b;
    }));
  }
}
