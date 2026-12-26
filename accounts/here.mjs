// Who is there at the moment. Only in memory: nobody can look up later when somebody has played. The game of a player who is signed in says so again
// and again (src/friends.js); after LASTS without a word that window counts as closed.
export const PLACES = ['menu', 'lobby', 'solo', 'match'] /* the later one tells more, if several windows are open */, LASTS = 150000, WINDOWS = 5;
export class Here {
  constructor(now = Date.now) { this.now = now; this.m = new Map(); }
  // at: one of PLACES, anything else means that the window closes
  say(user, win, at) { let l = this.m.get(user); if (!PLACES.includes(at)) { l?.delete(win); if (l && !l.size) this.m.delete(user); return; } if (!l) this.m.set(user, l = new Map()); l.delete(win); l.set(win, { at, t: this.now() }); if (l.size > WINDOWS) l.delete(l.keys().next().value); }
  // where a player is, or null
  of(user) { const l = this.m.get(user), t = this.now(); if (!l) return null; let best = -1; for (const [w, x] of l) if (t - x.t > LASTS) l.delete(w); else best = Math.max(best, PLACES.indexOf(x.at)); if (!l.size) this.m.delete(user); return PLACES[best] ?? null; }
  sweep() { for (const u of [...this.m.keys()]) this.of(u); }
}
