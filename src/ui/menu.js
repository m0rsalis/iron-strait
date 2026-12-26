import { MAPS, generateMap, HALF } from '../sim/map.js';
import { FACTIONS, NATIONS, LEVELS, COLORS, UNITS, BUILDINGS } from '../sim/data.js';
import { QUALITY } from '../render/engine.js';
import { el, esc } from './hud.js';
import { KEYS, RES } from '../game.js';
import { relief } from './minimap.js';
import { Corner } from './account.js';
export const hex = (c) => '#' + c.toString(16).padStart(6, '0');
export const sel = (v, l) => { const s = el('select'); l.forEach(([k, n]) => { const o = el('option', '', n); o.value = k; s.append(o); }); s.value = v; return s; };
// the choice of an army: the four of each side under the name of the side. value: side plus twice the army
export const armyName = (p) => (NATIONS[p.faction][p.nat] || NATIONS[p.faction][0]).name, ownOf = (p) => { const t = (NATIONS[p.faction][p.nat] || NATIONS[p.faction][0]).own, n = (UNITS[t] || BUILDINGS[t]).name; return Array.isArray(n) ? n[p.faction] : n; };
export const armySel = (p, f) => { const s = el('select'); NATIONS.forEach((l, k) => { const g = el('optgroup'); g.label = FACTIONS[k].name; l.forEach((q, i) => { const o = el('option', '', q.name); o.value = k + 2 * i; g.append(o); }); s.append(g); }); s.value = p.faction + 2 * (NATIONS[p.faction][p.nat] ? p.nat : 0); s.title = 'Army. Its own: ' + ownOf(p); s.onchange = () => f({ faction: s.value & 1, nat: s.value >> 1 }); return s; };
// small pictures of the maps, made once: prepare() does it in steps while the title screen is up
export const picture = (i, cv) => cv.getContext('2d').drawImage(THUMB[i] ||= thumb(MAPS[i]), 0, 0);
const THUMB = []; const thumb = (mp) => { const g = generateMap(mp), c = el('canvas'), x = c.getContext('2d'); c.width = c.height = 144; x.drawImage(relief(g, mp.theme === 'winter'), 0, 0); const P = (q) => [(q.x + HALF) / 4, (q.z + HALF) / 4]; x.fillStyle = '#ffb24a'; g.nodes.forEach((n) => { const [a, c] = P(n); x.fillRect(a - 1.5, c - 1.5, 3, 3); }); g.starts.forEach((n) => { const [a, c] = P(n); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(a, c, 5, 0, 7); x.stroke(); }); return c; };
export const prepare = async (P, rest) => { for (const [i, mp] of MAPS.entries()) { if (!THUMB[i]) { THUMB[i] = thumb(mp); await rest(); } P((i + 1) / MAPS.length); } };
const CREDITS = [[5000, '5 000'], [10000, '10 000'], [20000, '20 000'], [50000, '50 000']];
const btn = (cls, html, f) => { const b = el('button', cls, html); b.onclick = f; return b; };
let last = 'home'; // who comes back from a skirmish finds its settings again, not the front page
export class Menu {
  constructor(opt, onStart, audio, onNet, onMap) {
    this.o = opt; this.audio = audio; this.onStart = onStart; this.onNet = onNet; this.onMap = onMap; this.st = opt.setup ||= { map: 0, credits: 10000, me: { faction: 0, color: 0 }, foes: [{ faction: 1, color: 1, level: 1, team: 1 }] }; if (!MAPS[this.st.map]) this.st.map = 0;
    this.el = el('div'); this.el.id = 'menu'; const ui = document.getElementById('ui'); ui.className = ''; ui.append(this.el); this.key = (e) => { if (e.key === 'Escape' && !this.el.hidden && this.at !== 'home') { audio.click(); this.show('home'); } }; addEventListener('keydown', this.key); this.acc = new Corner(audio, () => this.show('account'), () => this.show('home')); this.show(last);
  }
  remove() { this.acc.end(); removeEventListener('keydown', this.key); this.el.remove(); }
  // one page at a time: home, solo, options, keys, account
  show(at) { this.at = at; last = at === 'solo' ? at : 'home'; const q = el('div', 'in'); this.el.className = at === 'account' ? 'own' : at; /* .account is the row for signing in */ this.el.replaceChildren(q); this.el.scrollTop = 0; this[at](q); }
  go(at) { this.audio.click(); this.show(at); }
  head(q, title) { const h = el('div', 'head'), b = btn('back', '', () => this.go('home')); b.title = 'Back (Escape)'; b.setAttribute('aria-label', 'Back'); h.append(b, el('h2', '', title)); q.append(h); }
  begin() { this.audio.click(); last = 'solo'; this.onStart(this.config()); }
  home(q) {
    const st = this.st, n = st.foes.length, nav = el('div', 'nav'), it = (cls, t, d, f) => nav.append(btn(cls, `<b>${t}</b><small>${d}</small>`, f)); q.append(el('h1', '', 'Iron Strait <span>1985</span>'), el('p', 'lead', 'Autumn 1985. Both sides have landed on the same islands. Build a base, hold the supply dumps, break the other command.'));
    it('main', 'Single player', 'Against the computer, alone or with a computer ally', () => this.go('solo')); it('', 'Multiplayer', 'With other people, up to four in a match', () => { this.audio.click(); this.onNet(); }); it('', 'Settings', 'Graphics, sound, full screen', () => this.go('options')); it('', 'Controls', 'Mouse and keyboard', () => this.go('keys')); q.append(nav);
    const again = btn('quick', `<span>Quick start</span> ${MAPS[st.map].name}, ${n === 1 ? 'one opponent' : n + (st.foes.every((f) => f.team) ? ' opponents' : ' other sides')} (${[...new Set(st.foes.map((f) => LEVELS[f.level].name))].join(', ')})`, () => this.begin()); q.append(again); this.acc.at = null; this.acc.b.open = false; this.el.append(this.acc.el);
  }
  account(q) { this.head(q, 'Your profile'); const d = el('div', 'lobby acct'); q.append(d); this.acc.at = d; this.acc.draw(); }
  options(q) {
    const o = this.o, a = this.audio, g = el('div', 'set'), line = (n, e, d) => { const l = el('label', '', `<span>${n}</span>`); l.append(e); if (d) l.append(el('small', '', d)); g.append(l); return e; }; this.head(q, 'Settings');
    line('Graphics', sel(o.quality, Object.entries(QUALITY).map(([k, v]) => [k, v.name])), 'From the next match on').onchange = (e) => { o.quality = e.target.value; o.save(); }; line('Time of day', sel(o.sky || 'turns', [['turns', 'Changes during a match'], ['still', 'Stays as the map is']]), 'From the next match on. Looks only, everybody sees as far as before').onchange = (e) => { o.sky = e.target.value; o.save(); }; line('Resolution', sel(o.res === 'max' ? 'full' : o.res, RES), 'Lower it if a match does not run smoothly').onchange = (e) => { o.res = e.target.value; o.save(); };
    for (const [k, n] of [['sfx', 'Effects'], ['music', 'Music'], ['voice', 'Voices']]) { const i = el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = o[k]; i.oninput = () => { o[k] = +i.value; o.save(); a.apply(); }; line(n, i); }
    const fs = btn('key', '', () => { a.click(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }), name = () => { fs.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; }; name(); document.onfullscreenchange = name; line('Window', fs); q.append(g);
  }
  keys(q) { this.head(q, 'Controls'); const k = el('div', 'keys'); k.innerHTML = KEYS.map(([a, b]) => `<kbd>${a}</kbd><span>${b}</span>`).join(''); q.append(k); }
  solo(q) {
    const st = this.st, audio = this.audio, part = (t) => { const d = el('section', '', t ? `<h3>${t}</h3>` : ''); q.append(d); return d; }; this.head(q, 'Single player');
    const m = part('Map'), g = el('div', 'maps'); this.maps = MAPS.map((mp, i) => { const b = btn('', `<canvas width="144" height="144"></canvas><div><b>${mp.name}</b><small>${mp.sub}</small></div>`, () => { st.map = i; audio.click(); this.sync(); this.onMap(i); }); picture(i, b.querySelector('canvas')); g.append(b); return b; }); m.append(g, this.desc = el('p', 'mapd'));
    part('Sides').append(this.rows = el('div', 'rows'), this.hint = el('p', 'hint'));
    const c = el('div', 'seg'); this.cred = CREDITS.map(([v, n]) => { const b = btn('', n, () => { st.credits = v; audio.click(); this.sync(); }); b.v = v; c.append(b); return b; }); part('Starting supplies').append(c);
    const go = el('div', 'go'); go.append(btn('big', 'Start the match', () => this.begin())); q.append(go); this.sync();
  }
  sync() {
    const st = this.st; if (!st.foes.some((f) => f.team)) st.foes[0].team = 1; this.o.save(); this.maps.forEach((b, i) => b.classList.toggle('on', i === st.map)); this.cred.forEach((b) => b.classList.toggle('on', b.v === st.credits)); this.desc.textContent = MAPS[st.map].desc; const used = (p) => [st.me, ...st.foes].filter((q) => q !== p).map((q) => q.color);
    const row = (p, who, foe, i) => {
      const r = el('div', 'row'), sw = btn('sw', '', () => { const u = used(p); do p.color = (p.color + 1) % COLORS.length; while (u.includes(p.color)); this.audio.click(); this.sync(); }), f = armySel(p, (v) => { Object.assign(p, v); this.sync(); }); sw.style.background = hex(COLORS[p.color]); sw.title = 'Change colour'; r.append(sw, el('div', 'who', esc(who)), f);
      if (foe) { const l = sel(p.level, LEVELS.map((q) => [q.id, q.name])), side = sel(p.team ? 1 : 0, [[1, 'Enemy'], [0, 'Ally']]); l.title = 'How well it plays'; side.title = 'With you or against you'; l.onchange = () => { p.level = +l.value; this.sync(); }; side.onchange = () => { p.team = +side.value ? i + 1 : 0; this.sync(); }; r.append(l, side); if (st.foes.length > 1) { const x = btn('x', '×', () => { st.foes.splice(i, 1); st.foes.forEach((q, k) => { if (q.team) q.team = k + 1; }); this.audio.click(); this.sync(); }); x.title = 'Remove'; r.append(x); } } else r.append(el('div', 'full', 'Only yours: ' + ownOf(p))); return r;
    };
    this.rows.replaceChildren(row(st.me, 'You'), ...st.foes.map((f, i) => row(f, 'Computer ' + (i + 1), true, i))); if (st.foes.length < 3) this.rows.append(btn('add', '+ Add another side', () => { const u = used(); st.foes.push({ faction: st.foes.length % 2, nat: (st.foes.length + 1) % 4, color: COLORS.findIndex((_, c) => !u.includes(c)), level: 1, team: st.foes.length + 1 }); this.audio.click(); this.sync(); }));
    this.hint.textContent = [...new Set(st.foes.map((f) => f.level))].map((l) => LEVELS[l].name + ': ' + LEVELS[l].tip).join('  ');
  }
  config() { const st = this.st, n = 1 + st.foes.length, off = Math.random() * 4 | 0; return { map: st.map, credits: st.credits, players: [{ ...st.me, level: null, team: 0, name: 'You' }, ...st.foes.map((f, i) => ({ ...f, name: `${LEVELS[f.level].name} ${i + 1}` }))].map((p, i) => ({ ...p, start: n === 2 ? (off % 2 ? 1 - i : i) : (i + off) % 4 })) }; }
}
