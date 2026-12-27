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
// Invitations to a game, for the few minutes in which they are worth something. Also only in memory: nobody can look up later who has asked whom
export const VALID = 600000, FEW = 5;
export class Invites {
  constructor(now = Date.now) { this.now = now; this.m = new Map(); }
  // one for every inviter: a new one takes the place of the old
  put(to, v) { const l = this.of(to).filter((x) => x.id !== v.id).slice(1 - FEW); l.push({ ...v, t: this.now() }); this.m.set(to, l); }
  of(user) { const l = (this.m.get(user) || []).filter((x) => this.now() - x.t < VALID); if (l.length) this.m.set(user, l); else this.m.delete(user); return l; }
  drop(user, id) { const l = this.of(user).filter((x) => x.id !== id); if (l.length) this.m.set(user, l); else this.m.delete(user); }
  sweep() { for (const u of [...this.m.keys()]) this.of(u); }
}
// How many games are open, those of guests too. A random number for each page and the address it came from, only in memory and only for LASTS
const TABS = 10 /* counted for one address */, MOST = 5000;
export class Online {
  constructor(now = Date.now) { this.now = now; this.m = new Map(); this.n = 0; this.at = 0; }
  say(by, win, on) { let l = this.m.get(by); if (l?.delete(win)) this.n--; if (on) { if (!l) { if (this.m.size >= MOST) return; this.m.set(by, l = new Map()); } l.set(win, this.now()); this.n++; if (l.size > TABS) { l.delete(l.keys().next().value); this.n--; } } else if (l && !l.size) this.m.delete(by); }
  count() { const t = this.now(); if (t - this.at >= 5000 || t < this.at) { this.at = t; for (const [by, l] of this.m) { for (const [w, x] of l) if (t - x > LASTS) { l.delete(w); this.n--; } if (!l.size) this.m.delete(by); } } return this.n; }
}
