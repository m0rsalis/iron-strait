// Writes docs/BALANCE.md: the table, what cover does, who wins, and what the same money buys, all measured. node tools/balance/page.mjs
import { writeFileSync } from 'node:fs'; import { TIME, COLS, SEA, SEA_COLS, AIR, AIR_COLS, NEVER, COVER, MEET, SLACK } from './targets.mjs'; import { check } from './check.mjs'; import { all } from './matrix.mjs'; import { UNITS, BUILDINGS } from '../../src/sim/data.js';
const NAME = { rifle: 'Riflemen', mgun: 'MG team', at: 'Rocket team', flame: 'Flame team', mortar: 'Mortars', spec: 'Rangers', aa: 'AA team', eng: 'Engineer', jeep: 'Scout car', truck: 'Truck', apc: 'APC', ifv: 'IFV', spaa: 'AA tank', td: 'Tank destroyer', arty: 'Howitzer', mlrs: 'Rocket truck', tank: 'Tank', heavy: 'Heavy tank', heli: 'Gunship', lift: 'Transport heli', bunker: 'MG nest', atgun: 'ATGM post', howpit: 'Howitzer pit', vulcan: 'Vulcan', gunfort: 'Gun fort', sam: 'SAM site', boat: 'Missile boat', sub: 'Submarine', frigate: 'Frigate', cruiser: 'Battleship', cas: 'Attack plane', bomber: 'Bomber', stealth: 'Stealth bomber', factory: 'Any other building' }, STAND = { open: 'in the open', hole: 'dug in', trench: 'in a trench', house: 'in a house', wood: 'in a wood', bags: 'behind sandbags', front: 'from the front', side: 'from the side', rear: 'from behind', berm: 'dug in', pit: 'in a tank position' };
const line = (l) => '| ' + l.join(' | ') + ' |', table = (h, rows) => [line(h), line(h.map((_, i) => i ? '--:' : '---')), ...rows.map(line)].join('\n');
const r = await check(3), T = ['rifle', 'mgun', 'at', 'flame', 'spec', 'jeep', 'apc', 'ifv', 'td', 'tank', 'heavy', 'heli'], money = await all(T.flatMap((a) => T.map((b) => [0, 1].map((fa) => ({ a, b, fa }))).flat()), 4, undefined, { trade: 1 }), sum = {}; for (const q of money) (sum[q.a + ',' + q.b] ??= []).push(q.v);
const kinds = { shot: 'Bullets, light cannon', shell: 'Tank guns, missiles', arc: 'Howitzers, mortars', fire: 'Flames' }, c = (k) => r.covers[k] ? `${r.covers[k][1]} (${r.covers[k][0].toFixed(1)})` : '';
writeFileSync(new URL('../../docs/BALANCE.md', import.meta.url), `# Balance

This page is written by \`tools/balance/page.mjs\`. The balance itself is decided in one place, [tools/balance/targets.mjs](../tools/balance/targets.mjs):

1. Change a number in \`targets.mjs\`.
2. Run \`node tools/balance/fit.mjs\`. It lets every pair fight on a flat test field under the real rules and works out how hard each has to hit (\`src/sim/fit.js\`).
3. Run \`node tools/balance/page.mjs\` for this page. \`test/matrix.test.mjs\` fails when the game and the table differ by more than ${SLACK * 100} % or one shot.

${r.bad.length ? 'The game differs from the table here:\n\n' + r.bad.map((b) => '- ' + b).join('\n') : 'At the moment the game and the table agree in every line.'}

## How long it takes

Seconds one attacker (a squad, a vehicle, a gun position) needs for one target in the open and from the front that does not shoot back. – means it achieves nothing, an empty field that it cannot aim at it. The numbers are the middle of both sides: NATO units are a little better one by one, Soviet ones cheaper.

${table(['Attacker', ...COLS.map((b) => NAME[b])], Object.entries(TIME).map(([a, t]) => [`**${NAME[a]}**<!--${a}-->`, ...COLS.map((b) => t[b] === null ? '' : t[b] === NEVER ? '–' : t[b])]))}

## At sea

The same for ships, one against one that does not shoot back. In a real fight a frigate beats a submarine, a submarine sinks the battleship, and the battleship beats everything else.

${table(['Attacker', ...SEA_COLS.map((b) => NAME[b])], Object.entries(SEA).map(([a, t]) => [`**${NAME[a]}**`, ...SEA_COLS.map((b) => t[b] === null ? '' : t[b])]))}

## From the air

How many % of one target are gone after one flight that nobody disturbs. In brackets: measured in the game.

${table(['Plane', ...AIR_COLS.map((b) => NAME[b])], Object.entries(AIR).map(([a, t]) => [`**${NAME[a]}**`, ...AIR_COLS.map((b) => `${t[b]} (${r.air[a][b]})`)]))}

## Compared with other games

In Company of Heroes 2 equal squads take about 31 seconds with both shooting, medium tanks 22 to 40, a weaker tank against a stronger one 39 to 58, heavy tanks 46 to 81, and an anti-tank gun needs four shots for a medium tank ([squads](https://www.coh2.org/topic/5678/title/post/57604), [tanks](https://www.coh2.org/topic/16753/title/post/147962), [guns](https://www.coh2.org/topic/20315/title/post/181126)). In Command & Conquer Generals, worked out from its data files, equal squads take 11 seconds and tanks 14.

## What cover and direction are worth

How many times longer the target lasts than in the table above. In brackets: measured in the game.

${table(['Target', ...Object.values(kinds)], ['wood', 'bags', 'hole', 'trench', 'house'].map((s) => [`Soldiers ${STAND[s]}`, ...Object.keys(kinds).map((k) => c(s + ' ' + k))]))}

${table(['Tank', 'Times as long'], ['side', 'rear', 'berm', 'pit'].map((s) => [`Hit ${s === 'berm' || s === 'pit' ? 'while ' : ''}${STAND[s]}`, c(s)]))}

Whoever waits in cover also reaches 5 metres further, and out of a house 11.

## Who wins, and what is left

Both shoot. The attacker comes from out of range, or from 20 metres when it says side or behind. What is left is the average of both sides.

${table(['Attacker', 'Target', 'Target stands', 'Attacker keeps', 'Target keeps', 'Seconds'], r.meets.map((m) => [NAME[m.a], NAME[m.b], STAND[m.state], m.A + ' %', m.B + ' %', Math.round(m.t)]))}

## Is the better unit worth it?

What each has left for the same money, in % of the money, minus is what the enemy has left. The better one has to do more for its price than the plain one, because it usually needs another building first. It keeps a weak spot: somebody who beats it for less.

${r.ups.map((u) => `**${NAME[u.to]} instead of ${NAME[u.from]}**${u.wins === null ? '' : `: when they meet each other for the same money, ${u.wins} % of the ${NAME[u.to]} side is left`}\n\n${table(['Against', ...u.gain.map((g) => NAME[g[0]])], [[NAME[u.from], ...u.gain.map((g) => g[1])], [`**${NAME[u.to]}**`, ...u.gain.map((g) => g[2])]])}`).join('\n\n')}

## The same money

The same money on each side, between 7000 and 14000 credits in whole units, walking at each other in the open. What the unit on the left keeps minus what the one on top keeps, in % of the money: 100 is a win without a scratch.

${table(['', ...T.map((b) => NAME[b])], T.map((a) => [`**${NAME[a]}**`, ...T.map((b) => a === b ? '' : Math.round(sum[a + ',' + b].reduce((s, v) => s + v, 0) / 2))]))}
`); console.log(r.bad.length ? r.bad.join('\n') : 'agrees'); 
