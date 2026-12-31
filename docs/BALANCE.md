# Balance

This page is written by `tools/balance/page.mjs`. The balance itself is decided in one place, [tools/balance/targets.mjs](../tools/balance/targets.mjs):

1. Change a number in `targets.mjs`.
2. Run `node tools/balance/fit.mjs`. It lets every pair fight on a flat test field under the real rules and works out how hard each has to hit (`src/sim/fit.js`).
3. Run `node tools/balance/page.mjs` for this page. `test/matrix.test.mjs` fails when the game and the table differ by more than 22 % or one shot.

At the moment the game and the table agree in every line.

## How long it takes

Seconds one attacker (a squad, a vehicle, a gun position) needs for one target in the open and from the front that does not shoot back. – means it achieves nothing, an empty field that it cannot aim at it. The numbers are the middle of both sides: NATO units are a little better one by one, Soviet ones cheaper.

| Attacker | Riflemen | MG team | Rocket team | Flame team | Mortars | Rangers | AA team | Engineer | Scout car | Truck | APC | IFV | AA tank | Tank destroyer | Howitzer | Rocket truck | Tank | Heavy tank | Gunship | Transport heli | MG nest | ATGM post | Howitzer pit | Vulcan | Gun fort |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Riflemen**<!--rifle--> | 16 | 12 | 11 | 12 | 8 | 26 | 11 | 3 | 40 | 45 | 90 | – | 80 | 80 | 50 | 40 | – | – | 65 | 70 | – | – | – | – | – |
| **MG team**<!--mgun--> | 9 | 8 | 7 | 8 | 6 | 16 | 7 | 2 | 18 | 22 | 45 | 110 | 40 | 40 | 26 | 20 | – | – | 22 | 24 | – | – | – | – | – |
| **Rocket team**<!--at--> | – | 120 | 90 | 100 | 60 | – | 90 | 40 | 7 | 11 | 12 | 16 | 12 | 12 | 9 | 7 | 20 | 38 |  |  | 40 | 40 | 40 | 110 | 130 |
| **Flame team**<!--flame--> | 9 | 8 | 6 | 7 | 6 | 14 | 7 | 2 | 14 | 17 | 22 | 30 | 22 | 22 | 16 | 14 | 75 | 125 |  |  | 30 | 30 | 30 | 85 | 110 |
| **Mortars**<!--mortar--> | 30 | 27 | 20 | 24 | 12 | 45 | 20 | 9 | 36 | 42 | 60 | 80 | 60 | 60 | 44 | 38 | 170 | 260 |  |  | 50 | 50 | 50 | 140 | 165 |
| **Rangers**<!--spec--> | 6 | 5 | 5 | 5 | 4 | 10 | 5 | 2 | 32 | 40 | 70 | 170 | 60 | 60 | 45 | 35 | – | – |  |  | – | – | – | – | – |
| **AA team**<!--aa--> |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 13 | 14 |  |  |  |  |  |
| **Scout car**<!--jeep--> | 21 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 24 | 30 | 45 | 90 | 45 | 45 | 30 | 24 | – | – | 26 | 28 | – | – | – | – | – |
| **APC**<!--apc--> | 21 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 24 | 30 | 42 | 85 | 42 | 45 | 30 | 24 | – | – | 26 | 28 | – | – | – | – | – |
| **IFV**<!--ifv--> | 14 | 11 | 8 | 10 | 6 | 22 | 8 | 3 | 8 | 11 | 13 | 17 | 13 | 13 | 10 | 7 | 38 | 75 | 20 | 23 | 50 | 50 | 50 | 130 | 150 |
| **AA tank**<!--spaa--> | 17 | 13 | 10 | 11 | 7 | 26 | 10 | 3 | 17 | 22 | 27 | 40 | 27 | 27 | 19 | 16 | – | – | 7 | 9 | 90 | 90 | 90 | – | – |
| **Tank destroyer**<!--td--> | – | – | 120 | 130 | 70 | – | 120 | 30 | 6 | 7 | 8 | 12 | 8 | 8 | 7 | 6 | 12 | 24 |  |  | 40 | 40 | 40 | 110 | 130 |
| **Howitzer**<!--arty--> | 28 | 23 | 20 | 20 | 12 | 36 | 20 | 8 | 32 | 40 | 46 | 62 | 46 | 46 | 38 | 32 | 120 | 190 |  |  | 46 | 46 | 46 | 130 | 155 |
| **Tank**<!--tank--> | 23 | 17 | 9 | 14 | 7 | 34 | 11 | 3 | 4 | 7 | 8 | 10 | 7 | 8 | 7 | 5 | 24 | 50 |  |  | 32 | 32 | 32 | 95 | 115 |
| **Heavy tank**<!--heavy--> | 15 | 11 | 7 | 9 | 5 | 22 | 8 | 3 | 4 | 5 | 6 | 7 | 6 | 7 | 6 | 4 | 15 | 30 |  |  | 20 | 20 | 20 | 65 | 78 |
| **Gunship**<!--heli--> | 13 | 11 | 9 | 10 | 7 | 18 | 9 | 2 | 5 | 8 | 8 | 10 | 8 | 8 | 6 | 5 | 15 | 28 |  |  | 38 | 38 | 38 | – | – |
| **Transport heli**<!--lift--> | 16 | 12 | 9 | 10 | 6 | 22 | 9 | 3 | 30 | 36 | 52 | 100 | 52 | 52 | 34 | 28 | – | – | 24 | 28 | – | – | – | – | – |
| **MG nest**<!--bunker--> | 11 | 8 | 6 | 8 | 5 | 17 | 6 | 2 | 14 | 19 | 26 | 48 | 26 | 26 | 18 | 14 | – | – | 12 | 14 |  |  |  |  |  |
| **ATGM post**<!--atgun--> | – | – | 130 | 140 | 60 | – | 130 | 40 | 4 | 8 | 8 | 12 | 8 | 8 | 6 | 4 | 15 | 30 |  |  |  |  |  |  |  |
| **Howitzer pit**<!--howpit--> | 25 | 22 | 18 | 21 | 11 | 34 | 18 | 7 | 32 | 42 | 50 | 66 | 48 | 48 | 40 | 34 | 140 | 220 |  |  |  |  |  |  |  |
| **Vulcan**<!--vulcan--> | 7 | 6 | 5 | 6 | 4 | 11 | 5 | 2 | 4 | 5 | 6 | 8 | 6 | 6 | 5 | 4 | 11 | 20 | 9 | 10 |  |  |  |  |  |
| **Gun fort**<!--gunfort--> | 8 | 7 | 6 | 7 | 5 | 13 | 6 | 2 | 4 | 5 | 6 | 8 | 6 | 6 | 5 | 4 | 11 | 21 | 8 | 9 |  |  |  |  |  |
| **SAM site**<!--sam--> |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 8 | 11 |  |  |  |  |  |

