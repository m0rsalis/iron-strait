// Writes docs/BALANCE.md: the table, what cover does, who wins, and what the same money buys, all measured. node tools/balance/page.mjs
import { writeFileSync } from 'node:fs'; import { TIME, COLS, SEA, SEA_COLS, COAST, COAST_COLS, SHORE, SHORE_COLS, AIR, AIR_COLS, HUNT, HUNT_COLS, GUARD, GUARD_COLS, SALVO, SALVO_COLS, LOAD, LOAD_COLS, ALIKE, SOFTER, NEVER, COVER, MEET, SLACK } from './targets.mjs'; import { check } from './check.mjs'; import { all } from './matrix.mjs'; import { third } from './third.mjs'; import { UNITS, BUILDINGS } from '../../src/sim/data.js';
const NAME = { rifle: 'Riflemen', mgun: 'MG team', at: 'Rocket team', flame: 'Flame team', mortar: 'Mortars', spec: 'Rangers', aa: 'AA team', eng: 'Engineer', jeep: 'Scout car', truck: 'Truck', apc: 'APC', ifv: 'IFV', spaa: 'AA tank', td: 'Tank destroyer', arty: 'Howitzer', mlrs: 'Rocket truck', tank: 'Tank', heavy: 'Heavy tank', heli: 'Gunship', lift: 'Transport heli', bunker: 'MG nest', atgun: 'ATGM post', howpit: 'Howitzer pit', vulcan: 'Vulcan', gunfort: 'Gun fort', sam: 'SAM site', boat: 'Missile boat', sub: 'Submarine', frigate: 'Frigate', cruiser: 'Battleship', lander: 'Landing craft', rhib: 'RHIB', sweep: 'Minesweeper', harrier: 'Harrier', hoplite: 'Mi-2 Hoplite', ikv: 'Ikv 91', nm116: 'NM-116', leo1: 'Leopard 1', sav57: 'ItPsv SU-57', dome: 'Coast gun', arv: 'Bergepanzer', border: 'Border tower', redoubt: 'Fortress battery', dana: 'DANA', tos: 'TOS-1', scud: 'Big missile', fighter: 'Fighter', ambu: 'Ambulance', fixer: 'Repair truck', mlay: 'Minelayer', mcv: 'Mobile HQ', abm: 'Missile defence', cas: 'Attack plane', bomber: 'Bomber', stealth: 'Stealth bomber', factory: 'Base building' }, STAND = { open: 'in the open', hole: 'dug in', trench: 'in a trench', house: 'in a house', wood: 'in a wood', bags: 'behind sandbags', front: 'from the front', side: 'from the side', rear: 'from behind', berm: 'dug in', pit: 'in a tank position' };
const line = (l) => '| ' + l.join(' | ') + ' |', table = (h, rows) => [line(h), line(h.map((_, i) => i ? '--:' : '---')), ...rows.map(line)].join('\n');
const secs = (M, C) => table(['Attacker', ...C.map((b) => NAME[b])], Object.entries(M).map(([a, t]) => [`**${NAME[a]}**`, ...C.map((b) => t[b] === null ? '' : t[b] === NEVER ? '–' : t[b])])), part = (kind, M, C, h) => table([h, ...C.map((b) => NAME[b])], Object.entries(M).map(([a, t]) => [`**${NAME[a]}**`, ...C.map((b) => t[b] === null ? '' : `${t[b]} (${r.share[kind][a][b]})`)]));
const r = await check(3), three = await third(3), T = ['rifle', 'mgun', 'at', 'flame', 'spec', 'jeep', 'apc', 'ifv', 'td', 'tank', 'heavy', 'heli'], money = await all(T.flatMap((a) => T.map((b) => [0, 1].map((fa) => ({ a, b, fa }))).flat()), 4, undefined, { trade: 1 }), sum = {}; for (const q of money) (sum[q.a + ',' + q.b] ??= []).push(q.v);
const kinds = { shot: 'Bullets, light cannon', shell: 'Tank guns, missiles', arc: 'Howitzers, mortars', fire: 'Flames' }, c = (k) => r.covers[k] ? `${r.covers[k][1]} (${r.covers[k][0].toFixed(1)})` : '';
writeFileSync(new URL('../../docs/BALANCE.md', import.meta.url), `# Balance

This page is written by \`tools/balance/page.mjs\`. The balance itself is decided in one place, [tools/balance/targets.mjs](../tools/balance/targets.mjs):

1. Change a number in \`targets.mjs\`.
2. Run \`node tools/balance/fit.mjs\`. It lets every pair fight on a flat test field under the real rules and works out how hard each has to hit (\`src/sim/fit.js\`).
3. Run \`node tools/balance/page.mjs\` for this page. \`test/matrix.test.mjs\` fails when the game and the table differ by more than ${SLACK * 100} % or one shot.

${r.bad.length ? 'The game differs from the table here:\n\n' + r.bad.map((b) => '- ' + b).join('\n') : 'At the moment the game and the table agree in every line.'}

## How long it takes

Seconds one attacker (a squad, a vehicle, a gun position) needs for one target in the open and from the front that does not shoot back. – means it achieves nothing, an empty field that it cannot aim at it. The numbers are the middle of both sides: NATO units are a little better one by one, Soviet ones cheaper, and what the North shares with them stands in between (see below).

${table(['Attacker', ...COLS.map((b) => NAME[b])], Object.entries(TIME).map(([a, t]) => [`**${NAME[a]}**<!--${a}-->`, ...COLS.map((b) => t[b] === null ? '' : t[b] === NEVER ? '–' : t[b])]))}

## At sea

The same for ships, one against one that does not shoot back. In a real fight a frigate beats a submarine, a submarine sinks the battleship, and the battleship beats everything else.

${secs(SEA, SEA_COLS)}

Ships that fire at the shore:

${secs(COAST, COAST_COLS)}

And the shore that fires back. Every gun position on land reaches a frigate that shells it, only the battleship stays out of range.

${secs(SHORE, SHORE_COLS)}

## Salvos

Rocket launchers and missiles fire once and then load for 20 to 70 seconds. So here is how many % of one target are gone after one salvo, if it does not get out of the way. In brackets: measured in the game.

${part('salvo', SALVO, SALVO_COLS, 'Launcher')}

The jet that hovers and the light gunship are out of ammunition after 30 and 14 seconds. What one load does to a hard target:

${part('load', LOAD, LOAD_COLS, 'Aircraft')}

## Who has no column

These take as much as somebody of the same build, in proportion to their health bars: ${Object.entries(ALIKE).map(([a, b]) => `${NAME[a]} like ${NAME[b]}${SOFTER[a] ? ` (times ${SOFTER[a]} under direct fire)` : ''}`).join(', ')}.

## From the air

How many % of one target are gone after one flight that nobody disturbs. In brackets: measured in the game.

${part('sortie', AIR, AIR_COLS, 'Plane')}

A fighter against other aircraft, also one flight. The stealth bomber is not seen by it.

${part('sortie', HUNT, HUNT_COLS, 'Plane')}

What crossing one air defence costs: a plane attacks something right beside it and flies home. How many % of the plane are gone, on average. Many come home without a scratch and some do not come home.

${part('guard', GUARD, GUARD_COLS, 'Defence')}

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

## Where the North stands

Everything the North shares with the other two, fighting the same opponents. 1 is the middle between NATO and USSR, 1.2 is a fifth better. Written as NATO / USSR / North. What only the North has stands in the tables above, next to everybody else. Its AA tank and its gunship carry missiles and no gun: they are cheaper, they do what they are bought for, and nothing else.

${table(['', 'Strikes', 'Lasts', 'Costs', 'Worth for the money'], Object.entries(three).map(([t, q]) => [NAME[t], ...[q.hit, q.hold, q.cost, q.worth].map((l) => l.map((v) => v.toFixed(2)).join(' / '))]))}

## Is the better unit worth it?

What each has left for the same money, in % of the money, minus is what the enemy has left. The better one has to do more for its price than the plain one, because it usually needs another building first. It keeps a weak spot: somebody who beats it for less.

${r.ups.map((u) => `**${NAME[u.to]} instead of ${NAME[u.from]}**${u.wins === null ? '' : `: when they meet each other for the same money, ${u.wins} % of the ${NAME[u.to]} side is left`}\n\n${table(['Against', ...u.gain.map((g) => NAME[g[0]])], [[NAME[u.from], ...u.gain.map((g) => g[1])], [`**${NAME[u.to]}**`, ...u.gain.map((g) => g[2])]])}`).join('\n\n')}

## The same money

The same money on each side, between 7000 and 14000 credits in whole units, walking at each other in the open. What the unit on the left keeps minus what the one on top keeps, in % of the money: 100 is a win without a scratch.

${table(['', ...T.map((b) => NAME[b])], T.map((a) => [`**${NAME[a]}**`, ...T.map((b) => a === b ? '' : Math.round(sum[a + ',' + b].reduce((s, v) => s + v, 0) / 2))]))}
`); console.log(r.bad.length ? r.bad.join('\n') : 'agrees'); 
