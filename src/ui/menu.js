import { MAPS, ORDER, generateMap, seatsOf } from '../sim/map.js';
import { seat, drawn } from '../sim/match.js';
import { FACTIONS, NATIONS, DOCTRINE, LEVELS, COLORS, UNITS, BUILDINGS, armyOf, playerOf } from '../sim/data.js';
import { QUALITY } from '../render/engine.js';
import { el, esc } from './hud.js';
import { KEYS, RES } from '../game.js';
import { sel, swatch, shut } from './pick.js';
import { BigMap, pic } from './bigmap.js';
import { Corner } from './account.js';
import { saves } from '../saves.js';
import { jukebox, tune } from './jukebox.js';
import { SKY } from './sky.js'; import { training } from '../school.js';
export const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// the choice of an army: the four of each side under the name of the side. value: the number of the army
export const armyName = (p) => p.rnd ? 'Random' : (NATIONS[p.faction][p.nat] || NATIONS[p.faction][0]).name, ownOf = (p) => { if (p.rnd) return 'drawn at the start'; const t = (NATIONS[p.faction][p.nat] || NATIONS[p.faction][0]).own, n = (UNITS[t] || BUILDINGS[t]).name; return Array.isArray(n) ? n[p.faction] : n; };
// how a side makes war, for whoever is about to choose one
export const wayOf = (p) => { if (p.rnd) return el('div', 'creed', '<b>Your army is drawn when the match begins.</b><ul><li>Any of the twelve, on any side.</li><li>You see which one when you arrive.</li></ul>'); const D = DOCTRINE[p.faction], d = el('div', 'creed'), u = el('ul'); d.append(el('b', '', D.lead)); for (const s of D.plan) u.append(el('li', '', s)); d.append(u); d.title = D.plan.join('\n'); return d; };
export const armySel = (p, f) => { const s = sel(p.rnd ? 'rnd' : armyOf({ faction: p.faction, nat: NATIONS[p.faction][p.nat] ? p.nat : 0 }), [['rnd', 'Random', 'Any of the twelve, drawn when the match begins'], ...NATIONS.flatMap((l, k) => [{ group: FACTIONS[k].name }, ...l.map((q, i) => [armyOf({ faction: k, nat: i }), q.name, ownOf({ faction: k, nat: i })])])]); s.title = 'Army. Its own: ' + ownOf(p); s.onchange = () => f(s.value === 'rnd' ? { rnd: true } : { ...playerOf(+s.value), rnd: false }); return s; };
// a list of the maps with a small picture of each. on: the chosen one; f: what a click does, or nothing for those who may only look
// All maps, those for few players first; four rows show and the rest is scrolled to. The list is made anew whenever something changes in a room, so
// it remembers how far it was scrolled
let far = null, seen = null;
// a map chosen somewhere else, on the big map for example, is brought into view
const reveal = (g, on) => { const b = g.querySelector('.on'); if (!b || on === seen || !g.clientHeight) return; seen = on; if (b.offsetTop < g.scrollTop) g.scrollTop = b.offsetTop; else if (b.offsetTop + b.offsetHeight > g.scrollTop + g.clientHeight) g.scrollTop = b.offsetTop + b.offsetHeight - g.clientHeight; };
export const mapList = (on, f) => { const g = el('div', 'maps'); g.onscroll = () => { far = g.scrollTop; }; requestAnimationFrame(() => { if (far !== null) g.scrollTop = far; reveal(g, on); }); ORDER.forEach((i) => { const m = MAPS[i], b = el('button', i === on ? 'on' : '', `<img src="${pic(i, true)}" alt="" loading="lazy"><b>${m.name}</b><em title="Up to ${seatsOf(m)} players"><svg viewBox="0 0 12 12"><circle cx="6" cy="3.2" r="2.4"/><path d="M1.6 11.4c0-3.2 1.8-4.8 4.4-4.8s4.4 1.6 4.4 4.8z"/></svg>${seatsOf(m)}</em>`); b.type = 'button'; b.map = i; b.title = m.sub; if (f) b.onclick = () => f(i); else b.disabled = true; g.append(b); }); return g; };
// where somebody starts, as a list. The numbers are those on the map
export const startSel = (s, may, n, f) => { const e = sel(s ?? 'any', [['any', 'By lot'], ...Array.from({ length: n }, (_, i) => i).map((i) => [i, 'Start ' + (i + 1)])]); e.title = 'Starting position, see the map'; e.disabled = !may; e.onchange = () => f(e.value === 'any' ? null : +e.value); return e; };
const CREDITS = [[5000, '5 000'], [10000, '10 000'], [20000, '20 000'], [50000, '50 000']];
const btn = (cls, html, f) => { const b = el('button', cls, html); b.onclick = f; return b; };
let last = 'home'; // who comes back from a skirmish finds its settings again, not the front page
const REPO = 'https://github.com/m0rsalis/iron-strait';
export class Menu {
  constructor(opt, onStart, audio, onNet, onMap) {
    this.o = opt; this.audio = audio; this.onStart = onStart; this.onNet = onNet; this.onMap = onMap; this.st = opt.setup ||= { map: 0, credits: 10000, me: { faction: 0, color: 0 }, foes: [{ faction: 1, color: 1, level: 1, team: 1 }] }; if (!MAPS[this.st.map]) this.st.map = 0; this.st.hold ??= true; this.st.sky ??= opt.sky !== 'still';
    this.el = el('div'); this.el.id = 'menu'; const ui = document.getElementById('ui'); ui.className = ''; ui.append(this.el); this.key = (e) => { if (e.key === 'Escape' && !this.el.hidden && this.at !== 'home') { audio.click(); this.show('home'); } }; addEventListener('keydown', this.key); this.acc = new Corner(audio, () => this.show('account'), () => this.show('home')); this.acc.range = async () => { const { outing } = await import('./range.js'); this.onStart(outing()); }; this.show(last);
  }
  remove() { shut(); this.acc.end(); removeEventListener('keydown', this.key); this.el.remove(); }
  // one page at a time: home, solo, options, keys, music, account
  show(at) { shut(); this.at = at; last = at === 'solo' ? at : 'home'; const q = el('div', 'in'); this.el.className = at === 'account' ? 'own' : at; /* .account is the row for signing in */ this.el.replaceChildren(q); this.el.scrollTop = 0; this[at](q); }
  go(at) { this.audio.click(); this.show(at); }
  head(q, title) { const h = el('div', 'head'), b = btn('back', '', () => this.go('home')); b.title = 'Back (Escape)'; b.setAttribute('aria-label', 'Back'); h.append(b, el('h2', '', title)); q.append(h); }
  begin() { this.audio.click(); last = 'solo'; this.onStart(this.config()); }
  home(q) {
    const nav = el('div', 'nav'), it = (cls, t, d, f) => nav.append(btn(cls, `<b>${t}</b><small>${d}</small>`, f)); q.append(el('h1', '', 'Iron Strait <span>1985</span>'), el('p', 'lead', '24 October 1985, day 47. It began with a late ferry, and now the front runs from Norway to Egypt. Build a base, hold the supply dumps and break the other command.'));
    it('main', 'Single player', 'Against the computer, alone or with a computer ally', () => this.go('solo')); it('', 'Training', (this.o.taught ? '' : 'New here? ') + 'Twelve steps from moving the view to taking an enemy post', () => { this.audio.click(); this.onStart(training()); }); it('', 'Multiplayer', 'With other people, up to eight in a match', () => { this.audio.click(); this.onNet(); }); it('', 'Settings', 'Graphics, sound, full screen', () => this.go('options')); it('', 'Controls', 'Mouse and keyboard', () => this.go('keys')); it('', 'Jukebox', '', () => this.go('music')); nav.lastChild.lastChild.append(tune(this.audio, (s) => s ? `Now playing: ${s.title}` : 'All the music of the game')); q.append(nav); this.acc.ready = () => { if (nav.isConnected && !nav.querySelector('.best')) nav.append(btn('best', '<b>Leaderboard</b><small>The best players and their ranks</small>', () => { this.acc.b.sheet('leaders'); this.show('account'); })); }; if (this.acc.known) this.acc.ready();
    this.acc.at = null; this.acc.b.open = false; this.acc.b.top = this.acc.b.other = null; this.el.append(this.acc.el); const a = el('a', 'repo', 'Like it, or have an idea to make it better? <b>The project is on GitHub</b>'); a.href = REPO; a.target = '_blank'; a.rel = 'noopener'; this.el.append(a);
  }
  account(q) { this.head(q, 'Your profile'); const d = el('div', 'lobby acct'); q.append(d); this.acc.at = d; this.acc.draw(); }
  options(q) {
    const o = this.o, a = this.audio, g = el('div', 'set'), line = (n, e, d) => { const l = el('label', '', `<span>${n}</span>`); l.append(e); if (d) l.append(el('small', '', d)); g.append(l); return e; }; this.head(q, 'Settings');
    line('Graphics', sel(o.quality, Object.entries(QUALITY).map(([k, v]) => [k, v.name])), 'From the next match on').onchange = (e) => { o.quality = e.target.value; o.save(); }; line('Resolution', sel(o.res === 'max' ? 'full' : o.res, RES), 'Lower it if a match does not run smoothly').onchange = (e) => { o.res = e.target.value; o.save(); };
    for (const [k, n] of [['sfx', 'Effects'], ['music', 'Music'], ['voice', 'Voices']]) { const i = el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = o[k]; i.oninput = () => { o[k] = +i.value; o.save(); a.apply(); }; line(n, i); }
    const fs = btn('key', '', () => { a.click(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }), name = () => { fs.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; }; name(); document.onfullscreenchange = name; line('Window', fs); q.append(g);
  }
  music(q) { this.head(q, 'Jukebox'); q.append(jukebox(this.audio, this.o)); }
  keys(q) { this.head(q, 'Controls'); const k = el('div', 'keys'); k.innerHTML = KEYS.map(([a, b]) => `<kbd>${a}</kbd><span>${b}</span>`).join(''); q.append(k); }
  solo(q) {
    const st = this.st, part = (t) => { const d = el('section', '', t ? `<h3>${t}</h3>` : ''); q.append(d); return d; }; this.head(q, 'Single player');
    const old = part(''); this.stored(old); saves.load().then(() => { if (old.isConnected) this.stored(old); }); const pick = (i) => { st.map = i; this.audio.click(); this.sync(); this.onMap(i); }; const g = el('div', 'seg'); this.aim = [[true, 'Victory points', 'Strongpoints between the bases bring supplies to whoever holds them. All of them for 15 minutes win the match, half of them for 30. Destroying the enemy wins it too.'], [false, 'Annihilation', 'No strongpoints. The match ends when only one side has a base left.']].map(([v, n, t]) => { const b = btn('', n, () => { st.hold = v; this.audio.click(); this.sync(); }); b.v = v; b.tip = t; g.append(b); return b; }); part('Kind of match').append(g, this.rule = el('p', 'hint')); const hs = el('div', 'seg'); this.airs = SKY.map(([v, n, t]) => { const b = btn('', n, () => { st.sky = v; this.audio.click(); this.sync(); }); b.v = v; b.tip = t; hs.append(b); return b; }); part('Night and weather').append(hs, this.airT = el('p', 'hint')); part('Map').append(this.maps = mapList(st.map, pick));
    part('Sides').append(this.rows = el('div', 'rows'), this.way = el('div'), this.hint = el('p', 'hint'));
    const c = el('div', 'seg'); this.cred = CREDITS.map(([v, n]) => { const b = btn('', n, () => { st.credits = v; this.audio.click(); this.sync(); }); b.v = v; c.append(b); return b; }); part('Starting supplies').append(c);
    const go = el('div', 'go'); go.append(btn('big', 'Start the match', () => this.begin())); q.append(go); this.big = new BigMap(pick); const side = el('div', 'aside'); side.append(this.big.el); this.el.append(side); this.sync();
  }
  // the matches somebody has put away, to be carried on
  stored(d) {
    if (!saves.l?.length) return d.replaceChildren(); const rows = el('div', 'rows'); for (const s of saves.l) {
      const r = el('div', 'row kept'), i = el('img'), m = MAPS[s.map]; i.alt = ''; if (m) i.src = pic(s.map, true); const [me, ...foes] = s.armies.split(',').map((a) => armyName({ faction: +a[0], nat: +a[2] })), go = btn('key on', 'Carry on', async () => { this.audio.click(); go.disabled = true; go.textContent = 'Loading…'; try { const saved = await saves.get(s.slot); if (d.isConnected) { last = 'solo'; this.onStart({ saved }); } } catch (e) { note.textContent = e.message; go.textContent = 'Carry on'; go.disabled = false; } }), out = btn('key', this.gone === s.slot ? 'Really delete?' : 'Delete', async () => { this.audio.click(); if (this.gone !== s.slot) { this.gone = s.slot; return this.stored(d); } this.gone = 0; try { await saves.drop(s.slot); } catch (e) { note.textContent = e.message; } this.stored(d); });
      const min = Math.floor(s.secs / 60); r.append(i, el('div', 'who', `${m?.name ?? 'Another map'}, ${min ? min + ' min' : 'just begun'}`), el('div', '', `${me} against ${foes.join(', ')}`), el('div', 'dim', new Date(s.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), go, out); rows.append(r);
    } const note = el('p', 'hint bad'); d.replaceChildren(el('h3', '', 'Saved matches'), rows, note);
  }
  // somebody takes a starting position; whoever had it gets the one that is given up for it
  place(p, k) { const o = k === null ? null : [this.st.me, ...this.st.foes].find((x) => x !== p && x.start === k); if (o) o.start = p.start ?? null; p.start = k; this.audio.click(); this.sync(); }
  sync() {
    const st = this.st, most = seatsOf(MAPS[st.map]); st.foes.length = Math.min(st.foes.length, most - 1); const all = [st.me, ...st.foes]; for (const p of all) if (p.start >= most) p.start = null; if (!st.foes.some((f) => f.team)) st.foes[0].team = 1; this.o.save(); for (const b of this.maps.children) b.classList.toggle('on', b.map === st.map); reveal(this.maps, st.map); this.cred.forEach((b) => b.classList.toggle('on', b.v === st.credits)); this.aim.forEach((b) => { const on = b.v === !!st.hold; b.classList.toggle('on', on); if (on) this.rule.textContent = b.v && MAPS[st.map].id === 'skerries' ? 'Nobody can walk from one island to the next, so this map has no strongpoints. The last side with a base wins.' : b.tip; }); this.airs.forEach((b) => { const on = b.v === !!st.sky; b.classList.toggle('on', on); if (on) this.airT.textContent = b.tip; }); const used = (p) => all.filter((q) => q !== p).map((q) => q.color), name = (i) => (i ? 'Computer ' + i : 'You');
    const row = (p, i) => {
      const r = el('div', 'row' + (i ? '' : ' me')), foe = i - 1; r.append(swatch(p.color, used(p), (c) => { p.color = c; this.audio.click(); this.sync(); }), el('div', 'who', name(i)), armySel(p, (v) => { Object.assign(p, v); this.sync(); }));
      if (i) { const l = sel(p.level, LEVELS.map((q) => [q.id, q.name, q.tip])), side = sel(p.team ? 1 : 0, [[1, 'Enemy'], [0, 'Ally']]); l.title = 'How well it plays'; side.title = 'With you or against you'; l.onchange = () => { p.level = +l.value; this.sync(); }; side.onchange = () => { p.team = +side.value ? i : 0; this.sync(); }; r.append(l, side); } else r.append(el('div', 'full', 'Only here: ' + ownOf(p)));
      r.append(startSel(p.start, true, most, (k) => this.place(p, k))); if (i && st.foes.length > 1) { const x = btn('x', '×', () => { st.foes.splice(foe, 1); st.foes.forEach((q, k) => { if (q.team) q.team = k + 1; }); this.audio.click(); this.sync(); }); x.title = 'Remove'; x.setAttribute('aria-label', 'Remove ' + name(i)); r.append(x); } return r;
    };
    this.rows.replaceChildren(...all.map(row)); if (all.length < most) this.rows.append(btn('add', '+ Add another side', () => { const u = used(); st.foes.push({ faction: st.foes.length % FACTIONS.length, nat: (st.foes.length + 1) % 4, color: COLORS.findIndex((_, c) => !u.includes(c)), level: 1, team: st.foes.length + 1 }); this.audio.click(); this.sync(); }));
    this.way.replaceChildren(wayOf(st.me)); this.hint.textContent = [...new Set(st.foes.map((f) => f.level))].map((l) => LEVELS[l].name + ': ' + LEVELS[l].tip).join('  '); this.big.draw(st.map, st.me, all.map((p, i) => ({ n: name(i), c: p.color, s: p.start ?? null, may: true })), (i, k) => this.place(all[i], k));
  }
  config() { const st = this.st, P = [{ ...st.me, level: null, team: 0, name: 'You' }, ...st.foes.map((f, i) => ({ ...f, name: `${LEVELS[f.level].name} ${i + 1}` }))].map((p) => drawn(p, Math.random)), at = seat(generateMap(MAPS[st.map]).starts, P.map((p) => p.team), Math.random, P.map((p) => p.start)); return { map: st.map, credits: st.credits, hold: !!st.hold, sky: !!st.sky, players: P.map((p, i) => ({ ...p, start: at[i] })) }; }
}
