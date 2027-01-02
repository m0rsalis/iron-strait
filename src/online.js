// The player's end of a multiplayer match: the connection, the room, and the turns that arrive from the server.
// After an update the server of the old version goes on until its matches are over, next to the new one. /play leads to the new one, /play/<name>
// to a certain one: with the seat a player keeps the name of its server, to find the way back after a lost connection or a reloaded page.
import { TURN, apply } from './sim/match.js';
const KEY = 'iron-strait-seat', store = (() => { try { return sessionStorage; } catch { return null; } })();
export class Online {
  constructor(url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play`, keep = store) { this.url = url; this.keep = keep; this.on = {}; this.room = null; this.me = -1; this.rooms = []; this.lan = { on: false, urls: [], can: false }; this.state = 'off'; this.reset(); }
  get token() { return this.keep?.getItem(KEY) || null; } set token(t) { if (t) { this.keep?.setItem(KEY, t); this.keep?.setItem(KEY + '-at', this.srv || ''); } else { this.keep?.removeItem(KEY); this.keep?.removeItem(KEY + '-at'); } }
  get home() { return this.token && this.keep.getItem(KEY + '-at') || ''; }
  emit(k, ...a) { this.on[k]?.(...a); }
  reset() { this.turns = new Map(); this.have = 0; this.live = false; this.paused = null; this.run = false; this.over = false; this.lagA = 3; this.seen = performance.now(); this.bad = 0; this.stale = false; }
  connect(name) {
    clearTimeout(this.retry); this.name = name; this.quit = false; this.set(this.state === 'back' ? 'back' : 'wait'); const at = this.home; let s, up = false; try { s = this.s = new WebSocket(at ? this.url + '/' + at : this.url); } catch { return this.set('none'); } const mine = () => this.s === s;
    s.onopen = () => mine() && s.send(JSON.stringify({ k: 'hello', v: __SIM__, name })); s.onmessage = (e) => { up = true; if (mine()) this.take(JSON.parse(e.data), at); };
    s.onclose = async (e) => {
      if (!mine()) return; if (at && !up && await this.gone(at)) { if (!mine()) return; this.ended(); return this.connect(name); } if (!mine()) return; this.s = null; if (this.quit || this.state === 'old') return;
      if (e.code === 1001 && up && !this.run) { this.room = null; return this.connect(name); } /* the server goes, a newer one is there */ if (this.token && (this.run || at)) { this.set('back'); this.retry = setTimeout(() => this.connect(name), 1500); } else { this.room = null; this.set('none'); }
    };
  }
  // the server of the match has stopped: the proxy answers for it. No answer at all only means that the connection is down
  async gone(at) { try { return (await fetch(`${this.url.replace(/^ws/, 'http')}/${at}`, { cache: 'no-store' })).status === 502; } catch { return false; } }
  // the match is no more
  ended() { this.token = null; this.room = null; if (this.run && !this.over) { this.run = false; this.emit('lost'); } else this.run = false; }
  close() { this.quit = true; clearTimeout(this.retry); this.s?.close(); this.s = null; this.room = null; this.set('off'); }
  set(s) { this.state = s; this.emit('state', s); }
  send(o) { if (this.s?.readyState !== 1) return false; this.s.send(JSON.stringify(o)); return true; }
  // order: false when there is no connection to carry it
  act(c) { return this.live && this.paused === null && this.state === 'on' && this.send({ k: 'c', c }); }
  leave() { this.token = null; this.send({ k: 'leave' }); this.room = null; this.me = -1; this.reset(); }
  // into a certain game, as soon as there is a connection
  go(id) { this.want = id; if (this.state !== 'on') return; this.want = null; if (this.room?.id === id) return; if (this.room) this.leave(); this.send({ k: 'join', id }); }
  // to: the name of the server this connection was meant for, '' for the current one
  take(m, to = '') {
    this.seen = performance.now();
    switch (m.k) {
      case 'hi': this.srv = m.at; this.acc = m.acc || null; /* { name }: this server knows accounts; the name of the one signed in, or null */ this.names = !!m.names; /* games can have a name and a pass phrase */ this.lan = m.lan; this.rooms = m.l; this.set('on'); if (this.token) this.send({ k: 'back', token: this.token, n: this.run && !this.stale ? this.have : 0 }); else if (this.want) this.go(this.want); break;
      case 'old': this.set('old'); this.emit('page', to, m.v); break;
      case 'rooms': this.rooms = m.l; this.emit('room'); break; case 'lan': this.lan = m.lan; this.emit('room'); break;
      case 'seat': this.token = m.token; break; case 'lost': this.ended(); this.emit('room'); if (to) this.connect(this.name); break;
      case 'room': this.room = m.r; this.me = m.me; this.emit('room'); break; case 'out': this.room = null; this.token = null; if (m.s) this.emit('err', m.s); if (this.run && !this.over) { this.run = false; this.emit('lost'); } this.emit('room'); break;
      case 'err': this.emit('err', m.s); break; case 'chat': this.emit('chat', m); break; case 'asked': this.emit('asked', m.id); break;
      case 'go': this.reset(); this.run = true; this.pid = m.pid; this.emit('go', m.cfg, m.pid); break; case 'wait': this.waitFor = m.l; this.emit('wait', m.l); break; case 'load': this.emit('load', m); break; case 'begin': this.live = true; this.waitFor = null; this.emit('begin'); break;
      // everything since turn `from`: after a short break only what is missing, otherwise the whole match
      case 'log': { const fresh = !this.run || this.stale || m.from !== this.have; if (fresh) { const b = this.bad; this.reset(); this.bad = b; this.run = true; } for (const [n, c] of m.l) this.turns.set(n, { c }); this.have = m.to; this.pid = m.pid; this.live = m.live; this.paused = m.paused; if (fresh) this.emit('again', m.cfg, m.pid); else this.emit('begin'); break; }
      case 't': if (!this.run || m.n !== this.have) break; if (m.c || m.s !== undefined) this.turns.set(m.n, m); this.have++; if (this.have % 10 === 0) this.send({ k: 'at', n: this.at || 0 }); break;
      case 'pause': this.paused = m.on ? m.by : null; this.emit('pause', m); break; case 'who': this.emit('who', m); break; case 'over': this.over = true; this.live = false; break;
    }
  }
  // May the world take its next step? At the start of a turn that needs the turn, and carries out its commands.
  gate(w) {
    if (w.tick % TURN) return true; const n = w.tick / TURN; if (n >= this.have) return false; const t = this.turns.get(n); this.at = n; if (!t) return true;
    if (t.s !== undefined && t.s !== w.sum()) { if (!this.stale) { this.stale = true; this.bad++; console.warn('out of step at turn', n); this.emit('desync', this.bad); } return false; } this.turns.delete(n); apply(w, t.c); return true;
  }
  // a player who comes back into a running match: everything that has happened so far, at full speed and unseen. What left a mark on the ground is kept for the picture
  async replay(w, frame, P) { const to = this.have * TURN; if (!to) return; /* a match that only begins: what is on its way, the transport aeroplanes for one, has still to be shown */ const keep = w.events.splice(0); let t = performance.now(); while (w.tick < to && this.gate(w)) { w.step(); for (const o of w.events.splice(0)) if (o.t === 'placed' || o.t === 'fell' || o.t === 'burnt' || o.t === 'die' && o.e.kind === 'b' || o.t === 'sold') keep.push(o); if (performance.now() - t > 40) { P(w.tick / to); await frame(); t = performance.now(); } } w.events.push(...keep.filter((o) => o.t === 'fell' || o.e && w.ents.get(o.e.id) === o.e)); }
  // after the page had to load again in the middle of a match: the world is still there, as far as turn `have`
  resume({ have, pid, name }) { this.reset(); this.run = true; this.have = have; this.pid = pid; this.connect(name || 'Player'); }
  resync() { return this.send({ k: 'back', token: this.token, n: 0 }); }
  behind(w) { return this.have * TURN - w.tick; }
  // How fast to play: about three ticks behind the server, so that a late message does not stop the picture; faster to catch up
  rate(w, dt) { const l = this.behind(w); this.lagA += (l - this.lagA) * Math.min(1, dt * 2); return l > 400 ? 24 : l > 60 ? 6 : l > 14 ? 1.8 : Math.max(.9, Math.min(1.2, 1 + (this.lagA - 3.5) * .05)); }
}
