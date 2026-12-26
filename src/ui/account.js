// The account on the front page and in the multiplayer lobby: signing in, the name, the record. The account itself lives on the server; a game that runs without one
// (Play.command, a local network) says so when the connection opens, and nothing of this appears.
import './account.css';
import { MAPS } from '../sim/map.js';
import { el } from './hud.js';
import { career } from '../career.js';
import { card, radar, facts, insignia } from './profile.js';
import { photo, cropper, choose, people, chip } from './face.js';
import { friends, PLACE } from '../friends.js';
const btn = (cls, text, f) => { const b = el('button', cls); b.textContent = text; b.onclick = f; return b; }, p = (cls, text) => { const e = el('p', cls); e.textContent = text; return e; };
const RESULT = { won: 'Won', lost: 'Lost', none: 'Not finished' };
export class AccountBox {
  // draw: shows the lobby again; say: shows a message in it
  constructor(net, audio, draw, say) { this.n = net; this.audio = audio; this.draw = draw; this.say = say; this.wish = ''; /* the name of a friend to be */ friends.hear.add(this.heard = () => { const { l } = friends; if (l) people.know([...l.friends, ...l.asks, ...l.sent]); if (!this.shut && this.me) this.draw(); }); this.me = undefined; this.open = false; try { this.line = new BroadcastChannel('iron-strait-account'); this.line.onmessage = () => this.load(); } catch { /* signing in still works, after a reload */ } }
  end() { this.line?.close(); this.shut = true; friends.hear.delete(this.heard); }
  async ask(path, o) { const r = await fetch('/account/' + path, { cache: 'no-store', ...(o && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'The accounts cannot be reached at the moment.'), { code: r.status }); return j; }
  async load() { this.busy = true; try { this.me = (await this.ask('me')).me; } catch { this.me = null; } if (!this.shut) friends.who(this.me); this.busy = false; this.rec = null; if (!this.me) { this.open = false; this.crop = null; } else if (this.open) this.record(); if (!this.shut) this.draw(); }
  // the picture: undefined asks for a file, null takes it away
  async face(raw) {
    this.audio.click(); this.done = ''; if (raw === undefined) return choose(async (f) => { try { const src = await photo(f); if (this.shut || !this.open || !this.me) return; this.crop = cropper(src, (d) => { this.crop = null; if (d) this.face(d); else { this.audio.click(); this.draw(); } }); this.draw(); } catch (e) { this.say(e.message); } });
    try { const r = raw ? await fetch('/account/picture', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/octet-stream' }, body: raw }) : null, a = r ? await r.json().catch(() => ({})) : await this.ask('nopicture', {}); if (r && !r.ok) throw Object.assign(new Error(a.error || 'The picture could not be sent.'), { code: r.status }); if (!this.me) return; this.me.pic = a.pic; this.done = !raw ? 'Your picture is gone.' : a.waits ? '' : 'This is your picture now.'; people.forget(this.me.id); this.line?.postMessage('picture'); } catch (e) { this.fail(e); } this.draw();
  }
  // Somebody else's profile. It lies over whatever is shown until it is closed
  async look(id) { this.audio.click(); this.told = this.no = ''; const l = this.other = { id }; this.draw(); try { l.p = await this.ask('player?id=' + id); } catch (e) { l.no = e.message; } if (this.other === l && !this.shut) this.draw(); }
  unlook() { this.audio.click(); this.other = null; this.done = this.no = ''; this.draw(); }
  how(r, whose) { const d = el('div', 'play'); if (r.style) { const q = el('div'); q.append(radar(r.style), p('hint', `${whose} last ${r.style.n === 1 ? 'match' : r.style.n + ' matches'}. The dashed ring is about how the computer “Regular” plays.`)); d.append(q); } d.append(facts(r)); return d; }
  them() {
    const { id, p: q, no } = this.other, out = [], g = el('div', 'go'), mine = id === this.me?.id; if (q) { out.push(card(q)); if (q.n) out.push(this.how(q, 'How this player played the')); else out.push(p('hint', 'No matches yet.')); } else out.push(p('hint', no || 'Loading…')); if (this.told) out.push(p('hint rdy', this.told)); g.append(btn('big alt', 'Back', () => this.unlook()));
    if (q && this.me && !mine && friends.l) { const s = friends.of(id), f = friends.l.friends.find((x) => x.id === id), ask = (t) => btn('key', t, () => this.pal('friend', { id }, () => {})); if (s === 'friend') out.push(p('hint rdy', `You are friends. ${PLACE[f.at] || 'Not here at the moment'}.`)); else if (s === 'sent') out.push(p('hint', 'You have asked this player to be your friend.')); else g.append(ask(s === 'asks' ? 'Accept as a friend' : 'Ask to be friends')); if (this.no) out.push(p('hint no', this.no)); }
    if (q && !mine && !this.told) g.append(btn('key', 'Report name or picture', async () => { this.audio.click(); try { await this.ask('report', { id }); this.told = 'Thank you. Somebody will look at it.'; } catch (e) { this.told = e.message; } if (!this.shut) this.draw(); })); out.push(g); return out;
  }
  async record() { try { this.rec = await this.ask('matches'); } catch (e) { this.fail(e); } if (!this.shut) this.draw(); }
  fail(e) { if (e.code === 401) this.load(); this.say(e.message); }
  // the match server learns who somebody is when the connection opens: after signing in or out it takes a new one, once
  match() { const n = this.n, me = this.me?.name ?? null, k = `${me} ${n.acc.name}`; if (this.busy || me === n.acc.name || n.room || this.tried === k) return; this.tried = k; setTimeout(() => { if (this.shut || n.room || n.state !== 'on') return; const { name } = n; n.close(); n.connect(name); }); }
  signIn() { this.audio.click(); this.tried = null; if (!window.open('/account/in', 'iron-strait-account', 'popup,width=520,height=780')) location.href = '/account/in?page'; }
  async send(path, o, then) { this.audio.click(); this.done = ''; try { then(await this.ask(path, o)); } catch (e) { this.fail(e); } }
  signOut() { friends.bye(); this.send('out', {}, () => this.left()); }
  left() { friends.who(null); this.pals = false; this.me = null; this.open = false; this.rec = null; this.crop = null; this.sure = false; this.tried = null; this.line?.postMessage('out'); this.draw(); }
  // the top of the lobby. name: the field for a guest's name
  row(name) {
    const n = this.n; if (!n.acc) return name; if (this.me === undefined && !this.busy) this.load(); if (this.me !== undefined) this.match(); const d = el('div', 'account');
    if (this.me) { const w = el('div', 'as'); w.append(insignia(this.me.rank.n), 'Signed in as ', Object.assign(el('b'), { textContent: this.me.name }), ', ' + this.me.rank.name); d.append(w, btn('key', 'Your profile', () => { this.show(false); this.draw(); }), this.friendly(() => { this.show(true); this.draw(); }), btn('key', 'Sign out', () => this.signOut())); return d; }
    d.append(name); if (this.me === null) { const w = el('div', 'why'), a = el('a'); a.textContent = 'What is stored'; a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; w.append('Optional: keeps your name for you, records your matches and earns you a rank. ', a); d.append(btn('key discord', 'Sign in with Discord', () => this.signIn()), w); } if (this.done) d.append(p('hint rdy', this.done)); return d;
  }
  // opens the own profile, or the friends
  show(pals) { this.audio.click(); this.open = true; this.pals = pals; this.sure = false; this.other = this.crop = this.gone = null; this.done = this.no = ''; if (pals) friends.beat(); else this.record(); }
  get title() { return this.other ? this.other.p?.name || 'Player' : this.pals ? 'Friends' : 'Your profile'; }
  // the button to the friends: how many are there, and whether somebody waits for an answer
  friendly(f) { const n = friends.online, q = friends.l?.asks.length || 0, b = btn('key' + (q ? ' news' : ''), 'Friends' + (n ? `, ${n} online` : ''), f); if (q) { const i = el('i'); i.textContent = q; i.title = q === 1 ? 'Somebody wants to be your friend' : q + ' players want to be your friends'; b.append(i); } return b; }
  async pal(path, o, then) { this.audio.click(); this.done = this.no = ''; try { const l = await friends.do(path, o); then?.(l); } catch (e) { this.no = e.message; if (e.code === 401) this.load(); } if (!this.shut) this.draw(); }
  // the friends, and who wants to be one. games: puts a button to a friend's open game into the row, where there is one
  circle() {
    const { l } = friends, out = [], add = el('div', 'account'), lab = el('label', 'named', 'Name of a player'), i = el('input', 'wish'); i.maxLength = 30; i.value = this.wish; i.autocomplete = 'off'; i.spellcheck = false; i.oninput = () => { this.wish = i.value; }; const go = () => { if (!this.wish.trim()) return; const name = this.wish.trim(), before = friends.l?.friends.length ?? 0; this.pal('friend', { name }, (l) => { this.wish = ''; for (const f of document.querySelectorAll('input.wish')) f.value = ''; this.done = l.friends.length > before ? 'You are friends now.' : 'You have asked. Now it is up to them.'; }); }; i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) go(); }; lab.append(i); add.append(lab, btn('key', 'Ask to be friends', go)); if (this.no) add.append(p('hint no', this.no)); else if (this.done) add.append(p('hint rdy', this.done)); out.push(add);
    if (!l) out.push(p('hint', 'Loading your friends…')); else {
      const rows = (title, list, f) => { if (!list.length) return; const d = el('div', 'rows'); for (const q of list) { const r = el('div', 'row pal'), n = el('div', 'who'), t = el('div', q.at ? 'rdy' : 'dim'); n.append(chip(q.id, q.name, (id) => this.look(id)), q.name); r.append(n, t, ...f(q, t)); d.append(r); } out.push(el('h3', '', title), d); };
      rows(l.asks.length === 1 ? 'Wants to be your friend' : 'Want to be your friends', l.asks, (q, t) => { t.textContent = q.rank.name; return [btn('key', 'Accept', () => this.pal('friend', { id: q.id })), btn('key', 'No', () => this.pal('unfriend', { id: q.id }))]; });
      rows('Your friends', [...l.friends].sort((a, b) => !a.at - !b.at), (q, t) => { t.textContent = PLACE[q.at] || 'Not here'; const end = this.gone === q.id ? btn('key', 'Really remove?', () => { this.gone = null; this.pal('unfriend', { id: q.id }); }) : btn('key', 'Remove', () => { this.audio.click(); this.gone = q.id; this.draw(); }); return [this.games?.(q) || el('span'), end]; });
      rows('You have asked', l.sent, (q, t) => { t.textContent = 'No answer yet'; return [el('span'), btn('key', 'Take back', () => this.pal('unfriend', { id: q.id }))]; }); if (!l.friends.length && !l.asks.length && !l.sent.length) out.push(p('hint', 'No friends yet. Type the name of a player with an account, or open a profile from the lobby or your list of matches.'));
      const h = el('label', 'tick'), c = el('input'); c.type = 'checkbox'; c.checked = !l.hide; c.onchange = () => this.pal('hide', { on: !c.checked }); h.append(c, 'My friends can see when I am online'); out.push(h);
    }
    const g = el('div', 'go'); g.append(btn('big alt', this.back || 'Back to the games', () => { this.audio.click(); this.open = false; this.draw(); })); out.push(g); return out;
  }
  page() {
    if (this.other) return this.them(); if (this.pals) return this.circle(); const out = [], r = this.rec, me = this.me, top = el('div', 'top'), pics = el('div', 'pics'); top.append(card({ ...me, ...(r && { rank: r.rank, xp: r.xp }) }), pics); out.push(top); if (this.crop) out.push(this.crop); else if (me.face !== 2) { pics.append(btn('key', me.pic ? 'Change picture' : 'Choose a picture', () => this.face())); if (me.pic) pics.append(btn('key', 'Remove picture', () => this.face(null))); }
    if (me.face === 1 && me.pic) out.push(p('hint', 'Several players have reported your picture. Others see it again once somebody has looked at it.')); if (me.face === 2) out.push(p('hint', 'You cannot use a picture any more, because of an earlier one.')); if (r) out.push(this.how(r, 'How you played your')); const as = el('div', 'account'), i = el('input', 'rename'), lab = el('label', 'named', 'Name'); i.maxLength = 16; i.value = me.name; lab.append(i); const save = () => this.send('name', { name: i.value }, (a) => { me.name = a.name; this.tried = null; this.line?.postMessage('name'); this.done = 'Your name is now ' + a.name + '.'; this.draw(); }); i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) save(); }; as.append(lab, btn('key', 'Change name', save)); if (this.done) as.append(p('hint rdy', this.done)); out.push(as);
    if (!r) out.push(p('hint', 'Loading your matches…')); else {
      out.push(el('h3', '', 'Your last matches')); const l = el('div', 'rows'); for (const m of r.list) { const d = el('div', 'row past'), mine = m.players.find((x) => x.me), side = (f) => m.players.filter((x) => !x.me && f(x)).flatMap((x, i, l) => [i ? (i === l.length - 1 ? ' and ' : ', ') : '', x.kind === 'ai' ? 'the computer (' + x.name + ')' : x.id ? btn('link', x.name, () => this.look(x.id)) : x.name]), w = side((x) => x.team === mine?.team), a = side((x) => x.team !== mine?.team), all = el('div'); all.append(...(w.length ? ['With ', ...w, ' against '] : ['Against ']), ...a); const cell = (cls, t) => { const c = el('div', cls); c.textContent = t; return c; }; d.append(cell('res ' + m.result, RESULT[m.result]), cell('', `${MAPS[m.map]?.name ?? 'Another map'}, ${Math.max(1, Math.round(m.secs / 60))} min`), all, cell('xp', m.xp ? '+' + m.xp : ''), cell('dim', new Date(m.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))); l.append(d); }
      if (!r.list.length) l.append(p('hint', 'No matches yet. Every match of a minute or more is recorded here, single player too.')); out.push(l);
    }
    const g = el('div', 'go'); if (this.sure) g.append(p('lead', 'Delete your account? Your name becomes free and your rank and record are gone for good.'), btn('big', 'Delete for good', () => this.send('delete', { sure: true }, () => { this.done = 'Your account has been deleted.'; this.left(); })), btn('big alt', 'Keep it', () => { this.audio.click(); this.sure = false; this.draw(); }));
    else g.append(btn('big alt', this.back || 'Back to the games', () => { this.audio.click(); this.open = false; this.crop = null; this.draw(); }), btn('key', 'Delete account', () => { this.audio.click(); this.sure = true; this.draw(); })); out.push(g); return out;
  }
}
// Drawing anew must not take the cursor out of a field somebody is typing in
export function kept(root, draw) { const a = document.activeElement, k = root.contains(a) && a.tagName === 'INPUT' && a.className && [a.className, a.value, a.selectionStart]; draw(); const i = k && root.querySelector('input.' + k[0]); if (i) { i.value = k[1]; i.focus(); i.setSelectionRange(k[2], k[2]); } }
// The same on the front page, in the corner. There is no connection to the match server there: it asks the account service itself, and where none
// answers (Play.command) the corner stays empty.
let known = false;
export class Corner {
  // page: shows the page of the account in the menu, home: goes back to the front page
  constructor(audio, page, home) { this.el = el('div', 'corner'); this.page = page; this.home = home; this.b = new AccountBox({ acc: { name: null }, state: 'off' }, audio, () => this.draw(), (s) => { this.b.done = s; this.draw(); }); this.b.back = 'Back'; this.start(); }
  async start() { if (!known) { try { known = !!(await this.b.ask('me')).on; } catch { /* no accounts here */ } } if (known && !this.b.shut) this.b.load(); }
  end() { clearTimeout(this.again); this.b.end(); }
  draw() {
    const b = this.b; if (this.at) { if (b.me && b.open) { kept(this.at, () => this.at.replaceChildren(...b.page())); const h = this.at.parentElement?.querySelector('.head h2'); if (h) h.textContent = b.title; } else { this.at = null; this.home(); } } if (!known || b.me === undefined) return;
    if (b.me) { const w = card(b.me, true), g = el('div', 'two'), wait = career.way || ['sent', 'taken'].includes(b.me.solo?.state); w.title = b.me.name + ', ' + b.me.rank.name; clearTimeout(this.again); if (wait && !b.shut) { w.querySelector('small').textContent = 'The server is checking your last match…'; this.again = setTimeout(() => b.load(), 3000); } g.append(btn('key', 'Your profile', () => { b.show(false); this.page(); }), b.friendly(() => { b.show(true); this.page(); }), btn('key', 'Sign out', () => b.signOut())); return this.el.replaceChildren(w, g); }
    const w = el('div', 'why'), a = el('a'); a.textContent = 'What is stored'; a.href = '/privacy.html'; a.target = '_blank'; a.rel = 'noopener'; w.append('Optional. Keeps your name and your matches, and earns you a rank. ', a); this.el.replaceChildren(btn('key discord', 'Sign in with Discord', () => b.signIn()), w); if (b.done) this.el.prepend(p('hint rdy', b.done));
  }
}
