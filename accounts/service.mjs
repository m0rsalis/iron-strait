// The account service: signing in with Discord, names and match history. It answers the browser under /account/ and, on a line of its own, the
// match servers. It is the only part of the game that keeps anything and the only one that talks to the outside. Without it everybody plays as a guest.
import http from 'node:http'; import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'; import { COOKIE, visitor, session } from '../server/visitor.mjs'; import { png, SIZE } from './face.mjs'; import { Here, Online } from './here.mjs';
const GO = COOKIE + '-go', DAY = 86400, BIG = 1e6, b64 = (n) => randomBytes(n).toString('base64url'), same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, text = (v, n) => typeof v === 'string' && v.length <= n;
const PLAY = ['len', 'mins', 'acts', 'far', 'near', 'lost', 'earned', 'kinds'], NO = ['shape', 'short', 'time', 'differs', 'version', 'failed'], ID = /^[\w-]{10,40}$/, PUB = /^[0-9a-f]{18}$/;
// a match report, held to its shape even though it comes from our own server
const report = (m) => m && text(m.id, 40) && /^[\w-]{10,40}$/.test(m.id) && int(m.map, 0, 999) && int(m.at, 0, 1e14) && int(m.secs, 0, 1e6) && Array.isArray(m.players) && m.players.length > 1 && m.players.length <= 16 && m.players.every((p) => p && (p.user === null || int(p.user, 1, 1e12)) && text(p.name, 40) && ['human', 'ai'].includes(p.kind) && int(p.faction, 0, 99) && int(p.team, 0, 99) && ['won', 'lost', 'none'].includes(p.result) && typeof p.vs === 'boolean' && (p.level == null || int(p.level, 0, 9)) && (p.nat == null || int(p.nat, 0, 99)) && (p.play == null || PLAY.every((k) => typeof p.play[k] === 'number' && p.play[k] >= 0 && p.play[k] <= 1e9)));
// what an older match server does not send yet may be missing; what nobody asked for is left out
const part = (m) => ({ id: m.id, map: m.map, at: m.at, secs: m.secs, players: m.players.map((p) => ({ user: p.user ?? null, name: p.name, kind: p.kind, faction: p.faction, team: p.team, result: p.result, vs: p.vs, level: p.level ?? null, nat: p.nat ?? null, play: p.play ? Object.fromEntries(PLAY.map((k) => [k, p.play[k]])) : null })) });
class Limit { // so many at once, then one every `each` ms, for every visitor
  constructor(n, each) { this.n = n; this.each = each; this.m = new Map(); }
  ok(by) { const t = Date.now(), e = this.m.get(by) || { k: this.n, t }; e.k = Math.min(this.n, e.k + (t - e.t) / this.each); e.t = t; this.m.delete(by); this.m.set(by, e); if (this.m.size > 5000) this.m.delete(this.m.keys().next().value); if (e.k < 1) return false; e.k--; return true; }
}
class No extends Error { constructor(code, s) { super(s); this.code = code; } }
const raw = (q, max) => new Promise((ok, no) => { let n = 0; const l = []; q.on('data', (d) => { n += d.length; if (n > max) { no(new No(413, 'too long')); q.destroy(); } else l.push(d); }); q.on('end', () => ok(Buffer.concat(l))); q.on('error', no); q.on('close', () => no(new No(400, 'cut off'))); });
const body = (q, max) => new Promise((ok, no) => { let n = 0; const l = []; q.on('data', (d) => { n += d.length; if (n > max) { no(new No(413, 'too long')); q.destroy(); } else l.push(d); }); q.on('end', () => { try { const o = JSON.parse(Buffer.concat(l)); if (!o || typeof o !== 'object') throw 0; ok(o); } catch { no(new No(400, 'no JSON')); } }); q.on('error', no); q.on('close', () => no(new No(400, 'cut off'))); });
export class Accounts {
  // o: { site: 'https://play.example.com', id, secret: of the application at Discord, discord: another address for tests, wait: ms for its answers }
  constructor(store, o) { this.s = store; this.o = { discord: 'https://discord.com', wait: 8000, ...o }; this.host = new URL(o.site).host; this.any = new Limit(60, 500); this.sign = new Limit(10, 15000); this.see = new Limit(120, 250); this.face = new Limit(8, 600000); this.tell = new Limit(5, 600000); this.asks = new Limit(20, 60000); this.here = new Here(store.now); this.online = new Online(store.now); setInterval(() => { this.here.sweep(); this.online.count(); }, 600000).unref(); this.busy = 0; this.load = 0; const make = (f) => { const s = http.createServer({ maxHeaderSize: 16384, headersTimeout: 10000, requestTimeout: 15000 }, (q, r) => f.call(this, q, r).catch((e) => { if (!e.code || typeof e.code !== 'number') console.error(q.method, (q.url || '').split('?')[0], e); if (!r.headersSent) this.json(r, { error: e instanceof No ? e.message : 'failed' }, e instanceof No ? e.code : 500); else r.destroy(); })); s.maxConnections = 256; return s; }; this.web = make(this.browser); this.game = make(this.server); }
  json(r, o, code = 200, more = {}) { r.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...more }).end(JSON.stringify(o)); }
  cookie(name, v, age) { return `${name}=${v}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`; }
  // the end of signing in, in a window of its own or in place of the game: tells the game and gets out of the way
  page(r, code, say, own, cookies, done) {
    const n = b64(16), to = own ? "location.replace('/')" : 'close()'; r.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${n}'; style-src 'nonce-${n}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`, 'Set-Cookie': cookies })
      .end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Iron Strait 1985</title><style nonce="${n}">body{margin:0;height:100vh;display:grid;place-content:center;gap:14px;text-align:center;background:#0b0d0c;color:#dcd9ca;font:18px sans-serif}a{color:#ffb84a}</style><p>${say}</p><a href="/">${own ? 'Back to the game' : 'Open the game here'}</a>${done ? `<script nonce="${n}">try{new BroadcastChannel('iron-strait-account').postMessage('in')}catch{}setTimeout(()=>{${to}},150)</script>` : ''}</html>`);
  }
  async browser(q, r) {
    const u = new URL(q.url, 'http://x'), token = session(q), by = visitor(q) || '-', at = `${q.method} ${u.pathname}`; if ((q.headers.host || '').toLowerCase() !== this.host) throw new No(421, 'unknown host'); const f = /^GET \/account\/picture\/([0-9a-f]{24})\.png$/.exec(at); if (!(f ? this.see : this.any).ok(by)) throw new No(429, 'Too many requests. Wait a moment.'); if (f) return this.picture(r, f[1], token);
    // only the game's own page may change anything: a form or a script elsewhere cannot name this origin
    if (at === 'POST /account/played') return this.played(q, r, u.searchParams, token); if (at === 'POST /account/picture') return this.show(q, r, token); let m; if (q.method === 'POST') { if (q.headers.origin !== this.o.site || !/^application\/json\b/.test(q.headers['content-type'] || '')) throw new No(403, 'not from here'); m = await body(q, 2000); }
    const gone = { 'Set-Cookie': this.cookie(COOKIE, '', 0) };
    switch (at) {
      case 'GET /account/me': { const a = await this.s.who(token); return this.json(r, { on: true, me: a && { id: a.pub, name: a.name, pic: a.pic, face: a.face, since: a.since, xp: a.xp, rank: a.rank, last: a.last, solo: a.solo } }, 200, token && !a ? gone : {}); }
      case 'GET /account/matches': { const l = await this.s.matches(token); if (!l) throw new No(401, 'You are not signed in.'); return this.json(r, l); }
      case 'POST /account/name': { const a = await this.s.rename(token, m.name); if (a.out) throw new No(401, 'You are not signed in.'); if (a.bad) throw new No(409, a.bad); return this.json(r, a); }
      case 'POST /account/solo': { const a = await this.s.begin(token); if (a.out) throw new No(401, 'You are not signed in.'); if (a.bad) throw new No(429, a.bad); return this.json(r, a); }
      case 'GET /account/player': { const id = u.searchParams.get('id') || '', a = PUB.test(id) && await this.s.player(id); if (!a) throw new No(404, 'This player does not exist any more.'); return this.json(r, a); }
      case 'GET /account/players': { const l = (u.searchParams.get('ids') || '').split(',').filter((x) => PUB.test(x)).slice(0, 20); return this.json(r, { l: await this.s.players([...new Set(l)]) }); }
      case 'POST /account/nopicture': { const a = await this.s.show(token, null); if (a.out) throw new No(401, 'You are not signed in.'); return this.json(r, a); }
      case 'POST /account/report': { if (!PUB.test(m.id)) throw new No(400, 'not a player'); if (!this.tell.ok(by)) throw new No(429, 'You have reported enough for the moment.'); const a = await this.s.report(token, m.id); if (a.gone) throw new No(404, 'This player does not exist any more.'); if (a.bad) throw new No(409, a.bad); return this.json(r, {}); }
      case 'POST /account/online': { if (m.win !== undefined) { if (typeof m.win !== 'string' || !/^[0-9a-f]{16}$/.test(m.win)) throw new No(400, 'not a game'); this.online.say(by, m.win, m.gone !== true); } return this.json(r, { n: this.online.count() }); }
      case 'POST /account/here': { if (!text(m.win, 20) || !text(m.at, 10)) throw new No(400, 'not a place'); const a = await this.s.pals(token); if (!a) throw new No(401, 'You are not signed in.'); this.here.say(a.user, m.win, m.at); return this.json(r, this.circle(a)); }
      case 'POST /account/friend': { const id = PUB.test(m.id) ? m.id : null; if (!id && !(text(m.name, 100) && m.name.trim())) throw new No(400, 'Who?'); if (!this.asks.ok(by)) throw new No(429, 'You have asked enough players for the moment.'); const a = await this.s.befriend(token, id ? { id } : { name: m.name }); if (a.out) throw new No(401, 'You are not signed in.'); if (a.bad) throw new No(409, a.bad); return this.json(r, this.circle(a)); }
      case 'POST /account/unfriend': { if (!PUB.test(m.id)) throw new No(400, 'not a player'); const a = await this.s.unfriend(token, m.id); if (a.out) throw new No(401, 'You are not signed in.'); return this.json(r, this.circle(a)); }
      case 'POST /account/hide': { const a = await this.s.hide(token, m.on === true); if (a.out) throw new No(401, 'You are not signed in.'); return this.json(r, this.circle(a)); }
      case 'POST /account/out': await this.s.leave(token); return this.json(r, {}, 200, gone);
      case 'POST /account/delete': if (m.sure !== true) throw new No(400, 'not confirmed'); if (!await this.s.remove(token)) throw new No(401, 'You are not signed in.'); return this.json(r, {}, 200, gone);
      case 'GET /account/in': {
        if (!this.sign.ok(by)) return this.page(r, 429, 'Too many attempts. Wait a minute and try again.', true, []); const state = b64(24), proof = b64(32), to = new URL('/oauth2/authorize', this.o.discord);
        to.search = new URLSearchParams({ response_type: 'code', client_id: this.o.id, scope: 'identify', redirect_uri: this.o.site + '/account/back', state, code_challenge: createHash('sha256').update(proof).digest('base64url'), code_challenge_method: 'S256' }); r.writeHead(302, { Location: String(to), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Set-Cookie': this.cookie(GO, [state, proof, u.searchParams.has('page') ? 1 : 0].join('.'), 600) }).end(); return;
      }
      case 'GET /account/back': return this.back(r, u.searchParams, (new RegExp(`(?:^|;\\s*)${GO}=([\\w.-]{1,200})(?:;|$)`).exec(q.headers.cookie || '')?.[1] || '').split('.'), token, by);
      default: throw new No(404, 'not found');
    }
  }
  // A single-player match that has been played: the orders, packed. Who may send it is settled before any of it is read; what is in it only the referee sees
  async played(q, r, p, token) {
    if (q.headers.origin !== this.o.site || q.headers['content-type'] !== 'application/gzip') throw new No(403, 'not from here'); const id = p.get('id') || '', sim = p.get('sim') || ''; if (!ID.test(id) || !/^[0-9a-f]{12}$/.test(sim)) throw new No(400, 'not a match'); if (+q.headers['content-length'] > BIG) throw new No(413, 'too long');
    const a = await this.s.due(token, id); if (a.out) throw new No(401, 'You are not signed in.'); if (a.bad) throw new No(409, a.bad); if (a.busy || this.load >= 8) throw new No(503, 'Too much to do at the moment.'); this.load++; try { const d = await raw(q, BIG); if (d.length < 20 || d[0] !== 0x1f || d[1] !== 0x8b) throw new No(400, 'not a match'); if (!await this.s.sent(token, id, sim, d)) throw new No(409, 'This match has been sent before.'); this.json(r, {}); } finally { this.load--; }
  }
  // Friends as the browser gets them. Only of a friend, and only if they do not mind, it says where they are
  circle({ hide, friends, asks, sent }) { const p = ({ id, name, pic, rank }) => ({ id, name, pic, rank }); return { hide, friends: friends.map((f) => ({ ...p(f), at: f.hide ? null : this.here.of(f.user) })), asks: asks.map(p), sent: sent.map(p) }; }
  // A new picture: the bare colours, see face.mjs. Anything of another size is not one
  async show(q, r, token) {
    if (q.headers.origin !== this.o.site || q.headers['content-type'] !== 'application/octet-stream') throw new No(403, 'not from here'); if (+q.headers['content-length'] !== SIZE) throw new No(400, 'not a picture'); const may = await this.s.mayShow(token); if (may.out) throw new No(401, 'You are not signed in.'); if (may.bad) throw new No(403, may.bad);
    if (this.load >= 8) throw new No(503, 'Too much to do at the moment.'); if (!this.face.ok(may.id)) throw new No(429, 'You have changed your picture often enough for now. Try again later.'); this.load++; try { const d = await raw(q, SIZE); if (d.length !== SIZE) throw new No(400, 'not a picture'); const a = await this.s.show(token, png(d)); if (a.out) throw new No(401, 'You are not signed in.'); if (a.bad) throw new No(403, a.bad); this.json(r, a); } finally { this.load--; }
  }
  async picture(r, id, token) { const f = await this.s.picture(id, token); if (!f) throw new No(404, 'not found'); r.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': f.length, 'Cache-Control': 'private, max-age=86400, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy': 'same-origin' }).end(f); }
  // Back from Discord. The state must be the one this very browser was sent away with, or somebody could sign others in to an account of theirs
  async back(r, p, [state, proof, own], old, by) {
    const page = own === '1', end = this.cookie(GO, '', 0), no = (code, s) => this.page(r, code, s, page, [end]); if (!state || !same(p.get('state'), state)) return no(400, 'This sign-in has run out or was started in another browser. Please try again.'); if (p.get('error')) return no(200, 'You have not signed in. You can close this window and play as a guest.'); const code = p.get('code'); if (!code || code.length > 500) return no(400, 'Discord sent an answer that makes no sense. Please try again.'); if (!this.sign.ok(by) || this.busy >= 20) return no(429, 'Too many attempts. Wait a minute and try again.');
    let who; this.busy++; try { who = await this.ask(code, proof); } catch (e) { console.error('Discord:', e.message); return no(502, 'Discord did not answer as expected. Please try again in a moment.'); } finally { this.busy--; }
    const { token } = await this.s.enter(who.id, who.name); if (old) await this.s.leave(old); this.page(r, 200, 'You are signed in. You can close this window.', page, [end, this.cookie(COOKIE, token, 90 * DAY)], true);
  }
  // The code becomes a key for one question, who this is; the key is then given back and nothing of it is kept
  async ask(code, proof) {
    const agent = `DiscordBot (${this.o.site}, 1)`, signal = AbortSignal.timeout(this.o.wait), api = this.o.discord + '/api/v10', me = 'Basic ' + Buffer.from(`${this.o.id}:${this.o.secret}`).toString('base64'), form = (path, f) => fetch(api + path, { method: 'POST', redirect: 'error', signal, headers: { 'User-Agent': agent, Authorization: me, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(f) });
    const t = await form('/oauth2/token', { grant_type: 'authorization_code', code, redirect_uri: this.o.site + '/account/back', code_verifier: proof }); if (!t.ok) throw new Error('token: ' + t.status); const { access_token: k } = await t.json(); if (typeof k !== 'string' || !k) throw new Error('token: none'); const w = await fetch(api + '/users/@me', { redirect: 'error', signal, headers: { 'User-Agent': agent, Authorization: 'Bearer ' + k } }); if (!w.ok) throw new Error('user: ' + w.status);
    const u = await w.json(); form('/oauth2/token/revoke', { token: k, token_type_hint: 'access_token' }).then((x) => x.body?.cancel()).catch(() => {}); if (typeof u.id !== 'string' || !/^\d{5,25}$/.test(u.id)) throw new Error('user: no id'); return { id: u.id, name: String(u.global_name || u.username || '') };
  }
  // For the match servers, an older version among them for a while after an update: what they ask and get here may grow, but not change
  async server(q, r) {
    const m = q.method === 'POST' ? await body(q, 8000) : null; switch (m && q.url) {
      case '/hello': return this.json(r, await this.s.hello(text(m.session, 100) ? m.session : null, m.name));
      case '/match': if (!report(m)) throw new No(400, 'not a match'); return this.json(r, { new: await this.s.note(part(m)) });
      // for the referee
      case '/job': return this.json(r, { job: await this.s.job() });
      case '/verdict': if (!text(m.id, 40) || !(m.no === undefined ? report({ ...m, at: 0, players: Array.isArray(m.players) && m.players.map((p) => p && { ...p, user: null }) }) : NO.includes(m.no))) throw new No(400, 'not a verdict'); return this.json(r, { new: await this.s.verdict(m.id, m.no ? { no: m.no } : part({ ...m, at: 0 })) });
      default: throw new No(404, 'not found');
    }
  }
}
