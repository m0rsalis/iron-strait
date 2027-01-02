// Lists and palettes to choose from, drawn like the rest of the game in place of the browser's own.
import { COLORS } from '../sim/data.js';
import { el } from './hud.js';
export const HUES = ['Blue', 'Red', 'Yellow', 'Green', 'Purple', 'Turquoise', 'White', 'Orange', 'Pink', 'Indigo', 'Sky blue']; // the names of COLORS
const css = (c) => '#' + c.toString(16).padStart(6, '0');
let open = null, serial = 0;
export function shut(back) { if (!open) return; const o = open; open = null; o.box.remove(); o.at.setAttribute('aria-expanded', 'false'); for (const [t, f] of o.on) removeEventListener(t, f, true); if (back && o.at.isConnected) o.at.focus(); }
// A box that hangs on the button `at`; items: the buttons in it, in the order the arrow keys go through them, `cols` in a row; now: the one that is chosen at the moment
function hang(at, box, items, now, cols = 1) {
  const again = open?.at === at; shut(); if (again) return; box.classList.add('pop'); document.getElementById('ui').append(box); at.setAttribute('aria-expanded', 'true');
  const q = at.getBoundingClientRect(); if (cols === 1) box.style.minWidth = q.width + 'px'; const h = box.offsetHeight, w = box.offsetWidth, below = innerHeight - q.bottom - 8, up = below < h && q.top > below; box.style.left = Math.max(6, Math.min(innerWidth - w - 6, q.left)) + 'px'; box.style.maxHeight = (up ? q.top : below) - 6 + 'px'; box.style[up ? 'bottom' : 'top'] = (up ? innerHeight - q.top : q.bottom) + 3 + 'px';
  let i = Math.max(0, items.indexOf(now)); const go = (k) => { for (let n = 0; n < items.length && (k < 0 || k >= items.length || items[k].disabled); n++) k = (k + (k < i ? -1 : 1) + items.length) % items.length; items[i = k].focus({ preventScroll: true }); items[k].scrollIntoView({ block: 'nearest' }); };
  const step = { ArrowDown: cols, ArrowUp: -cols, ...(cols > 1 && { ArrowRight: 1, ArrowLeft: -1 }) };
  // no key gets past an open list: Escape would leave the page behind it, the arrows would move the camera
  const key = (e) => { if (e.metaKey || e.ctrlKey) return; e.stopImmediatePropagation(); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) items[i].click(); return; } if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); return shut(true); } if (e.key in step) { e.preventDefault(); return go(i + step[e.key]); } if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); return go(e.key === 'Home' ? 0 : items.length - 1); } if (e.key.length === 1) { const c = e.key.toLowerCase(), n = items.length; for (let k = 1; k <= n; k++) { const b = items[(i + k) % n]; if (!b.disabled && b.textContent.trim().toLowerCase().startsWith(c)) return go((i + k) % n); } } };
  const away = (e) => { if (!box.contains(e.target) && !at.contains(e.target)) shut(); }, on = [['keydown', key], ['pointerdown', away], ['resize', () => shut()], ['wheel', away], ['blur', (e) => { if (e.target === window) shut(); }]]; for (const [t, f] of on) addEventListener(t, f, true); open = { at, box, on }; items.forEach((b, k) => { b.onpointermove = () => { if (k !== i && !b.disabled) { i = k; b.focus({ preventScroll: true }); } }; }); go(i);
}
// In place of <select>: list is [[value, name, small print], ...], with { group: name } between them. It has what the game used of the real one: value, onchange, disabled, title.
export function sel(v, list) {
  const b = el('button', 'sel'), t = el('span'), id = 'pick' + ++serial; let val = String(v); b.type = 'button'; b.append(t); b.setAttribute('role', 'combobox'); b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); const show = () => { t.textContent = list.find((q) => q[0] !== undefined && String(q[0]) === val)?.[1] ?? ''; };
  Object.defineProperty(b, 'value', { get: () => val, set: (x) => { val = String(x); show(); } }); show();
  const unroll = () => { const box = el('div', 'list'), items = []; let now = null; box.id = id; box.setAttribute('role', 'listbox'); b.setAttribute('aria-controls', id); for (const q of list) { if (q.group) { const g = el('div', 'grp'); g.textContent = q.group; box.append(g); continue; } const o = el('button', ''); o.type = 'button'; o.setAttribute('role', 'option'); const on = String(q[0]) === val; o.setAttribute('aria-selected', on); if (on) now = o; const n = el('span'); n.textContent = q[1]; o.append(n); if (q[2]) { const s = el('small'); s.textContent = q[2]; o.append(s); } o.onclick = () => { shut(true); if (on) return; b.value = q[0]; b.onchange?.({ target: b }); }; items.push(o); box.append(o); } hang(b, box, items, now); };
  b.onclick = unroll; b.onkeydown = (e) => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && open?.at !== b) { e.preventDefault(); e.stopPropagation(); unroll(); } }; return b;
}
// The colour of a player: a button that opens the palette. used: colours of the others, which cannot be had
export function swatch(c, used, f) {
  const b = el('button', 'sw'); b.type = 'button'; b.style.background = css(COLORS[c]); b.title = 'Colour: ' + HUES[c]; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', 'false');
  b.onclick = () => { const box = el('div', 'hues'), items = COLORS.map((q, i) => { const o = el('button', i === c ? 'on' : ''); o.type = 'button'; o.style.background = css(q); o.disabled = used.includes(i); o.title = HUES[i] + (o.disabled ? ', taken' : ''); o.setAttribute('aria-label', o.title); o.onclick = () => { shut(true); if (i !== c) f(i); }; return o; }); box.append(...items); hang(b, box, items, items[c], 4); }; return b;
}
// A short list of things to do at a place: acts is [[name, what happens, colour or nothing], ...]
export function menu(at, head, acts) { const box = el('div', 'list'), h = el('div', 'grp'), items = acts.map(([n, f, c]) => { const o = el('button', ''); o.type = 'button'; if (c !== undefined) { const i = el('i'); i.style.background = css(COLORS[c]); o.append(i); } const t = el('span'); t.textContent = n; o.append(t); o.onclick = () => { shut(true); f(); }; return o; }); h.textContent = head; box.append(h, ...items); hang(at, box, items, items[0]); }
