# Balance

This page is written by `tools/balance/page.mjs`. The balance itself is decided in one place, [tools/balance/targets.mjs](../tools/balance/targets.mjs):

1. Change a number in `targets.mjs`.
2. Run `node tools/balance/fit.mjs`. It lets every pair fight on a flat test field under the real rules and works out how hard each has to hit (`src/sim/fit.js`).
3. Run `node tools/balance/page.mjs` for this page. `test/matrix.test.mjs` fails when the game and the table differ by more than 22 % or one shot.

At the moment the game and the table agree in every line.

## How long it takes

Seconds one attacker (a squad, a vehicle, a gun position) needs for one target in the open and from the front that does not shoot back. – means it achieves nothing, an empty field that it cannot aim at it. The numbers are the middle of both sides: NATO units are a little better one by one, Soviet ones cheaper.

| Attacker | Riflemen | MG team | Rocket team | Flame team | Mortars | Rangers | AA team | Engineer | Scout car | Truck | APC | IFV | AA tank | Tank destroyer | Howitzer | Rocket truck | Tank | Heavy tank | Gunship | Transport heli | MG nest | ATGM post | Howitzer pit | Vulcan | Gun fort | Base building |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Riflemen**<!--rifle--> | 16 | 12 | 11 | 12 | 8 | 26 | 11 | 3 | 40 | 45 | 90 | – | 80 | 80 | 50 | 40 | – | – | 65 | 70 | – | – | – | – | – | – |
| **MG team**<!--mgun--> | 9 | 8 | 7 | 8 | 6 | 16 | 7 | 2 | 18 | 22 | 45 | 110 | 40 | 40 | 26 | 20 | – | – | 22 | 24 | – | – | – | – | – | – |
| **Rocket team**<!--at--> | – | 120 | 90 | 100 | 60 | – | 90 | 40 | 7 | 11 | 12 | 16 | 12 | 12 | 9 | 7 | 20 | 38 |  |  | 40 | 40 | 40 | 110 | 130 | 40 |
| **Flame team**<!--flame--> | 9 | 8 | 6 | 7 | 6 | 14 | 7 | 2 | 14 | 17 | 22 | 30 | 22 | 22 | 16 | 14 | 75 | 125 |  |  | 30 | 30 | 30 | 85 | 110 | 28 |
| **Mortars**<!--mortar--> | 30 | 27 | 20 | 24 | 12 | 45 | 20 | 9 | 36 | 42 | 60 | 80 | 60 | 60 | 44 | 38 | 170 | 260 |  |  | 50 | 50 | 50 | 140 | 165 | 45 |
| **Rangers**<!--spec--> | 6 | 5 | 5 | 5 | 4 | 10 | 5 | 2 | 32 | 40 | 70 | 170 | 60 | 60 | 45 | 35 | – | – |  |  | – | – | – | – | – |  |
| **AA team**<!--aa--> |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 13 | 14 |  |  |  |  |  |  |
| **Scout car**<!--jeep--> | 21 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 24 | 30 | 45 | 90 | 45 | 45 | 30 | 24 | – | – | 26 | 28 | – | – | – | – | – | – |
| **APC**<!--apc--> | 21 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 24 | 30 | 42 | 85 | 42 | 45 | 30 | 24 | – | – | 26 | 28 | – | – | – | – | – | – |
| **IFV**<!--ifv--> | 14 | 11 | 8 | 10 | 6 | 22 | 8 | 3 | 8 | 11 | 13 | 17 | 13 | 13 | 10 | 7 | 38 | 75 | 20 | 23 | 50 | 50 | 50 | 130 | 150 | 50 |
| **AA tank**<!--spaa--> | 17 | 13 | 10 | 11 | 7 | 26 | 10 | 3 | 17 | 22 | 27 | 40 | 27 | 27 | 19 | 16 | – | – | 7 | 9 | 90 | 90 | 90 | – | – | 90 |
| **Tank destroyer**<!--td--> | – | – | 120 | 130 | 70 | – | 120 | 30 | 6 | 7 | 8 | 12 | 8 | 8 | 7 | 6 | 12 | 24 |  |  | 40 | 40 | 40 | 110 | 130 | 28 |
| **Howitzer**<!--arty--> | 28 | 23 | 20 | 20 | 12 | 36 | 20 | 8 | 32 | 40 | 46 | 62 | 46 | 46 | 38 | 32 | 120 | 190 |  |  | 46 | 46 | 46 | 130 | 155 | 55 |
| **Tank**<!--tank--> | 23 | 17 | 9 | 14 | 7 | 34 | 11 | 3 | 4 | 7 | 8 | 10 | 7 | 8 | 7 | 5 | 24 | 50 |  |  | 32 | 32 | 32 | 95 | 115 | 36 |
| **Heavy tank**<!--heavy--> | 15 | 11 | 7 | 9 | 5 | 22 | 8 | 3 | 4 | 5 | 6 | 7 | 6 | 7 | 6 | 4 | 15 | 30 |  |  | 20 | 20 | 20 | 65 | 78 | 25 |
| **Gunship**<!--heli--> | 13 | 11 | 9 | 10 | 7 | 18 | 9 | 2 | 5 | 8 | 8 | 10 | 8 | 8 | 6 | 5 | 15 | 28 |  |  | 38 | 38 | 38 | – | – | 35 |
| **Transport heli**<!--lift--> | 16 | 12 | 9 | 10 | 6 | 22 | 9 | 3 | 30 | 36 | 52 | 100 | 52 | 52 | 34 | 28 | – | – | 24 | 28 | – | – | – | – | – | – |
| **MG nest**<!--bunker--> | 11 | 8 | 6 | 8 | 5 | 17 | 6 | 2 | 14 | 19 | 26 | 48 | 26 | 26 | 18 | 14 | – | – | 12 | 14 |  |  |  |  |  |  |
| **ATGM post**<!--atgun--> | – | – | 130 | 140 | 60 | – | 130 | 40 | 4 | 8 | 8 | 12 | 8 | 8 | 6 | 4 | 15 | 30 |  |  |  |  |  |  |  |  |
| **Howitzer pit**<!--howpit--> | 25 | 22 | 18 | 21 | 11 | 34 | 18 | 7 | 32 | 42 | 50 | 66 | 48 | 48 | 40 | 34 | 140 | 220 |  |  |  |  |  |  |  |  |
| **Vulcan**<!--vulcan--> | 7 | 6 | 5 | 6 | 4 | 11 | 5 | 2 | 4 | 5 | 6 | 8 | 6 | 6 | 5 | 4 | 11 | 20 | 9 | 10 |  |  |  |  |  |  |
| **Gun fort**<!--gunfort--> | 8 | 7 | 6 | 7 | 5 | 13 | 6 | 2 | 4 | 5 | 6 | 8 | 6 | 6 | 5 | 4 | 11 | 21 | 8 | 9 |  |  |  |  |  |  |
| **SAM site**<!--sam--> |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 8 | 11 |  |  |  |  |  |  |
| **Harrier**<!--harrier--> | 15 | 11 | 10 | 9 | 6 | 22 | 10 | 3 | 7 | 9 | 9 | 13 | 10 | 10 | 7 | 6 |  |  |  |  |  |  |  |  |  |  |
| **Mi-2 Hoplite**<!--hoplite--> | 14 | 10 | 8 | 9 | 8 | 30 | 8 | 4 | 9 | 13 | 14 | 40 | 14 | 14 | 11 | 10 |  |  | 60 | 70 |  |  |  |  |  |  |
| **Bergepanzer**<!--arv--> | 22 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 28 | 36 | 50 | 95 | 50 | 50 | 34 | 28 | – | – | 28 | 30 | – | – | – |  | – | – |
| **Border tower**<!--border--> | 10 | 7 | 6 | 7 | 5 | 15 | 6 | 2 | 13 | 18 | 24 | 45 | 24 | 24 | 17 | 13 | – | – | 11 | 13 |  |  |  |  |  |  |
| **Fortress battery**<!--redoubt--> | 15 | 14 | 12 | 13 | 7 | 22 | 12 | 4 | 18 | 22 | 26 | 34 | 25 | 25 | 21 | 18 | 75 | 120 |  |  |  |  |  |  |  |  |

