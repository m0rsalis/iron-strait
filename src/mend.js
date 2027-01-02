// When the picture cannot be saved. A browser can take the graphics away from a page at any moment: its graphics process has crashed, the memory ran
// out, the Mac changed to another screen. three.js then draws nothing and says nothing, so the last picture stands still while the match and its sounds
// go on. Half of what this game keeps on the graphics card was painted there and exists nowhere else, so nothing short of a new page brings it back.
// The match is put away as it stands, the page loads again, and the match goes on: on a server it asks only for the turns it has missed.
import { freeze, thaw } from './sim/save.js'; import { TURN } from './sim/match.js';
const KEY = 'iron-strait-mend', LOG = KEY + '-at', OFTEN = 3, SPAN = 300000;
const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('gzip'))).arrayBuffer());
const text = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// everything a match needs to go on. A world that stands between two turns has taken the orders of the turn it is in
export async function pack({ cfg, world, me, net, rec, eng, input }) {
  const { net: _, saved, ...c } = cfg; return JSON.stringify({ v: 1, sim: __SIM__, at: Date.now(), cfg: c, net: net ? { pid: me.id, have: Math.ceil(world.tick / TURN), name: net.name } : null, rec: net ? null : rec || null, look: [eng.tf.x, eng.tf.z], groups: Object.entries(input?.groups || {}).map(([k, s]) => [k, [...s]]), world: text(await pipe(freeze(world), CompressionStream)) });
}
export async function unpack(s, now = Date.now()) { const o = JSON.parse(s); if (o.v !== 1 || o.sim !== __SIM__ || now - o.at > SPAN) return null; return { ...o, world: thaw(new TextDecoder().decode(await pipe(bytes(o.world), DecompressionStream))) }; }
// May the page load itself again? Not for ever: a graphics card that fails every minute is nothing a new page can mend
export function may(log, now) { const l = log.filter((t) => now - t < SPAN); return l.length < OFTEN ? [...l, now] : null; }
export class Mend {
  constructor(game, store = sessionStorage, again = () => location.reload()) { this.g = game; this.s = store; this.again = again; this.on = false; game.eng.r.domElement.addEventListener('webglcontextlost', () => this.go('the graphics were taken away')); }
  say(t, act) { const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 60; const b = document.createElement('div'), p = document.createElement('p'); b.className = 'box paint'; p.textContent = t; b.append(p); if (act) { const k = document.createElement('button'); k.className = 'key'; k.textContent = 'Load the page again'; k.onclick = act; b.append(k); } d.append(b); document.body.append(d); this.el?.remove(); this.el = d; }
  async go(why) {
    if (this.on) return; this.on = true; const g = this.g; g.tell(why); this.say('The browser has stopped drawing. Loading the picture again…'); const keep = async () => { try { this.s.removeItem(KEY); if (g.running && !g.ended && !g.fight && !g.cfg.school) this.s.setItem(KEY, await pack(g)); } catch (e) { console.warn('mend', e); /* then the match loads as it always did: whole from the server, or not at all */ } };
    /* a page nobody sees cannot load a match: its pictures wait until it is looked at */ if (document.hidden) await new Promise((r) => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); });
    const log = may(JSON.parse(this.s.getItem(LOG) || '[]'), Date.now()); await keep(); if (log) { this.s.setItem(LOG, JSON.stringify(log)); return this.again(); }
    this.say('The browser keeps taking the graphics away from the game. Closing other windows or starting the browser again helps most of the time.', async () => { await keep(); this.s.removeItem(LOG); this.again(); });
  }
  // after the page has loaded again: the match that was put away, once
  async take() { const s = this.s.getItem(KEY); if (!s) return null; this.s.removeItem(KEY); try { return await unpack(s); } catch (e) { console.warn('mend', e); return null; } }
}
