// The friends of a player who is signed in, and where they are. While the game is open it tells the account service every now and then where this
// player is and hears about the friends in return. The service keeps that in memory only.
const EACH = 45000, SOON = 10000 /* outside a match: an invitation should not take long */, win = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 18);
class Friends {
  // l: { hide, friends: [{ id, name, pic, rank, at }], asks, sent } or null; where: says where this player is, set in main.js
  constructor() { this.l = null; this.on = false; this.where = () => 'menu'; this.hear = new Set(); addEventListener('pagehide', () => this.bye()); addEventListener('pageshow', (e) => { if (e.persisted && this.on) this.beat(); }); }
  async ask(path, o, more) { const r = await fetch('/account/' + path, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(8000), ...more }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'The accounts cannot be reached at the moment.'), { code: r.status }); return j; }
  // me: who is signed in now, or null
  who(me) { const id = me?.id || null; if (id === this.me) return; this.me = id; this.on = !!id; clearInterval(this.timer); this.put(null); if (id) { this.last = 0; this.timer = setInterval(() => { if (this.where() !== this.at || Date.now() - this.last > (this.at === 'solo' || this.at === 'match' ? EACH : SOON)) this.beat(); }, 3000); this.beat(); } }
  async beat() { const { me } = this; this.last = Date.now(); this.at = this.where(); try { const l = await this.ask('here', { win, at: this.at }); if (this.me === me) this.put(l); } catch (e) { if (e.code === 401 && this.me === me) this.who(null); } }
  bye() { if (this.on) this.ask('here', { win, at: 'gone' }, { keepalive: true }).catch(() => {}); }
  // tells the pages that show friends, if there is something new
  put(l) { const s = JSON.stringify(l); if (s === this.s) return; this.s = s; this.l = l; for (const f of [...this.hear]) f(); }
  // how somebody stands to this player: 'friend', 'asks', 'sent' or null
  of(id) { const l = this.l, has = (k) => l?.[k].find((p) => p.id === id); return has('friends') ? 'friend' : has('asks') ? 'asks' : has('sent') ? 'sent' : null; }
  async do(path, o) { const { me } = this, l = await this.ask(path, o); if (this.me === me) this.put(l); return l; }
  get online() { return this.l ? this.l.friends.filter((p) => p.at).length : 0; }
}
export const friends = new Friends();
export const PLACE = { menu: 'Online', lobby: 'In the multiplayer lobby', solo: 'Playing against the computer', match: 'In a multiplayer match' };
