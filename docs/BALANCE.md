# Balance

This page is written by `tools/balance/page.mjs`. The balance itself is decided in one place, [tools/balance/targets.mjs](../tools/balance/targets.mjs):

1. Change a number in `targets.mjs`.
2. Run `node tools/balance/fit.mjs`. It lets every pair fight on a flat test field under the real rules and works out how hard each has to hit (`src/sim/fit.js`).
3. Run `node tools/balance/page.mjs` for this page. `test/matrix.test.mjs` fails when the game and the table differ by more than 22 % or one shot.

At the moment the game and the table agree in every line.

## How long it takes

Seconds one attacker (a squad, a vehicle, a gun position) needs for one target in the open and from the front that does not shoot back. – means it achieves nothing, an empty field that it cannot aim at it. The numbers are the middle of both sides: NATO units are a little better one by one, Soviet ones cheaper, and what the North shares with them stands in between (see below).

| Attacker | Riflemen | MG team | Rocket team | Flame team | Mortars | Rangers | AA team | Engineer | Scout car | Truck | APC | IFV | AA tank | Tank destroyer | Howitzer | Rocket truck | Tank | Heavy tank | Gunship | Transport heli | MG nest | ATGM post | Howitzer pit | Vulcan | Gun fort | Base building |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Riflemen**<!--rifle--> | 16 | 12 | 11 | 12 | 8 | 26 | 11 | 3 | 40 | 27 | 90 | – | 80 | 80 | 50 | 40 | – | – | 65 | 70 | – | – | – | – | – | – |
| **MG team**<!--mgun--> | 9 | 8 | 7 | 8 | 6 | 16 | 7 | 2 | 18 | 13 | 45 | 110 | 40 | 40 | 26 | 20 | – | – | 22 | 24 | – | – | – | – | – | – |
| **Rocket team**<!--at--> | 42 | 34 | 28 | 33 | 21 | 70 | 28 | 9 | 7 | 7 | 12 | 16 | 12 | 12 | 9 | 7 | 18 | 33 |  |  | 40 | 40 | 40 | 110 | 130 | 40 |
| **Flame team**<!--flame--> | 9 | 8 | 6 | 7 | 6 | 14 | 7 | 2 | 14 | 10 | 22 | 30 | 22 | 22 | 16 | 14 | 75 | 125 |  |  | 30 | 30 | 30 | 85 | 110 | 28 |
| **Mortars**<!--mortar--> | 30 | 27 | 20 | 24 | 12 | 45 | 20 | 9 | 36 | 25 | 60 | 80 | 60 | 60 | 44 | 38 | 170 | 260 |  |  | 50 | 50 | 50 | 140 | 165 | 45 |
| **Rangers**<!--spec--> | 6 | 5 | 5 | 5 | 4 | 10 | 5 | 2 | 32 | 24 | 70 | 170 | 60 | 60 | 45 | 35 | – | – |  |  | – | – | – | – | – |  |
| **AA team**<!--aa--> | 42 | 34 | 28 | 33 | 21 | 70 | 28 | 9 |  |  |  |  |  |  |  |  |  |  | 13 | 14 |  |  |  |  |  |  |
| **Scout car**<!--jeep--> | 21 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 24 | 18 | 45 | 90 | 45 | 45 | 30 | 24 | – | – | 26 | 28 | – | – | – | – | – | – |
| **APC**<!--apc--> | 21 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 24 | 18 | 42 | 85 | 42 | 45 | 30 | 24 | – | – | 26 | 28 | – | – | – | – | – | – |
| **IFV**<!--ifv--> | 14 | 11 | 8 | 10 | 6 | 22 | 8 | 3 | 8 | 7 | 13 | 17 | 13 | 13 | 10 | 7 | 26 | 48 | 20 | 23 | 50 | 50 | 50 | 130 | 150 | 50 |
| **AA tank**<!--spaa--> | 17 | 13 | 10 | 11 | 7 | 26 | 10 | 3 | 17 | 13 | 27 | 40 | 27 | 27 | 19 | 16 | – | – | 4.5 | 5.5 | 90 | 90 | 90 | – | – | 90 |
| **Tank destroyer**<!--td--> | – | – | 120 | 130 | 70 | – | 120 | 30 | 6 | 6 | 6 | 12 | 6 | 6 | 7 | 6 | 11 | 25 |  |  | 40 | 40 | 40 | 110 | 130 | 28 |
| **Howitzer**<!--arty--> | 28 | 23 | 20 | 20 | 12 | 36 | 20 | 8 | 32 | 24 | 46 | 62 | 46 | 46 | 38 | 32 | 120 | 190 |  |  | 46 | 46 | 46 | 130 | 155 | 55 |
| **Tank**<!--tank--> | 23 | 17 | 9 | 14 | 7 | 34 | 11 | 3 | 4 | 4 | 8 | 10 | 7 | 8 | 7 | 5 | 15 | 32 |  |  | 32 | 32 | 32 | 95 | 115 | 36 |
| **Heavy tank**<!--heavy--> | 15 | 11 | 7 | 9 | 5 | 22 | 8 | 3 | 4 | 3 | 6 | 7 | 6 | 7 | 6 | 4 | 10 | 20 |  |  | 20 | 20 | 20 | 65 | 78 | 25 |
| **Gunship**<!--heli--> | 13 | 11 | 9 | 10 | 7 | 18 | 9 | 2 | 5 | 5 | 8 | 10 | 8 | 8 | 6 | 5 | 10 | 19 |  |  | 38 | 38 | 38 | – | – | 35 |
| **Transport heli**<!--lift--> | 16 | 12 | 9 | 10 | 6 | 22 | 9 | 3 | 30 | 22 | 52 | 100 | 52 | 52 | 34 | 28 | – | – | 24 | 28 | – | – | – | – | – | – |
| **MG nest**<!--bunker--> | 11 | 8 | 6 | 8 | 5 | 17 | 6 | 2 | 14 | 11 | 26 | 48 | 26 | 26 | 18 | 14 | – | – | 12 | 14 |  |  |  |  |  |  |
| **ATGM post**<!--atgun--> | – | – | 130 | 140 | 60 | – | 130 | 40 | 4 | 5 | 8 | 12 | 8 | 8 | 6 | 4 | 13 | 26 |  |  |  |  |  |  |  |  |
| **Howitzer pit**<!--howpit--> | 25 | 22 | 18 | 21 | 11 | 34 | 18 | 7 | 32 | 25 | 50 | 66 | 48 | 48 | 40 | 34 | 140 | 220 |  |  |  |  |  |  |  |  |
| **Vulcan**<!--vulcan--> | 7 | 6 | 5 | 6 | 4 | 11 | 5 | 2 | 4 | 3 | 6 | 8 | 6 | 6 | 5 | 4 | 11 | 20 | 7 | 8 |  |  |  |  |  |  |
| **Gun fort**<!--gunfort--> | 8 | 7 | 6 | 7 | 5 | 13 | 6 | 2 | 4 | 3 | 6 | 8 | 6 | 6 | 5 | 4 | 11 | 21 | 8 | 9 |  |  |  |  |  |  |
| **SAM site**<!--sam--> |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 10 | 11 |  |  |  |  |  |  |
| **Harrier**<!--harrier--> | 15 | 11 | 10 | 9 | 6 | 22 | 10 | 3 | 7 | 5 | 9 | 13 | 10 | 10 | 7 | 6 |  |  |  |  |  |  |  |  |  |  |
| **Mi-2 Hoplite**<!--hoplite--> | 14 | 10 | 8 | 9 | 8 | 30 | 8 | 4 | 9 | 8 | 14 | 40 | 14 | 14 | 11 | 10 |  |  | 60 | 70 |  |  |  |  |  |  |
| **Bergepanzer**<!--arv--> | 22 | 16 | 12 | 14 | 9 | 36 | 12 | 4 | 28 | 22 | 50 | 95 | 50 | 50 | 34 | 28 | – | – | 28 | 30 | – | – | – |  | – | – |
| **Border tower**<!--border--> | 10 | 7 | 6 | 7 | 5 | 15 | 6 | 2 | 13 | 11 | 24 | 45 | 24 | 24 | 17 | 13 | – | – | 11 | 13 |  |  |  |  |  |  |
| **Fortress battery**<!--redoubt--> | 15 | 14 | 12 | 13 | 7 | 22 | 12 | 4 | 18 | 13 | 26 | 34 | 25 | 25 | 21 | 18 | 75 | 120 |  |  |  |  |  |  |  |  |
| **Ikv 91**<!--ikv--> | 25 | 18 | 10 | 15 | 8 | 36 | 12 | 3 | 4 | 4 | 9 | 11 | 8 | 9 | 8 | 5 | 19 | 42 |  |  | 36 | 36 | 36 | 110 | 135 | 40 |
| **NM-116**<!--nm116--> | 26 | 19 | 11 | 16 | 8 | 38 | 13 | 3 | 5 | 5 | 10 | 13 | 9 | 10 | 9 | 7 | 22 | 50 |  |  | 40 | 40 | 40 | 120 | 145 | 44 |
| **Leopard 1**<!--leo1--> | 21 | 16 | 9 | 13 | 7 | 32 | 10 | 3 | 4 | 4 | 7 | 9 | 6 | 7 | 6 | 5 | 14 | 30 |  |  | 30 | 30 | 30 | 90 | 110 | 34 |
| **ItPsv SU-57**<!--sav57--> | 15 | 12 | 9 | 10 | 7 | 24 | 9 | 3 | 10 | 8 | 16 | 22 | 16 | 16 | 12 | 10 | 60 | 140 | 6 | 7 | 60 | 60 | 60 | 170 | 200 | 60 |
| **Coast gun**<!--dome--> | 10 | 9 | 7 | 9 | 6 | 16 | 7 | 3 | 5 | 3 | 6 | 8 | 4.5 | 5 | 5 | 6 | 12 | 23 | 10 | 11 |  |  |  |  |  |  |