## At sea

The same for ships, one against one that does not shoot back. In a real fight a frigate beats a submarine, a submarine sinks the battleship, and the battleship beats everything else.

| Attacker | Missile boat | Submarine | Frigate | Battleship | Gunship |
| --- | --: | --: | --: | --: | --: |
| **Missile boat** | 22 |  | 75 | 170 | 12 |
| **Submarine** | 8 | 8 | 29 | 22 |  |
| **Frigate** | 10 | 7 | 34 | 115 | 18 |
| **Battleship** | 8 |  | 19 | 50 | 16 |
| **Gunship** | 12 |  | 60 | 130 |  |

## From the air

How many % of one target are gone after one flight that nobody disturbs. In brackets: measured in the game.

| Plane | Riflemen | Rocket team | IFV | AA tank | Howitzer | Tank | Heavy tank | MG nest | ATGM post | Vulcan | Gun fort | SAM site | Any other building | Frigate | Battleship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Attack plane** | 75 (88) | 85 (100) | 100 (100) | 80 (82) | 100 (100) | 80 (82) | 50 (50) | 60 (60) | 60 (60) | 20 (20) | 18 (18) | 50 (50) | 45 (45) | 45 (47) | 20 (20) |
| **Bomber** | 90 (94) | 90 (91) | 70 (70) | 90 (92) | 100 (100) | 50 (50) | 30 (30) | 100 (98) | 100 (98) | 50 (50) | 45 (45) | 100 (98) | 80 (82) | 40 (40) | 22 (19) |
| **Stealth bomber** | 70 (73) | 70 (71) | 70 (73) | 75 (75) | 90 (93) | 45 (46) | 30 (26) | 100 (99) | 100 (99) | 60 (60) | 55 (54) | 100 (100) | 75 (75) | 40 (40) | 22 (18) |

