// The match server's line to the account service (accounts/). Nothing here may hold up a game: without an answer everybody plays as a guest, and
// a result that could not be delivered is tried again until this server stops.
import http from 'node:http';
export class Book {
  constructor(file, o = {}) { this.file = file; this.o = { wait: 1500, again: 5000, ...o }; this.seen = false; this.due = []; }
  ask(path, m) {
    return new Promise((ok, no) => { const q = http.request({ socketPath: this.file, path, method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(this.o.wait) }, (r) => { let s = ''; r.setEncoding('utf8'); r.on('data', (d) => { s += d; if (s.length > 10000) q.destroy(new Error('too long')); }); r.on('error', no); r.on('end', () => { try { if (r.statusCode !== 200) throw Object.assign(new Error('answer ' + r.statusCode), { code: r.statusCode }); ok(JSON.parse(s)); } catch (e) { no(e); } }); }); q.on('error', no); q.end(JSON.stringify(m)); });
  }
  // who comes in: { user: { id, name } or null, taken: whether a guest has typed the name of an account }. null: this server knows no accounts
  async hello(session, name) { try { const r = await this.ask('/hello', { session, name }); this.seen = true; return { user: r.user || null, taken: !!r.taken }; } catch (e) { if (this.seen) console.error('accounts:', e.message); return this.seen ? { user: null, taken: false, down: true } : null; } }
  // may this player ask that friend in? to: the public number of the friend
  async invite(m) { try { return !!(await this.ask('/invite', m)).ok; } catch (e) { console.error('accounts:', e.message); return null; } }
  note(m) { if (this.due.length < 500) this.due.push(m); this.send(); }
  async send() {
    if (this.busy) return; this.busy = true; clearTimeout(this.timer); while (this.due.length) try { await this.ask('/match', this.due[0]); this.due.shift(); } catch (e) { if (e.code === 400) { console.error('accounts: a match was not accepted'); this.due.shift(); continue; } this.timer = setTimeout(() => this.send(), this.o.again); this.timer.unref?.(); break; } this.busy = false;
  }
  // before the server stops: what is still to be delivered, but not for longer than ms
  async end(ms) { const till = Date.now() + ms; while (this.due.length && Date.now() < till) { this.send(); await new Promise((r) => setTimeout(r, 100)); } }
}