## At sea

The same for ships, one against one that does not shoot back. In a real fight a frigate beats a submarine, a submarine sinks the battleship, and the battleship beats everything else.

| Attacker | Missile boat | Submarine | Frigate | Battleship | Gunship | Landing craft | RHIB | Minesweeper |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| **Missile boat** | 12 |  | 36 | 105 | 12 | 28 | 5 | 16 |
| **Submarine** | 8 | 8 | 29 | 22 |  | 9 |  | 8 |
| **Frigate** | 10 | 7 | 34 | 115 | 18 | 25 | 8 | 11 |
| **Battleship** | 8 |  | 19 | 50 | 16 | 22 | 8 | 10 |
| **Gunship** | 12 |  | 46 | 130 |  | 35 | 7 | 16 |
| **Harrier** | 15 |  |  |  |  | 40 | 7 | 16 |
| **Mi-2 Hoplite** | 40 |  |  |  | 74 | 80 | 10 | 34 |
| **Landing craft** | 110 |  | – | – | 26 | 200 | 22 | 80 |
| **RHIB** | 110 |  | – | – | 26 | 200 | 22 | 80 |
| **Minesweeper** | 42 |  | 260 | – | 17 | 75 | 9 | 38 |

Ships that fire at the shore:

| Attacker | Riflemen | Rocket team | Scout car | IFV | Tank | Heavy tank | Howitzer | MG nest | ATGM post | Gun fort | Vulcan | Base building |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Missile boat** | 12 | 8 | 10 | 30 | 100 | 180 | 18 | 50 | 50 | 180 | 150 | 55 |
| **Frigate** | 13 | 9 | 8 | 16 | 40 | 75 | 10 | 28 | 28 | 85 | 85 | 35 |
| **Battleship** | 11 | 8 | 7 | 12 | 28 | 50 | 9 | 10 | 10 | 42 | 42 | 20 |
| **Landing craft** | 21 | 12 | 28 | 85 | – | – | 30 | – | – | – | – | – |
| **RHIB** | 21 | 12 | 28 | 85 | – | – | 30 | – | – | – | – | – |
| **Minesweeper** | 13 | 8 | 13 | 38 | – | – | 20 | – | – | – | – | – |

