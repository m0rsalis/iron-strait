// An invitation from a friend, shown wherever somebody is in the game. During a match it only says that somebody waits: nobody leaves a battle by a slip of the hand.
import { MAPS } from '../sim/map.js';
import { friends } from '../friends.js';
import { chip, people } from './face.js';
import { el } from './hud.js';
const btn = (cls, text, f) => { const b = el('button', cls); b.textContent = text; b.onclick = f; return b; };
export class Asked {
  // busy: whether a match is running, join: goes into the game of an invitation
  constructor(audio, busy, join) { this.audio = audio; this.busy = busy; this.join = join; this.no = new Set(); this.el = el('div'); this.el.id = 'asked'; this.el.setAttribute('role', 'status'); document.getElementById('ui').parentNode.append(this.el); friends.hear.add(() => this.draw()); }
  // wait: ms until the invitation is given back. Whoever joins may first have to load another version of the game, and finds it again after that
  end(v, wait = 0) { this.no.add(v.id + v.room); setTimeout(() => friends.do('uninvite', { id: v.id }).catch(() => {}), wait); this.draw(); }
  draw() {
    const l = (friends.l?.invites || []).filter((v) => !this.no.has(v.id + v.room)), s = JSON.stringify([l, this.busy()]); if (s === this.s) return; if (l.length > (this.n || 0)) this.audio.click(.5, 1.6); this.n = l.length; this.s = s;
    this.el.replaceChildren(...l.map((v) => { const d = el('div'), t = el('p'), b = el('b'); b.textContent = v.name; people.want([v.id], () => { this.s = null; this.draw(); }); t.append(b, ` asks you into “${v.title}”` + (MAPS[v.map] ? ', ' + MAPS[v.map].name : '')); d.append(chip(v.id, v.name, () => {}), t); if (this.busy()) t.append(el('small', '', 'You can join when your match is over.')); else d.append(btn('key on', 'Join', () => { this.audio.click(); this.end(v, 5000); this.join(v); })); d.append(btn('key', this.busy() ? 'Close' : 'No', () => { this.audio.click(); this.end(v); })); return d; }));
  }
}
