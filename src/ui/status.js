// The line at the top of the menu and the lobby: how many players are online, and the version, which opens what has changed in it.
// Every open game says now and then that it is there, with a number that is new each time the page is loaded. Two tabs of one browser count once.
import { el } from './hud.js';
const EACH = 45000, win = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
const SEEN = 'iron-strait-seen'; // the version whose changes somebody has looked at last
const part = (tag, cls, text) => { const e = el(tag, cls); e.textContent = text; return e; }; // never as HTML
export class Status {
  constructor(audio) {
    this.audio = audio; this.el = el('div'); this.el.id = 'status'; this.el.hidden = true; this.n = part('span', '', ''); this.v = part('button', '', ''); this.v.type = 'button'; this.v.title = 'What is new'; this.v.hidden = this.n.hidden = true; this.v.onclick = () => { audio.click(); this.news(); }; this.el.append(this.n, this.v); document.getElementById('ui').append(this.el);
    this.mine = !navigator.locks; navigator.locks?.request('iron-strait-online', () => { this.mine = true; if (this.last) this.beat(); return new Promise(() => {}); }).catch(() => { this.mine = true; });
    this.version(); setTimeout(() => this.beat(), 300); this.timer = setInterval(() => this.beat(), EACH); addEventListener('pagehide', () => { if (this.mine && this.timer) this.send({ win, gone: true }, { keepalive: true }).catch(() => {}); }); addEventListener('pageshow', (e) => { if (e.persisted && this.timer) this.beat(); });
  }
  // outside a match only
  show(on) { this.el.hidden = !on; if (!on) this.box?.close(); else if (this.timer && Date.now() - this.last > 10000) this.beat(); }
  send(o, more) { return fetch('/account/online', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(8000), ...more }); }
  async beat() {
    this.last = Date.now(); let n = 0; try { const r = await this.send(this.mine ? { win } : {}); if (r.status === 404 || r.status === 405) { clearInterval(this.timer); this.timer = 0; } /* a game without the account service, as on one's own computer */ else if (r.ok) n = (await r.json()).n; } catch { /* the next time */ }
    this.n.hidden = !(n > 0); this.n.textContent = n === 1 ? '1 player online' : `${n} players online`;
  }
  async version() { try { const r = await fetch('version.json', { cache: 'no-store' }), { version: v } = r.ok ? await r.json() : {}; if (typeof v === 'string' && v) { this.now = v; this.v.textContent = v; this.v.hidden = false; this.fresh(v); } } catch { /* not a release */ } }
  // Somebody who has been here before finds the version marked until they have looked at what is new. Whoever comes for the first time has missed nothing
  fresh(v) { try { this.seen = localStorage.getItem(SEEN); if (!this.seen && !localStorage.getItem('iron-strait')) localStorage.setItem(SEEN, this.seen = v); } catch { this.seen = v; } if (this.seen !== v) { this.v.className = 'fresh'; this.v.replaceChildren(part('b', '', 'New'), v + ': see what has changed'); } }
  read() { if (this.v.className) { this.v.className = ''; this.v.textContent = this.now; } try { localStorage.setItem(SEEN, this.now); } catch { /* it stays marked */ } }
  async news() {
    if (this.box) return; const d = this.box = el('dialog'), l = el('div', 'news-all'), x = part('button', 'news-end', 'Close'); d.id = 'news'; d.tabIndex = -1; d.setAttribute('aria-label', 'What is new'); l.append(part('p', '', 'Loading…')); x.onclick = () => { this.audio.click(); d.close(); }; const h = el('div', 'news-head'); h.append(part('h2', '', 'What is new'), x); d.append(h, l);
    d.onclick = (e) => { if (e.target === d) d.close(); }; d.onkeydown = (e) => e.stopPropagation(); /* Escape is for this window, not for the menu behind it */ d.onclose = () => { d.remove(); this.box = null; this.v.focus(); }; this.el.parentNode.append(d); d.showModal(); d.focus();
    try { const r = await fetch('notes.json', { cache: 'no-cache' }); if (!r.ok) throw 0; const all = await r.json(), upto = all.findIndex((v) => v.version === this.seen), marked = !!this.v.className; this.read(); l.replaceChildren(...all.map((v, i) => { const s = el('section', marked && i < (upto < 0 ? 1 : upto) ? 'fresh' : ''), t = el('div', 'news-of'); t.append(part('b', '', v.version), part('span', '', new Date(v.day + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))); if (v.version === this.now) t.append(part('em', '', 'You are playing this one')); if (s.className) t.append(part('i', '', 'New for you')); s.append(t); for (const n of v.notes) { const u = el('ul'); u.append(...n.items.map((i) => part('li', '', i))); s.append(part('h3', '', n.title), u); } return s; })); } catch { l.replaceChildren(part('p', '', 'The release notes cannot be loaded at the moment.')); }
  }
}