## Compared with other games

In Company of Heroes 2 equal squads take about 31 seconds with both shooting, medium tanks 22 to 40, a weaker tank against a stronger one 39 to 58, heavy tanks 46 to 81, and an anti-tank gun needs four shots for a medium tank ([squads](https://www.coh2.org/topic/5678/title/post/57604), [tanks](https://www.coh2.org/topic/16753/title/post/147962), [guns](https://www.coh2.org/topic/20315/title/post/181126)). In Command & Conquer Generals, worked out from its data files, equal squads take 11 seconds and tanks 14.

## What cover and direction are worth

How many times longer the target lasts than in the table above. In brackets: measured in the game.

| Target | Bullets, light cannon | Tank guns, missiles | Howitzers, mortars | Flames |
| --- | --: | --: | --: | --: |
| Soldiers in a wood | 1.9 (2.2) | 1.7 (1.9) | 1.3 (1.2) | 1 (0.9) |
| Soldiers behind sandbags | 1.9 (2.0) | 1.7 (1.7) | 1.3 (1.3) | 1 (1.2) |
| Soldiers dug in | 2.4 (2.5) | 2 (2.3) | 1.5 (1.7) | 1.2 (1.3) |
| Soldiers in a trench | 2.9 (3.2) | 2.3 (2.4) | 1.6 (1.8) | 1 (1.0) |
| Soldiers in a house | 3 (3.2) | 1.7 (1.7) | 1.7 (1.8) | 0.6 (0.6) |

| Tank | Times as long |
| --- | --: |
| Hit from the side | 0.7 (0.7) |
| Hit from behind | 0.47 (0.5) |
| Hit while dug in | 1.4 (1.5) |
| Hit while in a tank position | 2 (2.0) |

Whoever waits in cover also reaches 5 metres further, and out of a house 11.

## Who wins, and what is left

Both shoot. The attacker comes from out of range, or from 20 metres when it says side or behind. What is left is the average of both sides.

| Attacker | Target | Target stands | Attacker keeps | Target keeps | Seconds |
| --- | --: | --: | --: | --: | --: |
| Riflemen | Riflemen | in the open | 0 % | 14 % | 27 |
| Riflemen | Riflemen | dug in | 0 % | 66 % | 23 |
| Riflemen | Riflemen | in a trench | 0 % | 73 % | 16 |
| Riflemen | Riflemen | in a house | 0 % | 90 % | 11 |
| Riflemen | Riflemen | in a wood | 0 % | 65 % | 20 |
| Riflemen | Riflemen | behind sandbags | 0 % | 73 % | 16 |
| Tank | Tank | from the front | 5 % | 8 % | 22 |
| Tank | Tank | dug in | 0 % | 33 % | 24 |
| Tank | Tank | in a tank position | 0 % | 53 % | 24 |
| Tank | Tank | from behind | 29 % | 0 % | 19 |
| Heavy tank | Heavy tank | from the front | 10 % | 10 % | 28 |
| Heavy tank | Heavy tank | dug in | 0 % | 37 % | 30 |
| MG team | Riflemen | in the open | 86 % | 0 % | 7 |
| Riflemen | MG team | in the open | 0 % | 91 % | 7 |
| Riflemen | MG team | dug in | 0 % | 99 % | 8 |
| MG team | IFV | from the front | 0 % | 97 % | 12 |
| MG team | APC | from the front | 0 % | 75 % | 17 |
| MG team | Tank | from the front | 0 % | 94 % | 46 |
| Tank | Rocket team | in the open | 48 % | 0 % | 18 |
| Tank | Rocket team | dug in | 11 % | 26 % | 37 |
| Tank | Rocket team | in a trench | 14 % | 10 % | 30 |
| Tank | Rocket team | in a house | 0 % | 40 % | 13 |
| Rocket team | Tank | from behind | 0 % | 22 % | 9 |
| Rocket team | Tank | dug in | 0 % | 78 % | 13 |
| Riflemen | Rocket team | in the open | 96 % | 0 % | 14 |
| Rocket team | IFV | from the front | 0 % | 69 % | 9 |
| Tank | IFV | from the front | 63 % | 0 % | 11 |
| IFV | Tank | dug in | 0 % | 80 % | 10 |
| IFV | Riflemen | in the open | 99 % | 0 % | 13 |
| Tank destroyer | Tank | from the front | 8 % | 15 % | 11 |
| Tank | Tank destroyer | from the front | 29 % | 0 % | 10 |
| IFV | APC | from the front | 86 % | 0 % | 13 |
| Scout car | IFV | from the front | 0 % | 91 % | 8 |
| Riflemen | MG nest | from the front | 0 % | 100 % | 9 |
| Tank | MG nest | from the front | 92 % | 0 % | 35 |
| Tank | ATGM post | from the front | 0 % | 66 % | 14 |
| Mortars | MG nest | from the front | 100 % | 0 % | 50 |
| Rocket team | MG nest | from the front | 0 % | 98 % | 5 |
| Heavy tank | ATGM post | from the front | 23 % | 0 % | 24 |
| Frigate | Submarine | from the front | 54 % | 0 % | 13 |
| Submarine | Frigate | from the front | 0 % | 54 % | 13 |
| Submarine | Battleship | from the front | 33 % | 0 % | 25 |
| Battleship | Frigate | from the front | 100 % | 0 % | 27 |
| Frigate | Missile boat | from the front | 81 % | 0 % | 11 |
| Frigate | Frigate | from the front | 3 % | 3 % | 34 |
| Gunship | Tank | from the front | 82 % | 0 % | 15 |
| Gunship | AA tank | from the front | 0 % | 29 % | 7 |
| AA team | Gunship | from the front | 0 % | 39 % | 12 |

## Is the better unit worth it?

What each has left for the same money, in % of the money, minus is what the enemy has left. The better one has to do more for its price than the plain one, because it usually needs another building first. It keeps a weak spot: somebody who beats it for less.

**Heavy tank instead of Tank**: when they meet each other for the same money, 36 % of the Heavy tank side is left

| Against | Riflemen | MG team | Rocket team | Flame team | Scout car | APC | IFV | Tank destroyer | Tank | Gunship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Tank | 93 | 78 | -43 | 67 | 99 | 98 | 53 | -41 | -1 | -70 |
| **Heavy tank** | 95 | 90 | -48 | 81 | 99 | 98 | 67 | -47 | 36 | -80 |

**Rangers instead of Riflemen**: when they meet each other for the same money, 71 % of the Rangers side is left

| Against | Riflemen | MG team | Rocket team | Flame team | Scout car | APC | IFV | Tank destroyer | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Riflemen | 1 | -79 | 98 | -11 | -62 | -80 | -93 | 95 | -92 | -94 |
| **Rangers** | 71 | 18 | 100 | 90 | -72 | -85 | -91 | 92 | -79 | -88 |

**APC instead of Scout car**: when they meet each other for the same money, 46 % of the APC side is left

| Against | Riflemen | MG team | Rocket team | Flame team | APC | IFV | Tank destroyer | Tank | Heavy tank | Gunship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Scout car | 63 | 41 | 38 | 51 | -48 | -77 | -66 | -98 | -98 | 51 |
| **APC** | 81 | 72 | 39 | 70 | 0 | -59 | -61 | -98 | -98 | 64 |

**IFV instead of APC**: when they meet each other for the same money, 60 % of the IFV side is left

| Against | Riflemen | MG team | Rocket team | Flame team | Scout car | APC | Tank destroyer | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| APC | 81 | 72 | 39 | 70 | 46 | 0 | -61 | -98 | -98 |
| **IFV** | 94 | 82 | 22 | 76 | 77 | 60 | -36 | -52 | -65 |

**Battleship instead of Frigate**: when they meet each other for the same money, 50 % of the Battleship side is left

| Against | Missile boat | Frigate | Gunship |
| --- | --: | --: | --: |
| Frigate | 49 | 1 | 30 |
| **Battleship** | 38 | 50 | 57 |

**Frigate instead of Missile boat**: when they meet each other for the same money, 49 % of the Frigate side is left

| Against | Missile boat | Frigate | Submarine |
| --- | --: | --: | --: |
| Missile boat | -1 | -48 | -41 |
| **Frigate** | 49 | 1 | 40 |

**Vulcan instead of MG nest**

| Against | Riflemen | MG team | Rocket team | Flame team | Rangers | APC | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| MG nest | 100 | 100 | 99 | 100 | 99 | 93 | 65 | -77 | -91 |
| **Vulcan** | 97 | 96 | 80 | 87 | 96 | 90 | 66 | 55 | 47 |

**Gun fort instead of MG nest**

| Against | Riflemen | MG team | Rocket team | Flame team | Rangers | APC | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| MG nest | 100 | 100 | 99 | 100 | 99 | 93 | 65 | -77 | -91 |
| **Gun fort** | 97 | 96 | 73 | 79 | 97 | 92 | 74 | 62 | 53 |

**Vulcan instead of ATGM post**

| Against | Riflemen | MG team | Rocket team | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: |
| ATGM post | -16 | -57 | -85 | 78 | 75 | 64 |
| **Vulcan** | 97 | 96 | 80 | 66 | 55 | 47 |

**Gun fort instead of ATGM post**

| Against | Riflemen | MG team | Rocket team | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: |
| ATGM post | -16 | -57 | -85 | 78 | 75 | 64 |
| **Gun fort** | 97 | 96 | 73 | 74 | 62 | 53 |

## The same money

The same money on each side, between 7000 and 14000 credits in whole units, walking at each other in the open. What the unit on the left keeps minus what the one on top keeps, in % of the money: 100 is a win without a scratch.

|  | Riflemen | MG team | Rocket team | Flame team | Rangers | Scout car | APC | IFV | Tank destroyer | Tank | Heavy tank | Gunship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Riflemen** |  | -79 | 98 | -11 | -66 | -62 | -80 | -93 | 95 | -92 | -94 | 9 |
| **MG team** | 79 |  | 95 | 82 | -15 | -41 | -72 | -81 | 96 | -79 | -90 | 69 |
| **Rocket team** | -97 | -95 |  | -84 | -99 | -34 | -37 | -17 | 92 | 36 | 46 | -97 |
| **Flame team** | 11 | -80 | 85 |  | -88 | -51 | -69 | -76 | 86 | -67 | -80 | -99 |
| **Rangers** | 71 | 18 | 100 | 90 |  | -72 | -85 | -91 | 92 | -79 | -88 | -96 |
| **Scout car** | 63 | 41 | 38 | 51 | 73 |  | -48 | -77 | -66 | -98 | -98 | 51 |
| **APC** | 81 | 72 | 39 | 70 | 86 | 46 |  | -59 | -61 | -98 | -98 | 64 |
| **IFV** | 94 | 82 | 22 | 76 | 91 | 77 | 60 |  | -36 | -52 | -65 | 28 |
| **Tank destroyer** | -93 | -95 | -91 | -85 | -90 | 67 | 60 | 37 |  | 40 | 49 | -100 |
| **Tank** | 93 | 78 | -43 | 67 | 80 | 99 | 98 | 53 | -41 |  | -35 | -70 |
| **Heavy tank** | 95 | 90 | -48 | 81 | 89 | 99 | 98 | 67 | -47 | 36 |  | -80 |
| **Gunship** | -10 | -68 | 97 | 100 | 92 | -48 | -62 | -25 | 100 | 72 | 81 |  |