And the shore that fires back. Every gun position on land reaches a frigate that shells it, only the battleship stays out of range.

| Attacker | RHIB | Landing craft | Minesweeper | Missile boat | Frigate | Battleship |
| --- | --: | --: | --: | --: | --: | --: |
| **MG team** | 12 | – | 93 | 100 | – | – |
| **Rocket team** | 8 | 40 | 17 | 20 | 65 | 140 |
| **IFV** | 8 | 45 | 19 | 20 | 65 | 140 |
| **AA tank** | 11 | 55 | 24 | 24 | 80 | 170 |
| **Tank destroyer** | 7 | 28 | 11 | 12 | 42 | 95 |
| **Tank** | 7 | 38 | 16 | 17 | 55 | 120 |
| **Heavy tank** | 5 | 26 | 11 | 11 | 38 | 80 |
| **Howitzer** | 24 | 110 | 50 | 55 | 160 | 300 |
| **MG nest** | 9 | 150 | 62 | 65 | – | – |
| **ATGM post** | 7 | 31 | 13 | 11 | 45 | 100 |
| **Howitzer pit** | 22 | 110 | 50 | 50 | 150 | 280 |
| **Vulcan** | 5 | 17 | 7 | 7 | 24 | 52 |
| **Gun fort** | 6 | 26 | 11 | 10 | 36 | 80 |
| **Fortress battery** | 14 | 57 | 24 | 25 | 88 | 190 |
| **Ikv 91** | 8 | 42 | 17 | 18 | 60 | 135 |
| **NM-116** | 9 | 46 | 19 | 20 | 68 | 150 |
| **Leopard 1** | 7 | 36 | 15 | 16 | 52 | 115 |
| **ItPsv SU-57** | 10 | 50 | 18 | 18 | 75 | 160 |
| **Coast gun** | 3 | 22 | 9 | 9 | 30 | 66 |