## At sea

The same for ships, one against one that does not shoot back. In a real fight a frigate beats a submarine, a submarine sinks the battleship, and the battleship beats everything else.

| Attacker | Missile boat | Submarine | Frigate | Battleship | Gunship | Landing craft | RHIB | Minesweeper |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| **Missile boat** | 22 |  | 75 | 170 | 12 | 45 | 9 | 35 |
| **Submarine** | 8 | 8 | 29 | 22 |  | 9 |  | 10 |
| **Frigate** | 10 | 7 | 34 | 115 | 18 | 25 | 8 | 18 |
| **Battleship** | 8 |  | 19 | 50 | 16 | 22 | 8 | 20 |
| **Gunship** | 12 |  | 60 | 130 |  | 35 | 7 | 25 |
| **Harrier** | 15 |  |  |  |  | 40 | 7 | 25 |
| **Mi-2 Hoplite** | 40 |  |  |  | 74 | 80 | 10 | 55 |
| **Landing craft** | 110 |  | – | – | 26 | 200 | 22 | 130 |
| **RHIB** | 110 |  | – | – | 26 | 200 | 22 | 130 |
| **Minesweeper** | 110 |  | – | – | 26 | 200 | 22 | 130 |

Ships that fire at the shore:

| Attacker | Riflemen | Rocket team | Scout car | IFV | Tank | Heavy tank | Howitzer | MG nest | ATGM post | Gun fort | Vulcan | Base building |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Missile boat** | 12 | 8 | 10 | 30 | 100 | 180 | 18 | 50 | 50 | 180 | 150 | 55 |
| **Frigate** | 13 | 9 | 8 | 16 | 40 | 75 | 10 | 28 | 28 | 85 | 85 | 35 |
| **Battleship** | 11 | 8 | 7 | 12 | 28 | 50 | 9 | 10 | 10 | 42 | 42 | 20 |
| **Landing craft** | 21 | 12 | 28 | 85 | – | – | 30 | – | – | – | – | – |
| **RHIB** | 21 | 12 | 28 | 85 | – | – | 30 | – | – | – | – | – |
| **Minesweeper** | 21 | 12 | 28 | 85 | – | – | 30 | – | – | – | – | – |

