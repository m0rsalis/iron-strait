// Experience, ranks, and how somebody plays. Everything here is worked out from matches a server has seen or played again, never from what a browser says.
export const RANKS = [['Private', 0], ['Private First Class', 200], ['Corporal', 600], ['Sergeant', 1200], ['Staff Sergeant', 2200], ['Sergeant First Class', 3600], ['Master Sergeant', 5500], ['Sergeant Major', 8000], ['Second Lieutenant', 11000], ['First Lieutenant', 15000], ['Captain', 20000], ['Major', 27000], ['Lieutenant Colonel', 36000], ['Colonel', 48000], ['Brigadier General', 64000], ['Major General', 85000], ['Lieutenant General', 112000], ['General', 150000]];
export function rank(xp) { let n = 0; while (RANKS[n + 1]?.[1] <= xp) n++; const next = RANKS[n + 1]; return { n, name: RANKS[n][0], from: RANKS[n][1], to: next?.[1] ?? null, next: next?.[0] ?? null }; }
// Ten points a minute for a lost match against an equal computer, half as much again for a won one. Minutes without an order do not count, those after
// the twentieth count half, those after the fortieth not at all. m: a match as in Store.put(), i: the player
const FOE = [.5, 1, 1.3, 1.6], END = { won: 1.5, lost: 1, none: .6 };
export function gain(m, i) {
  const me = m.players[i], foes = m.players.filter((p) => p.team !== me.team), own = m.players.length - foes.length, t = Math.min(me.play ? me.play.mins : m.secs / 60, m.secs / 60 + 1), mins = Math.min(t, 20) + Math.min(Math.max(t - 20, 0), 20) / 2;
  if (!foes.length) return 0; const hard = foes.reduce((s, p) => s + (p.kind === 'human' ? 1.5 : FOE[p.level ?? 1] ?? 1), 0) / foes.length * Math.sqrt(Math.min(2, Math.max(.5, foes.length / own))); return Math.round(10 * mins * END[me.result] * hard);
}
// what counts of it: after so much within a day only a fifth
export const DAILY = 2000, allowed = (xp, today) => { const full = Math.max(0, Math.min(xp, DAILY - today)); return full + Math.round((xp - full) / 5); };
// The six sides of the profile, 0 to 100, from the last matches. 50 is about what the computer "Regular" does; for orders it is a calm human hand
const HALF = { far: 1300, near: 350, earned: 3800, acts: 14, kinds: 8 };
export function style(l) {
  const t = l.reduce((s, p) => s + p.len, 0) / 60; if (!l.length || t < 1) return null; const sum = (k) => l.reduce((s, p) => s + p[k], 0), of = (x, h) => Math.round(100 * x / (x + h)), hit = sum('far') + sum('near'), lost = sum('lost');
  return { n: l.length, attack: of(sum('far') / t, HALF.far), defence: of(sum('near') / t, HALF.near), economy: of(sum('earned') / t, HALF.earned), efficiency: hit + lost ? Math.round(100 * hit / (hit + lost)) : 0, tempo: of(sum('acts') / t, HALF.acts), variety: of(l.reduce((s, p) => s + p.kinds * p.len, 0) / sum('len'), HALF.kinds) };
}