## Salvos

Rocket launchers and missiles fire once and then load for 20 to 70 seconds. So here is how many % of one target are gone after one salvo, if it does not get out of the way. In brackets: measured in the game.

| Launcher | Riflemen | Rocket team | Mortars | Scout car | APC | IFV | Howitzer | Rocket truck | Tank | Heavy tank | MG nest | ATGM post | Howitzer pit | Gun fort | Vulcan | Base building |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Rocket truck** | 55 (57) | 70 (70) | 80 (77) | 60 (60) | 48 (47) | 38 (37) | 60 (61) | 62 (63) | 14 (12) | 8 (7) | 55 (55) | 55 (58) | 60 (63) | 22 (22) | 22 (21) | 45 (45) |
| **Big missile** | 95 (98) | 100 (100) | 100 (100) | 80 (80) | 60 (60) | 50 (50) | 75 (75) | 75 (75) | 30 (30) | 18 (18) | 45 (45) | 45 (45) | 50 (50) | 16 (15) | 16 (15) | 35 (36) |
| **TOS-1** | 95 (96) | 100 (100) | 100 (100) | 100 (100) | 80 (81) | 60 (60) | 90 (89) | 90 (94) | 22 (21) | 12 (12) | 65 (68) | 65 (64) | 65 (65) |  | 22 (23) | 45 (47) |
| **DANA** | 65 (68) | 75 (73) | 85 (86) | 50 (51) | 34 (32) | 25 (22) | 45 (44) | 50 (50) | 12 (10) | 7 (6) | 38 (38) | 38 (38) | 38 (38) |  | 14 (15) | 30 (31) |

The jet that hovers and the light gunship are out of ammunition after 30 and 14 seconds. What one load does to a hard target:

| Aircraft | Tank | Heavy tank | MG nest | ATGM post | Howitzer pit | Gun fort | Vulcan | Base building | Frigate | Battleship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Harrier** | 75 (75) | 42 (42) | 45 (48) | 45 (45) | 45 (45) | 12 (14) |  | 45 (45) | 40 (42) | 18 (19) |
| **Mi-2 Hoplite** | 15 (17) | 8 (9) | 28 (28) | 28 (31) | 28 (31) |  | 8 (9) | 25 (28) | 10 (11) | 5 (8) |

## Who has no column

These take as much as somebody of the same build, in proportion to their health bars: Ambulance like Scout car, Repair truck like Truck, Minelayer like APC, Big missile like Rocket truck (times 1.35 under direct fire), DANA like Howitzer, TOS-1 like Tank (times 0.7 under direct fire), Bergepanzer like Tank, Mobile HQ like Heavy tank, Harrier like Gunship, Mi-2 Hoplite like Gunship, SAM site like ATGM post, Missile defence like ATGM post, Border tower like MG nest, Fortress battery like Gun fort, Ikv 91 like IFV, NM-116 like IFV, ItPsv SU-57 like AA tank, Leopard 1 like Tank, Coast gun like Gun fort.

## From the air

How many % of one target are gone after one flight that nobody disturbs. In brackets: measured in the game.

| Plane | Riflemen | Rocket team | Truck | IFV | AA tank | Howitzer | Tank | Heavy tank | MG nest | ATGM post | Vulcan | Gun fort | SAM site | Base building | Frigate | Battleship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Attack plane** | 62 (59) | 85 (100) | 100 (100) | 100 (100) | 60 (60) | 100 (100) | 80 (80) | 50 (50) | 60 (60) | 60 (61) | 20 (20) | 18 (18) | 50 (51) | 45 (45) | 45 (45) | 20 (21) |
| **Bomber** | 90 (94) | 90 (89) | 100 (97) | 70 (70) | 90 (92) | 100 (100) | 50 (50) | 30 (30) | 100 (98) | 100 (98) | 50 (50) | 45 (45) | 100 (98) | 80 (82) | 40 (40) | 22 (22) |
| **Stealth bomber** | 70 (73) | 70 (73) | 100 (100) | 70 (73) | 75 (75) | 90 (93) | 45 (46) | 30 (26) | 100 (99) | 100 (99) |  | 55 (54) | 100 (100) | 75 (75) | 40 (40) | 22 (18) |

