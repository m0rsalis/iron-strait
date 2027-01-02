// Experience for the matches of a player who is signed in. A single-player match gets its number from the account service when it begins; at the end
// the orders go there, and the match is played again to see how it went. Without an account, or without an answer, a match is simply not counted.
// why a match does not count: what the referee says (accounts/referee.mjs and replay.mjs)
const WHY = { version: 'The game has been updated since this page was opened, so this match brings no experience. Reload the page before the next one.', differs: 'The server played this match again and it went differently there, so it brings no experience.', failed: 'The server ran out of time with this match, so it brings no experience.' };
const LEAST = 1200, sleep = (t) => new Promise((r) => { setTimeout(r, t); });
async function ask(path, o = {}, ms = 8000) { const r = await fetch('/account/' + path, { cache: 'no-store', signal: AbortSignal.timeout(ms), ...o }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'no answer'), { code: r.status }); return j; }
const pack = async (s) => new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
let here = false; // whether this server knows accounts at all
const who = async (ms) => { try { const r = await ask('me', {}, ms); here = !!r.on; return r.me; } catch { return null; } };
export class Career {
  constructor() { this.way = null; /* a match that is on its way */ }
  // before a match: what it is to begin with, or null when it will not count. solo: there is no match server
  async begin(solo) { this.text = ''; this.old = this.tag = null; const me = await who(2500); if (!me) return null; this.old = me; if (!solo) return null; try { const t = await ask('solo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }, 2500); return Number.isInteger(t.seed) ? { ...t, log: [] } : null; } catch { return null; } }
  // a saved match goes on. rec: what it began with; stale: it cannot be checked any more, because the rules have changed since
  async resume(rec) { this.text = ''; this.old = this.tag = null; const me = await who(2500); if (!me) return null; this.old = me; if (!rec || rec.stale) this.text = 'Saved before an update, so this match brings no experience.'; return rec; }
  // nobody is signed in: the match is only counted
  guest(w) { if (here && !this.old && w.tick >= LEAST) ask('guest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secs: Math.floor(w.time) }) }).catch(() => {}); }
  // That it was played, and for how long: this counts in any case, whatever becomes of the check. Also when the page is closed in the middle of a match
  rough(rec, cfg, w, gone) { if (w.tick < LEAST) return Promise.resolve(); return ask('rough', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: !!gone, body: JSON.stringify({ id: rec.id, map: cfg.map, secs: Math.floor(w.time), players: w.players.map((p) => ({ name: p.name, faction: p.faction, nat: p.nat || 0, team: p.team })) }) }).catch(() => {}); }
  // a single-player match is over, one way or another
  send(rec, cfg, w) {
    if (w.tick < LEAST) return; if (rec.stale) { this.rough(rec, cfg, w); return; } const m = JSON.stringify({ cfg: { map: cfg.map, credits: cfg.credits, arrive: cfg.arrive === true, hold: cfg.hold === true, sky: cfg.sky === true, players: cfg.players.map(({ faction, nat, color, team, start, level }, i) => ({ faction, nat: nat ?? 0, color, team: team ?? i, start: start ?? i, level: level ?? null })) }, end: w.tick, sum: w.sum(), log: rec.log }); this.tell('The server is checking the match…');
    const go = async () => { const body = await pack(m); for (let i = 0; ; i++) try { await ask(`played?id=${rec.id}&sim=${__SIM__}`, { method: 'POST', headers: { 'Content-Type': 'application/gzip' }, body }, 30000); break; } catch (e) { if (i > 3 || e.code && e.code < 500) throw e; await sleep(2000 * 2 ** i); } };
    const way = this.way = this.rough(rec, cfg, w).then(go).then(() => this.watch((me) => me.solo?.id === rec.id && !['sent', 'taken'].includes(me.solo.state) && (me.solo.state === 'done' && me.last?.id === rec.id ? me.last : { xp: null, why: me.solo.state })), () => this.tell('This match could not be sent, so it brings no experience.')).finally(() => { if (this.way === way) this.way = null; });
  }
  // a match on a match server is over; that one has told the accounts itself
  over() { const { old } = this; if (old) this.watch((me) => me.last && me.last.id !== old.last?.id && me.last, 20); }
  async watch(found, most = 150) { const { old } = this; for (let i = 0; i < most; i++) { await sleep(i < 5 ? 1000 : 2500); if (this.old !== old) return; const me = await who(), l = me && found(me); if (l) return this.tell(l.xp === null ? WHY[l.why] || 'The server could not play this match again, so it brings no experience.' : `+${l.xp} experience` + (me.rank.n > old.rank.n ? `. You are now ${me.rank.name}!` : me.rank.to ? `, ${me.rank.to - me.xp} more to ${me.rank.next}` : '')); } if (most > 100) this.tell('The server is still checking this match. Your account will show what came out.'); }
  // el: where it is shown at the end of the match
  show(el) { this.tag = el; el.textContent = this.text || ''; }
  tell(s) { this.text = s; if (this.tag) this.tag.textContent = s; }
}
export const career = new Career();
