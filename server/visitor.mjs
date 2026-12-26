// Who is calling: what the match server and the account service both have to know about a request and a name.
import { isIPv4, isIPv6 } from 'node:net';
export const FORWARDED = ['forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-real-ip', 'via'];
export const clean = (s, n, or = '') => (typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.,!?'’:;()+*/=%#@\-]|\p{Default_Ignorable_Code_Point}/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim().slice(0, n).replace(/[\uD800-\uDBFF]$/, '').trim() : '') || or;
// Whom a connection counts for, so that one visitor cannot take every place: the address the proxy names (the last one, which the proxy itself
// has added; anything before it is the visitor's own claim) or the one that calls. A household has a whole /64 of IPv6 addresses and counts as one.
// null: the person at this computer, or a proxy that does not say; they are not limited
export function visitor(req) {
  const at = req.socket.remoteAddress || '', far = FORWARDED.some((h) => h in req.headers), near = !at || /^(::ffff:)?127\.|^::1$/.test(at); /* no address: a proxy that comes in through a file */ if (near && !far) return null;
  const a = (near ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() : at).replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*$/, ''); if (isIPv4(a)) return a; if (!isIPv6(a)) return null;
  const [l, r] = a.toLowerCase().split('::'), L = l ? l.split(':') : [], R = r ? r.split(':') : [], n = r === undefined ? 0 : 8 - L.length - R.length - (a.includes('.') ? 1 : 0); return [...L, ...Array(n).fill('0'), ...R].slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':') + '::/64';
}
// The session of a player who is signed in. The browser sends it along with everything that goes to this site, the match server included
export const COOKIE = '__Host-iron-strait', session = (req) => new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]{43})(?:;|$)`).exec(req.headers.cookie || '')?.[1] || null;