A fighter against other aircraft, also one flight. The stealth bomber is not seen by it.

| Plane | Gunship | Transport heli | Harrier | Mi-2 Hoplite | Attack plane | Bomber | Stealth bomber | Fighter |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| **Fighter** | 100 (96) | 100 (96) | 100 (100) | 100 (100) | 90 (87) | 100 (100) | 0 (0) | 60 (63) |

What crossing one air defence costs: a plane attacks something right beside it and flies home. How many % of the plane are gone, on average. Many come home without a scratch and some do not come home.

| Defence | Attack plane | Bomber | Stealth bomber |
| --- | --: | --: | --: |
| **AA team** | 35 (33) | 45 (44) | 20 (21) |
| **AA tank** | 75 (75) | 85 (85) | 30 (30) |
| **SAM site** | 70 (70) | 90 (90) | 50 (50) |
| **Vulcan** | 60 (58) | 70 (70) |  |
| **Gun fort** | 12 (12) | 12 (8) | 6 (8) |
| **MG nest** | 12 (12) | 12 (15) | 6 (8) |
| **Border tower** | 12 (12) | 12 (12) | 6 (10) |
| **ItPsv SU-57** | 60 (59) | 72 (72) | 26 (27) |
| **Coast gun** | 12 (13) | 12 (14) | 6 (10) |
| **Missile boat** | 25 (22) | 30 (31) | 12 (15) |
| **Frigate** | 60 (57) | 70 (72) | 40 (41) |
| **Battleship** | 60 (57) | 70 (71) | 40 (41) |

## Compared with other games