And the shore that fires back. Every gun position on land reaches a frigate that shells it, only the battleship stays out of range.

| Attacker | RHIB | Landing craft | Minesweeper | Missile boat | Frigate | Battleship |
| --- | --: | --: | --: | --: | --: | --: |
| **MG team** | 12 | – | 150 | 100 | – | – |
| **Rocket team** | 8 | 40 | 28 | 20 | 65 | 140 |
| **IFV** | 8 | 45 | 30 | 20 | 65 | 140 |
| **AA tank** | 11 | 55 | 38 | 24 | 80 | 170 |
| **Tank destroyer** | 7 | 28 | 18 | 12 | 42 | 95 |
| **Tank** | 7 | 38 | 25 | 17 | 55 | 120 |
| **Heavy tank** | 5 | 26 | 17 | 11 | 38 | 80 |
| **Howitzer** | 24 | 110 | 80 | 55 | 160 | 300 |
| **MG nest** | 9 | 150 | 100 | 65 | – | – |
| **ATGM post** | 7 | 31 | 21 | 11 | 45 | 100 |
| **Howitzer pit** | 22 | 110 | 80 | 50 | 150 | 280 |
| **Vulcan** | 5 | 17 | 11 | 7 | 24 | 52 |
| **Gun fort** | 6 | 26 | 17 | 10 | 36 | 80 |
| **Fortress battery** | 14 | 57 | 39 | 25 | 88 | 190 |

## Salvos

Rocket launchers and missiles fire once and then load for 20 to 70 seconds. So here is how many % of one target are gone after one salvo, if it does not get out of the way. In brackets: measured in the game.

