// Between the lobby and the match: where the fight takes place, on which ground, who is in it and how far everybody has loaded. In a match against
// other people it stays up until the last of them is ready, so that all begin at the same moment.
import { MAPS } from '../sim/map.js';
import { COLORS } from '../sim/data.js';
import { el } from './hud.js';
import { armyName } from './menu.js';
import { pic, spot } from './bigmap.js';
import { flag } from './army.js';
import { WorldMap } from './worldmap.js';
import { BRIEF } from './brief.js';

const css = (c) => '#' + COLORS[c].toString(16).padStart(6, '0'), said = (tag, c, s) => { const e = el(tag, c); e.textContent = s; return e; };
export const list = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1));
export class Muster {
  // me: the number of the player at this computer; leave(): what the button does while others are still loading
  constructor(cfg, me, leave) {
    const m = MAPS[cfg.map], B = BRIEF[m.id], d = this.el = el('div'); d.id = 'load'; this.cfg = cfg; this.me = me; this.net = !!cfg.net; this.k = 0;
    const L = el('div', 'about'), W = new WorldMap(() => {}); W.put(cfg.map); const at = el('div', 'where'); at.append(W.el, said('b', '', `${B.day} 1985, ${B.place}`));
    L.append(at, said('h2', '', m.name), said('p', 'op', cfg.school ? 'Training' : B.op), said('p', 'brief', B.brief), this.sides());
    if (cfg.players.length > 4) d.className = 'crowd';
    const R = el('div', 'ground'), land = this.land = el('div', 'land', '<img alt=""><div class="marks"></div>'), im = land.firstChild; im.src = pic(cfg.map, true); const big = new Image(); big.onload = () => { im.src = big.src; }; big.src = pic(cfg.map); R.append(land);
    const F = el('div', 'foot', '<div class="bar"><i></i></div><p role="status"></p>'); this.bar = F.querySelector('i'); this.say = F.querySelector('p'); this.go = el('button', 'key', this.net ? 'Leave the match' : 'Back to menu'); this.go.type = 'button'; this.go.hidden = true; this.go.onclick = leave; F.append(this.go); d.append(L, R, F); this.say.textContent = 'Loading the battlefield';
  }
  // one's own side first, then everybody else. A gap sets one hostile team off from the next
  sides() {
    const P = this.cfg.players, mine = P[this.me]?.team, S = el('div', 'sides' + (P.length > 4 ? ' many' : '')), rest = [...new Set(P.map((p) => p.team))].filter((t) => t !== mine); this.rows = [];
    const row = (p, k, gap) => { const r = el('div', 'one' + (gap ? ' next' : ''), `<i class="c"></i><i class="flag">${flag(p.faction + 2 * (p.nat || 0))}</i>`), who = el('span'); r.firstChild.style.background = css(p.color); who.append(said('b', '', p.name), said('small', '', armyName(p))); r.append(who); if (this.net && p.level == null) r.append(this.rows[k] = said('em', '', '0%')); return r; };
    const side = (name, teams) => { const g = el('div', 'side'), l = el('div', 'all'); if (rest.length) g.append(said('h3', '', name)); teams.forEach((t, i) => P.forEach((p, k) => { if (p.team === t) l.append(row(p, k, i && P.findIndex((q) => q.team === t) === k)); })); g.append(l); S.append(g); };
    side('Your side', [mine]); if (rest.length) side('Against you', rest); return S;
  }
  // this computer: 0 to 1
  progress(k) { this.k = k; this.bar.style.transform = `translateX(${k * 100 - 100}%)`; this.part(this.me, Math.round(k * 100)); }
  // another player: per cent, or what has become of them
  part(k, v) { const e = this.rows[k]; if (!e || e.gone) return; e.textContent = v === 100 ? 'Ready' : v + '%'; e.className = v === 100 ? 'ok' : ''; }
  who(k, s) { const e = this.rows[k]; if (!e) return; e.gone = s !== 'back'; e.textContent = { lost: 'Connection lost', gone: 'Computer plays', left: 'Computer plays', back: 'Loading' }[s] || ''; e.className = e.gone ? 'bad' : ''; }
  // the ground is known: where one's own side begins, and where the others might be. Which of them is where, scouts have to find out
  marks(w) {
    const { starts, nodes, HALF } = w.map, mine = w.players[this.me]?.team, put = (e, p) => { const [x, y] = spot(p, HALF); e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; return e; };
    this.land.querySelector('.marks').replaceChildren(...nodes.map((n) => put(el('i', 'dump'), n)), ...starts.map((s, i) => { const p = w.players.find((q) => q.team === mine && q.start.x === s.x && q.start.z === s.z), e = put(said('i', 'spot' + (p ? ' on' : ''), String(i + 1)), s); if (p) { e.style.background = css(p.color); e.append(said('span', '', p.id === this.me ? 'You' : p.name)); } return e; }));
  }
  // loaded; names: who is still on the way
  wait(names) { this.el.classList.add('done'); this.go.hidden = false; this.say.textContent = names?.length ? `Waiting for ${list(names)}` : 'Waiting for the others'; }
  fail(s) { this.el.classList.add('failed'); this.say.textContent = s; this.go.hidden = false; }
  remove() { this.el.remove(); }
}