In Company of Heroes 2 equal squads take about 31 seconds with both shooting, medium tanks 22 to 40, a weaker tank against a stronger one 39 to 58, heavy tanks 46 to 81, and an anti-tank gun needs four shots for a medium tank ([squads](https://www.coh2.org/topic/5678/title/post/57604), [tanks](https://www.coh2.org/topic/16753/title/post/147962), [guns](https://www.coh2.org/topic/20315/title/post/181126)). In Command & Conquer Generals, worked out from its data files, equal squads take 11 seconds and tanks 14.

## What cover and direction are worth

How many times longer the target lasts than in the table above. In brackets: measured in the game.

| Target | Bullets, light cannon | Tank guns, missiles | Howitzers, mortars | Flames |
| --- | --: | --: | --: | --: |
| Soldiers in a wood | 1.9 (2.2) | 1.7 (1.9) | 1.3 (1.2) | 1 (0.9) |
| Soldiers behind sandbags | 1.9 (2.0) | 1.7 (1.7) | 1.3 (1.3) | 1 (1.2) |
| Soldiers dug in | 2.4 (2.5) | 2 (2.3) | 1.5 (1.6) | 1.2 (1.3) |
| Soldiers in a trench | 2.9 (3.2) | 2.3 (2.7) | 1.6 (1.8) | 1 (1.0) |
| Soldiers in a house | 3 (3.1) | 1.7 (1.8) | 1.7 (1.7) | 0.6 (0.6) |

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
| Tank | Tank | from the front | 3 % | 9 % | 15 |
| Tank | Tank | dug in | 0 % | 36 % | 15 |
| Tank | Tank | in a tank position | 0 % | 54 % | 15 |
| Tank | Tank | from behind | 56 % | 0 % | 7 |
| Heavy tank | Heavy tank | from the front | 7 % | 7 % | 20 |
| Heavy tank | Heavy tank | dug in | 0 % | 37 % | 20 |
| MG team | Riflemen | in the open | 86 % | 0 % | 7 |
| Riflemen | MG team | in the open | 0 % | 91 % | 7 |
| Riflemen | MG team | dug in | 0 % | 99 % | 8 |
| MG team | IFV | from the front | 0 % | 97 % | 12 |
| MG team | APC | from the front | 0 % | 75 % | 17 |
| MG team | Tank | from the front | 0 % | 94 % | 46 |
| Tank | Rocket team | in the open | 35 % | 0 % | 20 |
| Tank | Rocket team | dug in | 3 % | 31 % | 31 |
| Tank | Rocket team | in a trench | 14 % | 15 % | 26 |
| Tank | Rocket team | in a house | 0 % | 70 % | 8 |
| Rocket team | Tank | from behind | 0 % | 7 % | 9 |
| Rocket team | Tank | dug in | 0 % | 70 % | 15 |
| Riflemen | Rocket team | in the open | 77 % | 0 % | 13 |
| Rocket team | IFV | from the front | 0 % | 67 % | 9 |
| Tank | IFV | from the front | 40 % | 0 % | 11 |
| IFV | Tank | dug in | 0 % | 68 % | 10 |
| IFV | Riflemen | in the open | 99 % | 0 % | 12 |
| Tank destroyer | Tank | from the front | 8 % | 15 % | 11 |
| Tank | Tank destroyer | from the front | 29 % | 0 % | 10 |
| IFV | APC | from the front | 86 % | 0 % | 13 |
| Scout car | IFV | from the front | 0 % | 91 % | 8 |
| IFV | IFV | dug in | 0 % | 30 % | 17 |
| Tank | IFV | dug in | 21 % | 0 % | 18 |
| Tank destroyer | Tank destroyer | dug in | 0 % | 45 % | 6 |
| Tank | Tank destroyer | dug in | 0 % | 16 % | 12 |
| Riflemen | MG nest | from the front | 0 % | 100 % | 9 |
| Tank | MG nest | from the front | 92 % | 0 % | 35 |
| Tank | ATGM post | from the front | 0 % | 72 % | 13 |
| Mortars | MG nest | from the front | 100 % | 0 % | 50 |
| Rocket team | MG nest | from the front | 0 % | 98 % | 5 |
| Heavy tank | ATGM post | from the front | 13 % | 0 % | 24 |
| Frigate | Submarine | from the front | 54 % | 0 % | 13 |
| Submarine | Frigate | from the front | 0 % | 49 % | 16 |
| Submarine | Battleship | from the front | 28 % | 1 % | 25 |
| Battleship | Frigate | from the front | 100 % | 0 % | 27 |
| Frigate | Missile boat | from the front | 86 % | 0 % | 10 |
| Frigate | Frigate | from the front | 3 % | 3 % | 34 |
| Frigate | ATGM post | from the front | 41 % | 0 % | 27 |
| Frigate | Gun fort | from the front | 0 % | 54 % | 39 |
| Frigate | Vulcan | from the front | 0 % | 70 % | 24 |
| Battleship | Gun fort | from the front | 100 % | 0 % | 45 |
| Tank | Frigate | from the front | 0 % | 34 % | 40 |
| Tank destroyer | Missile boat | from the front | 57 % | 0 % | 13 |
| Tank | RHIB | from the front | 100 % | 0 % | 7 |
| Riflemen | RHIB | from the front | 0 % | 69 % | 21 |
| Tank | Border tower | from the front | 94 % | 0 % | 34 |
| Riflemen | Border tower | from the front | 0 % | 100 % | 7 |
| Riflemen | Fortress battery | from the front | 0 % | 100 % | 29 |
| Tank | Fortress battery | from the front | 0 % | 41 % | 85 |
| Heavy tank | Fortress battery | from the front | 15 % | 0 % | 108 |
| Bergepanzer | Riflemen | in the open | 99 % | 0 % | 21 |
| Ikv 91 | Tank | from the front | 0 % | 51 % | 9 |
| NM-116 | Tank | from the front | 0 % | 50 % | 11 |
| Leopard 1 | Tank | from the front | 0 % | 16 % | 11 |
| Ikv 91 | IFV | from the front | 9 % | 0 % | 12 |
| NM-116 | Riflemen | in the open | 97 % | 0 % | 30 |
| ItPsv SU-57 | APC | from the front | 73 % | 0 % | 16 |
| ItPsv SU-57 | Gunship | from the front | 42 % | 0 % | 6 |
| Tank | Coast gun | from the front | 0 % | 91 % | 12 |
| Riflemen | Coast gun | from the front | 0 % | 100 % | 10 |
| Frigate | Coast gun | from the front | 0 % | 60 % | 31 |
| Gunship | Tank | from the front | 87 % | 0 % | 10 |
| Gunship | AA tank | from the front | 0 % | 59 % | 4 |
| AA team | Gunship | from the front | 0 % | 58 % | 12 |
| Harrier | AA tank | from the front | 0 % | 53 % | 4 |
| Harrier | Riflemen | in the open | 89 % | 0 % | 15 |
| Mi-2 Hoplite | Riflemen | in the open | 81 % | 0 % | 14 |
| Mi-2 Hoplite | AA tank | from the front | 0 % | 82 % | 2 |
| Mi-2 Hoplite | Tank | from the front | 0 % | 89 % | 17 |

## Where the North stands

Everything the North shares with the other two, fighting the same opponents. 1 is the middle between NATO and USSR, 1.2 is a fifth better. Written as NATO / USSR / North. What only the North has stands in the tables above, next to everybody else. Its AA tank and its gunship carry missiles and no gun: they are cheaper, they do what they are bought for, and nothing else.

|  | Strikes | Lasts | Costs | Worth for the money |
| --- | --: | --: | --: | --: |
| Riflemen | 0.93 / 1.08 / 0.99 | 0.94 / 1.06 / 1.03 | 1.19 / 0.84 / 1.01 | 0.79 / 1.27 / 1.00 |
| MG team | 1.04 / 0.96 / 0.96 | 1.00 / 1.00 / 1.00 | 1.07 / 0.94 / 1.02 | 0.95 / 1.05 / 0.97 |
| Rocket team | 0.99 / 1.01 / 1.20 | 1.00 / 1.00 / 1.00 | 1.08 / 0.93 / 1.03 | 0.93 / 1.08 / 1.06 |
| Mortars | 1.01 / 0.99 / 1.02 | 1.00 / 1.00 / 1.00 | 1.05 / 0.95 / 1.00 | 0.96 / 1.05 / 1.01 |
| Rangers | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 |
| Scout car | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 |
| APC | 1.00 / 1.00 / 1.00 | 1.08 / 0.93 / 0.90 | 1.06 / 0.94 / 0.94 | 0.97 / 1.03 / 1.01 |
| IFV | 1.00 / 1.00 / 1.00 | 1.10 / 0.91 / 1.00 | 1.07 / 0.93 / 0.99 | 0.98 / 1.02 / 1.01 |
| AA tank | 1.00 / 1.00 / 0.45 | 1.00 / 1.00 / 1.00 | 1.07 / 0.94 / 0.90 | 0.94 / 1.07 / 0.75 |
| Tank destroyer | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 | 1.10 / 0.91 / 1.00 | 0.91 / 1.10 / 1.00 |
| Tank | 0.95 / 1.05 / 0.97 | 1.02 / 0.98 / 1.13 | 1.19 / 0.84 / 1.00 | 0.83 / 1.21 / 1.04 |
| Heavy tank | 1.17 / 0.86 / 0.92 | 1.02 / 0.98 / 1.01 | 1.12 / 0.89 / 0.99 | 0.98 / 1.02 / 0.98 |
| Howitzer | 1.03 / 0.97 / 1.08 | 0.89 / 1.12 / 0.89 | 1.12 / 0.89 / 1.04 | 0.85 / 1.17 / 0.94 |
| Rocket truck | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.01 | 1.41 / 0.71 / 1.06 | 0.71 / 1.41 / 0.95 |
| AA team | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 | 1.00 / 1.00 / 1.00 |
| Gunship | 1.06 / 0.95 / 0.17 | 0.91 / 1.10 / 0.86 | 1.00 / 1.00 / 0.76 | 0.98 / 1.02 / 0.50 |

## Is the better unit worth it?

What each has left for the same money, in % of the money, minus is what the enemy has left. The better one has to do more for its price than the plain one, because it usually needs another building first. It keeps a weak spot: somebody who beats it for less.

**Heavy tank instead of Tank**: when they meet each other for the same money, 27 % of the Heavy tank side is left

| Against | Riflemen | MG team | Rocket team | Flame team | Scout car | APC | IFV | Tank destroyer | Tank | Gunship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Tank | 93 | 78 | -55 | 69 | 99 | 98 | 20 | -39 | 0 | -74 |
| **Heavy tank** | 95 | 91 | -49 | 81 | 99 | 98 | 49 | -48 | 27 | -81 |

**Rangers instead of Riflemen**: when they meet each other for the same money, 71 % of the Rangers side is left

| Against | Riflemen | MG team | Rocket team | Flame team | Scout car | APC | IFV | Tank destroyer | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Riflemen | 1 | -79 | 86 | -11 | -61 | -80 | -93 | 95 | -93 | -93 |
| **Rangers** | 71 | 18 | 97 | 90 | -73 | -86 | -91 | 91 | -78 | -88 |

**APC instead of Scout car**: when they meet each other for the same money, 46 % of the APC side is left

| Against | Riflemen | MG team | Rocket team | Flame team | APC | IFV | Tank destroyer | Tank | Heavy tank | Gunship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Scout car | 62 | 41 | 35 | 52 | -47 | -78 | -66 | -98 | -98 | 48 |
| **APC** | 81 | 73 | 36 | 67 | 1 | -59 | -71 | -98 | -98 | 62 |

**IFV instead of APC**: when they meet each other for the same money, 59 % of the IFV side is left

| Against | Riflemen | MG team | Rocket team | Flame team | Scout car | APC | Tank destroyer | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| APC | 81 | 73 | 36 | 67 | 46 | 1 | -71 | -98 | -98 |
| **IFV** | 94 | 82 | 20 | 77 | 78 | 59 | -39 | -11 | -46 |

**Battleship instead of Frigate**: when they meet each other for the same money, 46 % of the Battleship side is left

| Against | Missile boat | Frigate | Gunship |
| --- | --: | --: | --: |
| Frigate | 54 | -2 | 24 |
| **Battleship** | 64 | 46 | 64 |

**Frigate instead of Missile boat**: when they meet each other for the same money, 54 % of the Frigate side is left

| Against | Missile boat | Frigate | Submarine |
| --- | --: | --: | --: |
| Missile boat | -1 | -53 | -43 |
| **Frigate** | 54 | -2 | 52 |

**Vulcan instead of MG nest**

| Against | Riflemen | MG team | Rocket team | Flame team | Rangers | APC | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| MG nest | 100 | 100 | 99 | 100 | 99 | 93 | 65 | -77 | -91 |
| **Vulcan** | 97 | 96 | 79 | 87 | 96 | 90 | 66 | 55 | 47 |

**Gun fort instead of MG nest**

| Against | Riflemen | MG team | Rocket team | Flame team | Rangers | APC | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| MG nest | 100 | 100 | 99 | 100 | 99 | 93 | 65 | -77 | -91 |
| **Gun fort** | 97 | 96 | 72 | 79 | 97 | 92 | 76 | 62 | 53 |

**Vulcan instead of ATGM post**

| Against | Riflemen | MG team | Rocket team | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: |
| ATGM post | -16 | -57 | -86 | 78 | 79 | 69 |
| **Vulcan** | 97 | 96 | 79 | 66 | 55 | 47 |

**Gun fort instead of ATGM post**

| Against | Riflemen | MG team | Rocket team | IFV | Tank | Heavy tank |
| --- | --: | --: | --: | --: | --: | --: |
| ATGM post | -16 | -57 | -86 | 78 | 79 | 69 |
| **Gun fort** | 97 | 96 | 72 | 76 | 62 | 53 |

## The same money

The same money on each side, between 7000 and 14000 credits in whole units, walking at each other in the open. What the unit on the left keeps minus what the one on top keeps, in % of the money: 100 is a win without a scratch.

|  | Riflemen | MG team | Rocket team | Flame team | Rangers | Scout car | APC | IFV | Tank destroyer | Tank | Heavy tank | Gunship |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **Riflemen** |  | -79 | 86 | -11 | -66 | -61 | -80 | -93 | 95 | -93 | -93 | 9 |
| **MG team** | 79 |  | 96 | 82 | -15 | -40 | -72 | -81 | 96 | -77 | -89 | 69 |
| **Rocket team** | -86 | -95 |  | -80 | -97 | -35 | -34 | -16 | 92 | 53 | 46 | -93 |
| **Flame team** | 11 | -80 | 81 |  | -88 | -51 | -68 | -77 | 86 | -68 | -81 | -99 |
| **Rangers** | 71 | 18 | 97 | 90 |  | -73 | -86 | -91 | 91 | -78 | -88 | -96 |
| **Scout car** | 62 | 41 | 35 | 52 | 74 |  | -47 | -78 | -66 | -98 | -98 | 48 |
| **APC** | 81 | 73 | 36 | 67 | 86 | 46 |  | -59 | -71 | -98 | -98 | 62 |
| **IFV** | 94 | 82 | 20 | 77 | 92 | 78 | 59 |  | -39 | -11 | -46 | 27 |
| **Tank destroyer** | -94 | -95 | -91 | -84 | -89 | 67 | 69 | 34 |  | 40 | 46 | -100 |
| **Tank** | 93 | 78 | -55 | 69 | 80 | 99 | 98 | 20 | -39 |  | -21 | -74 |
| **Heavy tank** | 95 | 91 | -49 | 81 | 89 | 99 | 98 | 49 | -48 | 27 |  | -81 |
| **Gunship** | -10 | -68 | 98 | 100 | 93 | -48 | -62 | -26 | 100 | 75 | 83 |  |
