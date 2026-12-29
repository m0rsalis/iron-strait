// Who a room is waiting for, in words, and what has changed since somebody pressed Ready. Only text, so that it can be tested without a page.
import { MAPS } from '../sim/map.js';
const list = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
// r: the room as the server tells it, me: my seat. s: what to say, call: it is my turn to do something
export function waits(r, me) {
  const all = r.seats.map((s, i) => ({ s, i })).filter(({ s, i }) => s.kind === 'human' && i !== r.host), late = all.filter(({ s }) => !s.ready), boss = r.seats[r.host]?.name || 'the host', mine = r.seats[me]; if (!mine || !all.length) return { s: '', call: false };
  if (me === r.host) return late.length ? { s: `Waiting for ${list(late.map(({ s }) => s.name))} to press Ready.`, call: false, held: true } : { s: all.length > 1 ? 'Everybody is ready.' : `${all[0].s.name} is ready.`, call: true };
  if (!mine.ready) return late.length > 1 ? { s: `${boss} cannot start the match until you press Ready.`, call: false, late: true } : { s: all.length > 1 ? 'Everybody else is ready. The match is waiting for you.' : `${boss} is waiting for you to press Ready.`, call: true, late: true };
  return { s: late.length ? `You are ready. Waiting for ${list(late.map(({ s }) => s.name))}.` : `You are ready. ${boss} can start the match.`, call: false };
}
// what a player agreed to when he pressed Ready
export const terms = (r, me) => ({ map: r.map, credits: r.credits, hold: r.hold, sky: r.sky, team: r.seats[me]?.team, start: r.seats[me]?.start ?? null, foes: r.seats.map((s) => s.kind === 'ai' ? 'ai' + s.level : s.kind === 'human' ? s.name : '').filter(Boolean).join('|') });
export function changed(a, r, me) {
  const b = terms(r, me), l = []; if (a.map !== b.map) l.push('the map is now ' + MAPS[b.map].name); if (a.credits !== b.credits) l.push('the starting supplies'); if (a.hold !== b.hold) l.push('the kind of match'); if (a.sky !== b.sky) l.push('night and weather'); if (a.team !== b.team) l.push('your team'); if (a.start !== b.start) l.push('your starting place'); if (a.foes !== b.foes) l.push('who takes part'); return l.length ? 'Changed since you pressed Ready: ' + list(l) + '.' : '';
}