| Launcher | Riflemen | Rocket team | Mortars | Scout car | APC | IFV | Howitzer | Rocket truck | Tank | Heavy tank | MG nest | ATGM post | Howitzer pit | Gun fort | Vulcan | Base building |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Rocket truck** | 55 (57) | 70 (74) | 80 (83) | 60 (60) | 48 (47) | 38 (37) | 60 (61) | 62 (63) | 14 (12) | 8 (7) | 55 (55) | 55 (58) | 60 (63) | 22 (22) | 22 (21) | 45 (45) |
| **Big missile** | 95 (98) | 100 (100) | 100 (100) | 80 (80) | 60 (60) | 50 (50) | 75 (75) | 75 (75) | 30 (30) | 18 (18) | 45 (45) | 45 (45) | 50 (50) | 16 (15) | 16 (15) | 35 (36) |
| **TOS-1** | 95 (96) | 100 (100) | 100 (100) | 100 (100) | 80 (81) | 60 (60) | 90 (89) | 90 (94) | 22 (21) | 12 (12) | 65 (68) | 65 (64) | 65 (65) |  | 22 (23) | 45 (47) |
| **DANA** | 65 (68) | 75 (77) | 85 (89) | 50 (51) | 34 (32) | 25 (22) | 45 (44) | 50 (50) | 12 (10) | 7 (6) | 38 (38) | 38 (38) | 38 (38) |  | 14 (15) | 30 (31) |

The jet that hovers and the light gunship are out of ammunition after 30 and 14 seconds. What one load does to a hard target:

| Aircraft | Tank | Heavy tank | MG nest | ATGM post | Howitzer pit | Gun fort | Vulcan | Base building | Frigate | Battleship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Harrier** | 75 (75) | 42 (42) | 45 (48) | 45 (45) | 45 (45) | 12 (14) |  | 45 (45) | 40 (42) | 18 (19) |
| **Mi-2 Hoplite** | 15 (17) | 8 (9) | 28 (28) | 28 (31) | 28 (31) |  | 8 (9) | 25 (28) | 10 (11) | 5 (8) |

## Who has no column

These take as much as somebody of the same build, in proportion to their health bars: Ambulance like Scout car, Repair truck like Truck, Minelayer like APC, Big missile like Rocket truck (times 1.35 under direct fire), DANA like Howitzer, TOS-1 like Tank (times 0.7 under direct fire), Bergepanzer like Tank, Mobile HQ like Heavy tank, Harrier like Gunship, Mi-2 Hoplite like Gunship, SAM site like ATGM post, Missile defence like ATGM post, Border tower like MG nest, Fortress battery like Gun fort.

## From the air

How many % of one target are gone after one flight that nobody disturbs. In brackets: measured in the game.

| Plane | Riflemen | Rocket team | IFV | AA tank | Howitzer | Tank | Heavy tank | MG nest | ATGM post | Vulcan | Gun fort | SAM site | Base building | Frigate | Battleship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Attack plane** | 75 (88) | 85 (100) | 100 (100) | 80 (76) | 100 (100) | 80 (82) | 50 (50) | 60 (60) | 60 (60) | 20 (19) | 18 (19) | 50 (50) | 45 (45) | 45 (47) | 20 (20) |
| **Bomber** | 90 (94) | 90 (91) | 70 (70) | 90 (92) | 100 (100) | 50 (50) | 30 (30) | 100 (98) | 100 (98) | 50 (50) | 45 (45) | 100 (98) | 80 (82) | 40 (40) | 22 (22) |
| **Stealth bomber** | 70 (73) | 70 (71) | 70 (73) | 75 (75) | 90 (93) | 45 (46) | 30 (26) | 100 (99) | 100 (99) |  | 55 (54) | 100 (100) | 75 (75) | 40 (40) | 22 (18) |

A fighter against other aircraft, also one flight. The stealth bomber is not seen by it.

