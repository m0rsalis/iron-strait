// The account on the front page and in the multiplayer lobby: signing in, the name, the record. The account itself lives on the server; a game that runs without one
// (Play.command, a local network) says so when the connection opens, and nothing of this appears.
import './account.css';
import { MAPS } from '../sim/map.js';
import { el } from './hud.js';
import { career } from '../career.js';
import { card, radar, facts, insignia } from './profile.js';
const btn = (cls, text, f) => { const b = el('button', cls); b.textContent = text; b.onclick = f; return b; }, p = (cls, text) => { const e = el('p', cls); e.textContent = text; return e; };
const RESULT = { won: 'Won', lost: 'Lost', none: 'Not finished' }, list = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1));
export class AccountBox {
  // draw: shows the lobby again; say: shows a message in it
  constructor(net, audio, draw, say) { this.n = net; this.audio = audio; this.draw = draw; this.say = say; this.me = undefined; this.open = false; try { this.line = new BroadcastChannel('iron-strait-account'); this.line.onmessage = () => this.load(); } catch { /* signing in still works, after a reload */ } }
  end() { this.line?.close(); this.shut = true; }
  async ask(path, o) { const r = await fetch('/account/' + path, { cache: 'no-store', ...(o && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'The accounts cannot be reached at the moment.'), { code: r.status }); return j; }
  async load() { this.busy = true; try { this.me = (await this.ask('me')).me; } catch { this.me = null; } this.busy = false; this.rec = null; if (!this.me) this.open = false; else if (this.open) this.record(); if (!this.shut) this.draw(); }
  async record() { try { this.rec = await this.ask('matches'); } catch (e) { this.fail(e); } if (!this.shut) this.draw(); }
  fail(e) { if (e.code === 401) this.load(); this.say(e.message); }
  // the match server learns who somebody is when the connection opens: after signing in or out it takes a new one, once
  match() { const n = this.n, me = this.me?.name ?? null, k = `${me} ${n.acc.name}`; if (this.busy || me === n.acc.name || n.room || this.tried === k) return; this.tried = k; setTimeout(() => { if (this.shut || n.room || n.state !== 'on') return; const { name } = n; n.close(); n.connect(name); }); }
  signIn() { this.audio.click(); this.tried = null; if (!window.open('/account/in', 'iron-strait-account', 'popup,width=520,height=780')) location.href = '/account/in?page'; }
  async send(path, o, then) { this.audio.click(); this.done = ''; try { then(await this.ask(path, o)); } catch (e) { this.fail(e); } }
  signOut() { this.send('out', {}, () => this.left()); }
  left() { this.me = null; this.open = false; this.rec = null; this.sure = false; this.tried = null; this.line?.postMessage('out'); this.draw(); }
  // the top of the lobby. name: the field for a guest's name
  row(name) {
    const n = this.n; if (!n.acc) return name; if (this.me === undefined && !this.busy) this.load(); if (this.me !== undefined) this.match(); const d = el('div', 'account');
    if (this.me) { const w = el('div', 'as'); w.append(insignia(this.me.rank.n), 'Signed in as ', Object.assign(el('b'), { textContent: this.me.name }), ', ' + this.me.rank.name); d.append(w, btn('key', 'Your profile', () => { this.audio.click(); this.open = true; this.done = ''; this.record(); this.draw(); }), btn('key', 'Sign out', () => this.signOut())); return d; }
    d.append(name); if (this.me === null) { const w = el('div', 'why'), a = el('a'); a.textContent = 'What is stored'; a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; w.append('Optional: keeps your name for you, records your matches and earns you a rank. ', a); d.append(btn('key discord', 'Sign in with Discord', () => this.signIn()), w); } if (this.done) d.append(p('hint rdy', this.done)); return d;
  }
  page() {
    const out = [], r = this.rec, me = this.me; out.push(card(me.name, r?.rank || me.rank, r?.xp ?? me.xp)); if (r) { const d = el('div', 'play'); if (r.style) { const q = el('div'); q.append(radar(r.style), p('hint', `How you played your last ${r.style.n === 1 ? 'match' : r.style.n + ' matches'}. The dashed ring is about how the computer “Regular” plays.`)); d.append(q); } d.append(facts(r)); out.push(d); } const as = el('div', 'account'), i = el('input', 'rename'), lab = el('label', 'named', 'Name'); i.maxLength = 16; i.value = me.name; lab.append(i); const save = () => this.send('name', { name: i.value }, (a) => { me.name = a.name; this.tried = null; this.line?.postMessage('name'); this.done = 'Your name is now ' + a.name + '.'; this.draw(); }); i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) save(); }; as.append(lab, btn('key', 'Change name', save)); if (this.done) as.append(p('hint rdy', this.done)); out.push(as);
    if (!r) out.push(p('hint', 'Loading your matches…')); else {
      out.push(el('h3', '', 'Your last matches')); const l = el('div', 'rows'); for (const m of r.list) { const d = el('div', 'row past'), mine = m.players.find((x) => x.me), side = (f) => list(m.players.filter((x) => !x.me && f(x)).map((x) => (x.kind === 'ai' ? 'the computer (' + x.name + ')' : x.name))), w = side((x) => x.team === mine?.team), a = side((x) => x.team !== mine?.team); const cell = (cls, t) => { const c = el('div', cls); c.textContent = t; return c; }; d.append(cell('res ' + m.result, RESULT[m.result]), cell('', `${MAPS[m.map]?.name ?? 'Another map'}, ${Math.max(1, Math.round(m.secs / 60))} min`), cell('', (w ? `With ${w} against ` : 'Against ') + a), cell('xp', m.xp ? '+' + m.xp : ''), cell('dim', new Date(m.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))); l.append(d); }
      if (!r.list.length) l.append(p('hint', 'No matches yet. Every match of a minute or more is recorded here, single player too.')); out.push(l);
    }
    const g = el('div', 'go'); if (this.sure) g.append(p('lead', 'Delete your account? Your name becomes free and your rank and record are gone for good.'), btn('big', 'Delete for good', () => this.send('delete', { sure: true }, () => { this.done = 'Your account has been deleted.'; this.left(); })), btn('big alt', 'Keep it', () => { this.audio.click(); this.sure = false; this.draw(); }));
    else g.append(btn('big alt', this.back || 'Back to the games', () => { this.audio.click(); this.open = false; this.draw(); }), btn('key', 'Delete account', () => { this.audio.click(); this.sure = true; this.draw(); })); out.push(g); return out;
  }
}
// The same on the front page, in the corner. There is no connection to the match server there: it asks the account service itself, and where none
// answers (Play.command) the corner stays empty.
let known = false;
export class Corner {
  // page: shows the page of the account in the menu, home: goes back to the front page
  constructor(audio, page, home) { this.el = el('div', 'corner'); this.page = page; this.home = home; this.b = new AccountBox({ acc: { name: null }, state: 'off' }, audio, () => this.draw(), (s) => { this.b.done = s; this.draw(); }); this.b.back = 'Back'; this.start(); }
  async start() { if (!known) { try { known = !!(await this.b.ask('me')).on; } catch { /* no accounts here */ } } if (known && !this.b.shut) this.b.load(); }
  end() { clearTimeout(this.again); this.b.end(); }
  draw() {
    const b = this.b; if (this.at) { if (b.me && b.open) this.at.replaceChildren(...b.page()); else { this.at = null; this.home(); } } if (!known || b.me === undefined) return;
    if (b.me) { const w = card(b.me.name, b.me.rank, b.me.xp, true), g = el('div', 'two'), wait = career.way || ['sent', 'taken'].includes(b.me.solo?.state); w.title = b.me.name + ', ' + b.me.rank.name; clearTimeout(this.again); if (wait && !b.shut) { w.querySelector('small').textContent = 'The server is checking your last match…'; this.again = setTimeout(() => b.load(), 3000); } g.append(btn('key', 'Your profile', () => { b.audio.click(); b.open = true; b.done = ''; b.record(); this.page(); }), btn('key', 'Sign out', () => b.signOut())); return this.el.replaceChildren(w, g); }
    const w = el('div', 'why'), a = el('a'); a.textContent = 'What is stored'; a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; w.append('Optional. Keeps your name and your matches, and earns you a rank. ', a); this.el.replaceChildren(btn('key discord', 'Sign in with Discord', () => b.signIn()), w); if (b.done) this.el.prepend(p('hint rdy', b.done));
  }
}
