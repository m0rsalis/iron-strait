// The account on the front page and in the multiplayer lobby: signing in, the name, the record. The account itself lives on the server; a game that runs without one
// (Play.command, a local network) says so when the connection opens, and nothing of this appears.
import './account.css';
import { MAPS } from '../sim/map.js';
import { el } from './hud.js';
import { career } from '../career.js';
import { card, radar, facts, insignia } from './profile.js';
import { photo, cropper, choose, people } from './face.js';
const btn = (cls, text, f) => { const b = el('button', cls); b.textContent = text; b.onclick = f; return b; }, p = (cls, text) => { const e = el('p', cls); e.textContent = text; return e; };
const RESULT = { won: 'Won', lost: 'Lost', none: 'Not finished' };
export class AccountBox {
  // draw: shows the lobby again; say: shows a message in it
  constructor(net, audio, draw, say) { this.n = net; this.audio = audio; this.draw = draw; this.say = say; this.me = undefined; this.open = false; try { this.line = new BroadcastChannel('iron-strait-account'); this.line.onmessage = () => this.load(); } catch { /* signing in still works, after a reload */ } }
  end() { this.line?.close(); this.shut = true; }
  async ask(path, o) { const r = await fetch('/account/' + path, { cache: 'no-store', ...(o && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'The accounts cannot be reached at the moment.'), { code: r.status }); return j; }
  async load() { this.busy = true; try { this.me = (await this.ask('me')).me; } catch { this.me = null; } this.busy = false; this.rec = null; if (!this.me) { this.open = false; this.crop = null; } else if (this.open) this.record(); if (!this.shut) this.draw(); }
  // the picture: undefined asks for a file, null takes it away
  async face(raw) {
    this.audio.click(); this.done = ''; if (raw === undefined) return choose(async (f) => { try { const src = await photo(f); if (this.shut || !this.open || !this.me) return; this.crop = cropper(src, (d) => { this.crop = null; if (d) this.face(d); else { this.audio.click(); this.draw(); } }); this.draw(); } catch (e) { this.say(e.message); } });
    try { const r = raw ? await fetch('/account/picture', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/octet-stream' }, body: raw }) : null, a = r ? await r.json().catch(() => ({})) : await this.ask('nopicture', {}); if (r && !r.ok) throw Object.assign(new Error(a.error || 'The picture could not be sent.'), { code: r.status }); if (!this.me) return; this.me.pic = a.pic; this.done = !raw ? 'Your picture is gone.' : a.waits ? '' : 'This is your picture now.'; people.forget(this.me.id); this.line?.postMessage('picture'); } catch (e) { this.fail(e); } this.draw();
  }
  // Somebody else's profile. It lies over whatever is shown until it is closed
  async look(id) { this.audio.click(); this.told = ''; const l = this.other = { id }; this.draw(); try { l.p = await this.ask('player?id=' + id); } catch (e) { l.no = e.message; } if (this.other === l && !this.shut) this.draw(); }
  unlook() { this.audio.click(); this.other = null; this.draw(); }
  how(r, whose) { const d = el('div', 'play'); if (r.style) { const q = el('div'); q.append(radar(r.style), p('hint', `${whose} last ${r.style.n === 1 ? 'match' : r.style.n + ' matches'}. The dashed ring is about how the computer “Regular” plays.`)); d.append(q); } d.append(facts(r)); return d; }
  them() {
    const { id, p: q, no } = this.other, out = [], g = el('div', 'go'), mine = id === this.me?.id; if (q) { out.push(card(q)); if (q.n) out.push(this.how(q, 'How this player played the')); else out.push(p('hint', 'No matches yet.')); } else out.push(p('hint', no || 'Loading…')); if (this.told) out.push(p('hint rdy', this.told)); g.append(btn('big alt', 'Back', () => this.unlook()));
    if (q && !mine && !this.told) g.append(btn('key', 'Report name or picture', async () => { this.audio.click(); try { await this.ask('report', { id }); this.told = 'Thank you. Somebody will look at it.'; } catch (e) { this.told = e.message; } if (!this.shut) this.draw(); })); out.push(g); return out;
  }
  async record() { try { this.rec = await this.ask('matches'); } catch (e) { this.fail(e); } if (!this.shut) this.draw(); }
  fail(e) { if (e.code === 401) this.load(); this.say(e.message); }
  // the match server learns who somebody is when the connection opens: after signing in or out it takes a new one, once
  match() { const n = this.n, me = this.me?.name ?? null, k = `${me} ${n.acc.name}`; if (this.busy || me === n.acc.name || n.room || this.tried === k) return; this.tried = k; setTimeout(() => { if (this.shut || n.room || n.state !== 'on') return; const { name } = n; n.close(); n.connect(name); }); }
  signIn() { this.audio.click(); this.tried = null; if (!window.open('/account/in', 'iron-strait-account', 'popup,width=520,height=780')) location.href = '/account/in?page'; }
  async send(path, o, then) { this.audio.click(); this.done = ''; try { then(await this.ask(path, o)); } catch (e) { this.fail(e); } }
  signOut() { this.send('out', {}, () => this.left()); }
  left() { this.me = null; this.open = false; this.rec = null; this.crop = null; this.sure = false; this.tried = null; this.line?.postMessage('out'); this.draw(); }
  // the top of the lobby. name: the field for a guest's name
  row(name) {
    const n = this.n; if (!n.acc) return name; if (this.me === undefined && !this.busy) this.load(); if (this.me !== undefined) this.match(); const d = el('div', 'account');
    if (this.me) { const w = el('div', 'as'); w.append(insignia(this.me.rank.n), 'Signed in as ', Object.assign(el('b'), { textContent: this.me.name }), ', ' + this.me.rank.name); d.append(w, btn('key', 'Your profile', () => { this.audio.click(); this.open = true; this.other = null; this.done = ''; this.record(); this.draw(); }), btn('key', 'Sign out', () => this.signOut())); return d; }
    d.append(name); if (this.me === null) { const w = el('div', 'why'), a = el('a'); a.textContent = 'What is stored'; a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; w.append('Optional: keeps your name for you, records your matches and earns you a rank. ', a); d.append(btn('key discord', 'Sign in with Discord', () => this.signIn()), w); } if (this.done) d.append(p('hint rdy', this.done)); return d;
  }
  page() {
    if (this.other) return this.them(); const out = [], r = this.rec, me = this.me, top = el('div', 'top'), pics = el('div', 'pics'); top.append(card({ ...me, ...(r && { rank: r.rank, xp: r.xp }) }), pics); out.push(top); if (this.crop) out.push(this.crop); else if (me.face !== 2) { pics.append(btn('key', me.pic ? 'Change picture' : 'Choose a picture', () => this.face())); if (me.pic) pics.append(btn('key', 'Remove picture', () => this.face(null))); }
    if (me.face === 1 && me.pic) out.push(p('hint', 'Several players have reported your picture. Others see it again once somebody has looked at it.')); if (me.face === 2) out.push(p('hint', 'You cannot use a picture any more, because of an earlier one.')); if (r) out.push(this.how(r, 'How you played your')); const as = el('div', 'account'), i = el('input', 'rename'), lab = el('label', 'named', 'Name'); i.maxLength = 16; i.value = me.name; lab.append(i); const save = () => this.send('name', { name: i.value }, (a) => { me.name = a.name; this.tried = null; this.line?.postMessage('name'); this.done = 'Your name is now ' + a.name + '.'; this.draw(); }); i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) save(); }; as.append(lab, btn('key', 'Change name', save)); if (this.done) as.append(p('hint rdy', this.done)); out.push(as);
    if (!r) out.push(p('hint', 'Loading your matches…')); else {
      out.push(el('h3', '', 'Your last matches')); const l = el('div', 'rows'); for (const m of r.list) { const d = el('div', 'row past'), mine = m.players.find((x) => x.me), side = (f) => m.players.filter((x) => !x.me && f(x)).flatMap((x, i, l) => [i ? (i === l.length - 1 ? ' and ' : ', ') : '', x.kind === 'ai' ? 'the computer (' + x.name + ')' : x.id ? btn('link', x.name, () => this.look(x.id)) : x.name]), w = side((x) => x.team === mine?.team), a = side((x) => x.team !== mine?.team), all = el('div'); all.append(...(w.length ? ['With ', ...w, ' against '] : ['Against ']), ...a); const cell = (cls, t) => { const c = el('div', cls); c.textContent = t; return c; }; d.append(cell('res ' + m.result, RESULT[m.result]), cell('', `${MAPS[m.map]?.name ?? 'Another map'}, ${Math.max(1, Math.round(m.secs / 60))} min`), all, cell('xp', m.xp ? '+' + m.xp : ''), cell('dim', new Date(m.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))); l.append(d); }
      if (!r.list.length) l.append(p('hint', 'No matches yet. Every match of a minute or more is recorded here, single player too.')); out.push(l);
    }
    const g = el('div', 'go'); if (this.sure) g.append(p('lead', 'Delete your account? Your name becomes free and your rank and record are gone for good.'), btn('big', 'Delete for good', () => this.send('delete', { sure: true }, () => { this.done = 'Your account has been deleted.'; this.left(); })), btn('big alt', 'Keep it', () => { this.audio.click(); this.sure = false; this.draw(); }));
    else g.append(btn('big alt', this.back || 'Back to the games', () => { this.audio.click(); this.open = false; this.crop = null; this.draw(); }), btn('key', 'Delete account', () => { this.audio.click(); this.sure = true; this.draw(); })); out.push(g); return out;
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
    const b = this.b; if (this.at) { if (b.me && b.open) { this.at.replaceChildren(...b.page()); const h = this.at.parentElement?.querySelector('.head h2'); if (h) h.textContent = b.other ? b.other.p?.name || 'Player' : 'Your profile'; } else { this.at = null; this.home(); } } if (!known || b.me === undefined) return;
    if (b.me) { const w = card(b.me, true), g = el('div', 'two'), wait = career.way || ['sent', 'taken'].includes(b.me.solo?.state); w.title = b.me.name + ', ' + b.me.rank.name; clearTimeout(this.again); if (wait && !b.shut) { w.querySelector('small').textContent = 'The server is checking your last match…'; this.again = setTimeout(() => b.load(), 3000); } g.append(btn('key', 'Your profile', () => { b.audio.click(); b.open = true; b.other = b.crop = null; b.done = ''; b.record(); this.page(); }), btn('key', 'Sign out', () => b.signOut())); return this.el.replaceChildren(w, g); }
    const w = el('div', 'why'), a = el('a'); a.textContent = 'What is stored'; a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; w.append('Optional. Keeps your name and your matches, and earns you a rank. ', a); this.el.replaceChildren(btn('key discord', 'Sign in with Discord', () => b.signIn()), w); if (b.done) this.el.prepend(p('hint rdy', b.done));
  }
}
