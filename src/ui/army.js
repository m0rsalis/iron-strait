// What the console of each army looks like in the details: flag, sign, name and maker's plate around the map, all drawn here.
// The look of the side itself (olive and angular, turquoise and round, or grey with soft corners) is in style.css. army: its number, armyOf() in data.js.
const R = '#a8322a', W = '#d8d4c4', B = '#2c4270', K = '#1b1b1a', Y = '#cf9f35';
const star = (x, y, r, c, q = .4) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5, s = i & 1 ? r * q : r; return (x + Math.sin(t) * s).toFixed(2) + ' ' + (y - Math.cos(t) * s).toFixed(2); }).join('L')}Z"/>`;
const box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`, path = (d, c, w) => `<path d="${d}" ${w ? `fill="none" stroke="${c}" stroke-width="${w}"` : `fill="${c}"`}/>`, disc = (r, c) => `<circle cx="12" cy="12" r="${r}" fill="${c}"/>`;
const rows = (...c) => c.map((q, i) => box(0, i * 24 / c.length, 36, 24 / c.length + .1, q)).join('');
const FLAG = [ // 36 by 24
  /* United States */ rows(...Array.from({ length: 13 }, (_, i) => i & 1 ? W : R)) + box(0, 0, 15.5, 12.9, B) + [0, 1, 2, 3].map((j) => [0, 1, 2, 3].map((i) => box(1.9 + i * 3.4 + (j & 1) * .8, 1.7 + j * 2.9, 1.1, 1.1, W)).join('')).join(''),
  /* Soviet Union */ box(0, 0, 36, 24, R) + star(8, 4.6, 2.6, Y) + path('M5.2 14.6a4 4 0 1 0 2.6-6.9a4.9 4.9 0 0 1-1.3 6.4', Y) + path('M5 9.2L10.6 15.6M4 10.6L6.6 8', Y, 1.3),
  /* Britain */ box(0, 0, 36, 24, B) + path('M0 0L36 24M36 0L0 24', W, 5) + path('M0 0L36 24M36 0L0 24', R, 1.8) + path('M18 0V24M0 12H36', W, 7.6) + path('M18 0V24M0 12H36', R, 4.4),
  /* Czechoslovakia */ rows(W, R) + path('M0 0L17 12L0 24Z', B),
  /* West Germany */ rows(K, R, Y),
  /* East Germany: hammer and compasses in a wreath */ rows(K, R, Y) + `<circle cx="18" cy="12" r="5.6" fill="${R}" stroke="${Y}" stroke-width="1.3"/>` + path('M18 8.4V15.4M15.9 9.2H20.1M15.2 15L18 9.8L20.8 15', Y, 1),
  /* France */ box(0, 0, 12.1, 24, B) + box(12, 0, 12.1, 24, W) + box(24, 0, 12, 24, R),
  /* Poland */ rows(W, R),
  /* Sweden */ box(0, 0, 36, 24, B) + path('M13 0V24M0 12H36', Y, 4.8), , /* Finland */ box(0, 0, 36, 24, W) + path('M13 0V24M0 12H36', B, 6.4), , /* Norway */ box(0, 0, 36, 24, R) + path('M13 0V24M0 12H36', W, 5.6) + path('M13 0V24M0 12H36', B, 2.8), , /* Denmark */ box(0, 0, 36, 24, R) + path('M13 0V24M0 12H36', W, 3.6)];
const SIGN = [ // 24 by 24: the same signs that the vehicles wear, see render/livery.js
  star(12, 12.8, 11, W), star(12, 12.8, 11, W) + star(12, 12.8, 8.8, R), disc(11, B) + disc(7.3, W) + disc(3.7, R),
  disc(11, W) + path('M12 12L2.2 6.4A11 11 0 0 0 12 23Z', B) + path('M12 12L21.8 6.4A11 11 0 0 1 12 23Z', R), path('M12 1V23M1 12H23', W, 8) + path('M12 1V23M1 12H23', K, 5.2),
  path('M12 0L24 12L12 24L0 12Z', K) + path('M12 2.4L21.6 12L12 21.6L2.4 12Z', R) + path('M12 7L17 12L12 17L7 12Z', Y), disc(11, R) + disc(7.3, W) + disc(3.7, B),
  box(1, 1, 22, 22, K) + box(2, 2, 10, 10, W) + box(12, 2, 10, 10, R) + box(2, 12, 10, 10, R) + box(12, 12, 10, 10, W),
  disc(11, Y) + disc(9.6, B) + [[12, 7], [7.6, 14.6], [16.4, 14.6]].map(([x, y]) => path(`M${x - 3.1} ${y + 2.2}L${x - 3.5} ${y - 1.7}L${x - 1.5} ${y}L${x} ${y - 2.6}L${x + 1.5} ${y}L${x + 3.5} ${y - 1.7}L${x + 3.1} ${y + 2.2}Z`, Y)).join(''), , disc(11, W) + disc(7.3, B) + disc(3.7, W), , disc(11, R) + disc(7.9, W) + disc(4.9, B), , disc(11, R) + disc(6.6, W)];
// the army in its own words, and what its workshops stamp on a console; two lines each, the lower one may be longer
export const NAME = [['US', 'ARMY'], ['СОВ.', 'АРМИЯ'], ['BRITISH', 'ARMY'], ['ČSLA', 'LIDOVÁ ARMÁDA'], ['BUNDES', 'WEHR'], ['NVA', 'VOLKSARMEE'], ['ARMÉE', 'DE TERRE'], ['LWP', 'WOJSKO POLSKIE'], ['KUNGL.', 'ARMÉN'], , ['SUOMEN', 'MAAVOIMAT'], , ['HÆREN', 'NORGE'], , ['HÆREN', 'DANMARK']];
export const STAMP = [['SER. NO.', '85-04417'], ['ЗАВ. №', '850417'], ['W', 'D'], ['VÝR. Č.', '0385-17'], ['VERS.-NR.', '1240-12'], ['TGL 1985', 'GEPRÜFT'], ['MODÈLE', 'F1 / 1985'], ['NR FABR.', '0417/85'], ['M/85', 'NR 4417'], , ['SA-INT', '85-0417'], , ['HMAK', '1985-417'], , ['HMAK', 'NR. 0417']];
const svg = (w, h, s) => `<svg viewBox="0 0 ${w} ${h}">${s}</svg>`, ARROW = '<svg class="arrow" viewBox="0 0 12 12"><path d="M6 1V11M6 1L1.5 9M6 1L10.5 9"/></svg>'; // the broad arrow marks what belongs to the British forces
export const flag = (army) => svg(36, 24, FLAG[army]), sign = (army) => svg(24, 24, SIGN[army]);
export const plates = (army) => `<div class="plate"><i class="flag">${flag(army)}</i><i class="arms">${sign(army)}</i><i class="name"><span>${NAME[army].join('</span><span>')}</span></i><i class="stamp">${army === 2 ? `<span>${STAMP[2].join(ARROW)}</span><span>1985</span>` : `<span>${STAMP[army].join('</span><span>')}</span>`}</i>${'<u></u>'.repeat(4)}</div>`;
// Soviet read-outs are glowing tubes of seven bars. a..g as usual: top, right, right, bottom, left, left, middle
const BARS = { a: 'M2.6 1H9.4', b: 'M10.4 2.2V8.2', c: 'M10.4 10.8V16.8', d: 'M2.6 18H9.4', e: 'M1.6 10.8V16.8', f: 'M1.6 2.2V8.2', g: 'M2.6 9.5H9.4' }, LIT = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], bars = (k) => [...k].map((q) => BARS[q]).join('');
export function tubes(text) { let x = 0; const on = [], off = []; for (const c of String(text)) { if (c === ' ') { x += 5; continue; } if (c === '/') { on.push(`<path d="${path7(x)}"/>`); x += 10; continue; } off.push(`<path transform="translate(${x})" d="${bars('abcdefg')}"/>`); on.push(`<path transform="translate(${x})" d="${bars(LIT[+c] || '')}"/>`); x += 14.5; } return `<svg class="tubes" viewBox="0 0 ${Math.max(1, x - 2)} 19" role="img" aria-label="${text}"><g class="off7">${off.join('')}</g><g>${on.join('')}</g></svg>`; }
const path7 = (x) => `M${x + 1} 17.6L${x + 7} 1.4`;