| Plane | Gunship | Transport heli | Harrier | Mi-2 Hoplite | Attack plane | Bomber | Stealth bomber | Fighter |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| **Fighter** | 100 (100) | 100 (97) | 100 (100) | 100 (100) | 85 (85) | 100 (100) | 0 (0) | 100 (100) |

What crossing one air defence costs: a plane attacks something right beside it and flies home. How many % of the plane are gone, on average. Many come home without a scratch and some do not come home.

| Defence | Attack plane | Bomber | Stealth bomber |
| --- | --: | --: | --: |
| **AA team** | 25 (28) | 35 (38) | 18 (20) |
| **AA tank** | 40 (40) | 50 (51) | 20 (21) |
| **SAM site** | 60 (61) | 75 (72) | 40 (42) |
| **Vulcan** | 40 (40) | 50 (54) |  |
| **Gun fort** | 12 (13) | 12 (8) | 6 (8) |
| **MG nest** | 12 (12) | 12 (15) | 6 (8) |
| **Border tower** | 12 (12) | 12 (12) | 6 (10) |
| **Missile boat** | 25 (26) | 30 (31) | 12 (15) |
| **Frigate** | 55 (57) | 60 (57) | 35 (36) |
| **Battleship** | 55 (57) | 60 (59) | 35 (36) |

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
| Frigate | Submarine | from the front | 57 % | 0 % | 13 |
| Submarine | Frigate | from the front | 0 % | 49 % | 16 |
| Submarine | Battleship | from the front | 33 % | 0 % | 25 |
| Battleship | Frigate | from the front | 100 % | 0 % | 27 |
| Frigate | Missile boat | from the front | 93 % | 0 % | 10 |
| Frigate | Frigate | from the front | 3 % | 3 % | 34 |
| Frigate | ATGM post | from the front | 41 % | 0 % | 27 |
| Frigate | Gun fort | from the front | 0 % | 54 % | 39 |
| Frigate | Vulcan | from the front | 0 % | 70 % | 24 |
| Battleship | Gun fort | from the front | 100 % | 0 % | 40 |
| Tank | Frigate | from the front | 0 % | 34 % | 40 |
| Tank destroyer | Missile boat | from the front | 57 % | 0 % | 13 |
| Tank | RHIB | from the front | 100 % | 0 % | 8 |
| Riflemen | RHIB | from the front | 0 % | 69 % | 21 |
| Tank | Border tower | from the front | 94 % | 0 % | 34 |
| Riflemen | Border tower | from the front | 0 % | 100 % | 7 |
| Riflemen | Fortress battery | from the front | 0 % | 100 % | 29 |
| Tank | Fortress battery | from the front | 0 % | 41 % | 85 |
| Heavy tank | Fortress battery | from the front | 18 % | 0 % | 108 |
| Bergepanzer | Riflemen | in the open | 99 % | 0 % | 21 |
| Gunship | Tank | from the front | 82 % | 0 % | 15 |
| Gunship | AA tank | from the front | 0 % | 29 % | 7 |
| AA team | Gunship | from the front | 0 % | 39 % | 12 |
| Harrier | AA tank | from the front | 0 % | 12 % | 7 |
| Harrier | Riflemen | in the open | 89 % | 0 % | 15 |
| Mi-2 Hoplite | Riflemen | in the open | 81 % | 0 % | 14 |
| Mi-2 Hoplite | AA tank | from the front | 0 % | 66 % | 4 |
| Mi-2 Hoplite | Tank | from the front | 0 % | 89 % | 17 |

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

**Battleship instead of Frigate**: when they meet each other for the same money, 46 % of the Battleship side is left

| Against | Missile boat | Frigate | Gunship |
| --- | --: | --: | --: |
| Frigate | 78 | 0 | 36 |
| **Battleship** | 74 | 46 | 60 |

**Frigate instead of Missile boat**: when they meet each other for the same money, 78 % of the Frigate side is left

| Against | Missile boat | Frigate | Submarine |
| --- | --: | --: | --: |
| Missile boat | -1 | -78 | -43 |
| **Frigate** | 78 | 0 | 43 |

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
