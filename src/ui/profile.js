// How a player looks to others: the sign with the initials, the rank and how far it is to the next one, and how they play.
import { MAPS } from '../sim/map.js';
import { NATIONS } from '../sim/data.js';
import { el } from './hud.js';
const text = (tag, cls, s) => { const e = el(tag, cls); e.textContent = s; return e; };
// The signs of the ranks: chevrons, bars, leaves, an eagle, stars. n as in accounts/ranks.mjs
const GOLD = '#e8bd55', SILVER = '#d4d8d6', chev = (y, up) => `<path d="M6 ${y + (up ? 8 : 0)}L20 ${y + (up ? 0 : 8)}L34 ${y + (up ? 8 : 0)}" fill="none" stroke="${GOLD}" stroke-width="3.2"/>`, star = (x, y, r, c = GOLD) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .4 : r; return (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); }).join('L')}Z"/>`, bar = (x, c) => `<rect x="${x}" y="8" width="7" height="24" fill="${c}"/>`, leaf = (c) => `<path fill="${c}" d="M20 5l4 6 6-2-1 6 6 3-5 4 2 6-7-1-3 3v5h-4v-5l-3-3-7 1 2-6-5-4 6-3-1-6 6 2z"/>`;
export function insignia(n) {
  let s = ''; if (n < 8) { const up = Math.min(3, n), low = Math.max(0, Math.min(3, n - 3)), h = up * 5 + low * 5, y0 = 20 - h / 2 - 2; if (!n) s = `<circle cx="20" cy="20" r="4" fill="${GOLD}"/>`; for (let i = 0; i < up; i++) s += chev(y0 + i * 5, true); for (let i = 0; i < low; i++) s += chev(y0 + up * 5 + 5 + i * 5 - (n === 7 ? -2 : 0), false); if (n === 7) s += star(20, y0 + 19.5, 4.5); }
  else if (n < 11) s = n === 10 ? bar(10, SILVER) + bar(23, SILVER) : bar(16.5, n === 8 ? GOLD : SILVER); else if (n < 13) s = leaf(n === 11 ? GOLD : SILVER); else if (n === 13) s = `<path fill="${SILVER}" d="M20 9l3 4 4-1 10-4-3 9-6 4-3 1 2 8-5-3-2 4-2-4-5 3 2-8-3-1-6-4-3-9 10 4 4 1z"/>`;
  else { const k = n - 13, r = k > 2 ? 5.4 : 7; s = [[[20, 20]], [[12, 20], [28, 20]], [[20, 12], [11, 27], [29, 27]], [[12, 12], [28, 12], [12, 28], [28, 28]]][k - 1].map(([x, y]) => star(x, y, r, SILVER)).join(''); }
  const e = el('span', 'insig', `<svg viewBox="0 0 40 40" aria-hidden="true">${s}</svg>`); return e;
}
// the sign of a player: the initials on a colour that goes with the name
export function sign(name) { const w = name.trim().split(/[\s._-]+/).filter(Boolean), s = (w.length > 1 ? [...w[0]][0] + [...w.at(-1)][0] : [...(w[0] || '?')].slice(0, 2).join('')).toUpperCase(); let h = 0; for (const c of name) h = (h * 31 + c.codePointAt(0)) % 360; const e = text('span', 'sign', s); e.style.background = `linear-gradient(160deg,hsl(${h} 32% 38%),hsl(${h} 38% 22%))`; e.setAttribute('aria-hidden', 'true'); return e; }
// name, rank and the way to the next one. right: the picture stands on the right
export function card(name, r, xp, right) {
  const d = el('div', 'card' + (right ? ' right' : '')), t = el('div', 'txt'), pic = el('div', 'pic'), b = el('div', 'way'), i = el('i'), k = r.to ? (xp - r.from) / (r.to - r.from) : 1; i.style.width = Math.max(0, Math.min(1, k)) * 100 + '%'; b.append(i); b.setAttribute('role', 'progressbar'); b.setAttribute('aria-valuenow', Math.round(k * 100)); b.setAttribute('aria-label', 'Way to the next rank');
  pic.append(sign(name), insignia(r.n)); t.append(text('b', '', name), text('span', 'rank', r.name), b, text('small', '', r.to ? `${(r.to - xp).toLocaleString('en')} experience to ${r.next}` : `${xp.toLocaleString('en')} experience`)); d.append(pic, t); return d;
}
const SIDES = [['attack', 'Attack', 'Worth of what you destroy away from your base'], ['tempo', 'Tempo', 'Orders a minute'], ['variety', 'Variety', 'How many kinds of units your army is made of'], ['defence', 'Defence', 'Worth of what you destroy near your base'], ['economy', 'Economy', 'Supplies earned a minute'], ['efficiency', 'Efficiency', 'What you destroy against what you lose']];
export function radar(s) {
  const R = 92, P = (i, k) => { const a = i * Math.PI / 3 - Math.PI / 2; return [150 + Math.cos(a) * R * k, 124 + Math.sin(a) * R * k]; }, ring = (k, cls) => `<polygon class="${cls}" points="${SIDES.map((_, i) => P(i, k).map((v) => v.toFixed(1)).join()).join(' ')}"/>`, v = SIDES.map(([k]) => Math.max(0, Math.min(100, +s[k] || 0)));
  return el('div', 'radar', `<svg viewBox="-24 0 348 250" role="img" aria-label="${SIDES.map(([, n], i) => `${n} ${v[i]}`).join(', ')}">${ring(1, 'g')}${ring(.75, 'g')}${ring(.5, 'g half')}${ring(.25, 'g')}${SIDES.map((_, i) => { const [x, y] = P(i, 1); return `<line class="g" x1="150" y1="124" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('')}<polygon class="v" points="${v.map((q, i) => P(i, q / 100).map((z) => z.toFixed(1)).join()).join(' ')}"/>${v.map((q, i) => { const [x, y] = P(i, q / 100); return `<circle class="d" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`; }).join('')}${SIDES.map(([, n, tip], i) => { const [x, y] = P(i, 1.13); return `<text x="${x.toFixed(1)}" y="${(y + (i === 0 ? -2 : i === 3 ? 11 : 4)).toFixed(1)}" text-anchor="${i % 3 === 0 ? 'middle' : i < 3 ? 'start' : 'end'}">${n} <tspan>${v[i]}</tspan><title>${tip}</title></text>`; }).join('')}</svg>`);
}
// the numbers beside it. r: as /account/matches answers
export function facts(r) {
  const d = el('dl', 'facts'), h = r.secs / 3600, add = (k, v) => d.append(text('dt', '', k), text('dd', '', v)), won = ([w, l]) => `${w} won, ${l} lost`; add('Matches', `${r.n}, ${h < 1 ? Math.round(r.secs / 60) + ' min' : h.toFixed(h < 10 ? 1 : 0) + ' hours'} in all`); add('Against players', won(r.sum.people)); add('Against the computer', won(r.sum.computer)); add('Experience', r.xp.toLocaleString('en'));
  if (MAPS[r.map]) add('Favourite map', MAPS[r.map].name); if (r.side && NATIONS[r.side.faction]) add('Favourite army', (NATIONS[r.side.faction][r.side.nat] || NATIONS[r.side.faction][0]).name); return d;
}
