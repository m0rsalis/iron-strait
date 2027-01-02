# Iron Strait 1985

A real-time strategy game that runs in the browser. On 2 August 1985 a ferry left Denmark for East Germany fifty minutes late and met a minesweeper in the fog. It is now 24 October, day 47 of the war, and NATO, the Warsaw Pact and a Nordic alliance that had enough of both are fighting over cold islands, wet forests, an oasis and one very unlucky city.

**[Play it at ironstrait.m0rsalis.com](https://ironstrait.m0rsalis.com/)**. It works best on a computer with a decent graphics chip.

![A base under attack, with the game's interface](docs/base.jpg)

## The war

The Iron Strait is the way out of the Baltic, between Denmark and Germany. Both sides mined it in August, and the pilots who had to mark the wrecks on the chart gave it the name. The Soviet Baltic Fleet wants to get out. NATO would prefer it to stay. Since then the front has spread from the north of Norway to the Egyptian desert, and nobody has used a nuclear weapon. Ten days ago Sweden, Finland, Norway and Denmark put their armies under one command, and it shoots at whoever comes too close.

The whole story is in [docs/story.md](docs/story.md), with the front line and what the twelve armies think of each other.

## About the game

You build a base, send out the supply trucks, raise an army and break the other command, as in the classic base-building strategy games. The view from above is fixed, as it was in those. Everything is drawn in 3D, with weather, mud, smoke and moving water.

You command infantry squads, tanks, helicopters, planes and ships. You can dig trenches, put up walls and barbed wire, occupy houses and flatten whatever is in the way.

There are thirty-four maps, for two to eight players. They include:

- Varnholm, a farming island at the mouth of the Strait, once in drizzle and once in the sun
- Severny Mys, an arctic cape with a radar that finds every convoy
- Hudson Point, a high-rise city in New York harbour, where a landing planned for two days is in its fourth week
- The Skerries, a group of islands where every base needs a navy
- Ravnsøy, a Norwegian island with six headlands and a bay between every two, for six
- Valdemar Bay, where eight bases share one shore and want the island in the middle
- Altmark, a river valley at night, lit by headlights and burning wrecks
- Bir Tamar, a desert with high dunes and one oasis, where six can play
- Ain Zaghra, a caravan town in the same desert with a spring on either side, for four
- Rothenfurt, Hexenklippen and Qaret Salma, three smaller maps for two: a bridge with two fords, a moor between crags, and two desert wells
- Donauried, open meadows on both banks of the Danube, for six
- Solling, eight bases in rainy hills and woods around one small town
- Wildenjoch and Val Brenada, a pass and a river valley in the Alps between walls of rock
- Kurudere, a gorge in eastern Turkey with one old bridge across it
- Demirhan, a high plain with a caravan inn in the middle, where eight can play
- Kilometre 41, a railway halt among summer houses and birch woods outside Moscow, for six
- Kranichau, an oil refinery in the evening with its flares alight, for four
- Falkenried, an air base where six fight over one long runway
- Schwarzgrube, an opencast coal mine with four ramps down to the excavators
- Block Nine, a power station outside Moscow with four cooling towers, for two
- Dreitannen and Akkaya, for two against two: allies camp side by side behind one wall of rock with three gates, or on one table of rock with three ramps
- Chornaya Lamba, a bog in Karelia for two against two: infantry walks across it anywhere, vehicles keep to the causeways
- Kaldahraun, a lava field in Iceland for three against three: infantry climbs over the lava, tanks take three narrow roads or go round on the black sand
- Krasny Val, a snowed-in Moscow district with five bridges and rows of panel flats, for eight

Play against the computer, or against and alongside friends, with computer players in the empty seats. On every map the day turns to night and back during a match, and showers, snow and thunder come and go. You can switch that off in the settings.

Each side has four armies, with their own flags and paint and one thing that only they can build:

| NATO | | Warsaw Pact | | Nordic alliance | |
| --- | --- | --- | --- | --- | --- |
| United States | F-117 stealth bomber | Soviet Union | TOS-1 fire rockets | Sweden | Ikv 91 light tank |
| Great Britain | Harrier jump jet | Czechoslovakia | DANA wheeled howitzer | Finland | ItPsv SU-57 flak tank |
| West Germany | Bergepanzer recovery tank | East Germany | Border watchtower | Norway | NM-116 tank hunter |
| France | Fortress battery | Poland | Mi-2 armed helicopter | Denmark | Leopard 1A3 tank |

NATO has fewer and better units, and it sees and shoots further. The Pact has many cheap ones that arrive sooner. The Nordic alliance stands between the two in strength and price and is the quickest: its guns fire and leave at once, its planes are ready again in half the time, and the Home Guard appears where it is called.

| | |
| --- | --- |
| ![Paratroopers land in a Soviet base beside the sea](docs/coast.jpg) | ![Burning streets in a high-rise city at dusk](docs/city.jpg) |
| Paratroopers land in a base by the sea | Street fighting in Hudson Point at dusk |
| ![A burning column of vehicles in the snow outside a base](docs/winter.jpg) | ![Infantry squads fight over a village crossroads](docs/village.jpg) |
| An attack stopped in the snow at Severny Mys | Infantry squads fight over a village |

All pictures are taken in the game.

## Run it locally

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/m0rsalis/iron-strait.git
cd iron-strait
npm install
npm run build
node tools/serve.mjs
```

The game opens in your browser. Keep the terminal open while you play. On a Mac you can also double-click `Play.command`, which does all of this for you.

To let friends on the same network join, start it with `node tools/serve.mjs --lan` and choose Multiplayer.

If you want to change the game, `npm run dev` starts it with live reload and `npm test` runs the tests. [deploy/README.md](deploy/README.md) explains how to put it on a public server.

Who beats whom, how fast, and what cover is worth is decided in one table, `tools/balance/targets.mjs`. Balance changes start there. [docs/BALANCE.md](docs/BALANCE.md) shows the table with what the game really does, and says which commands to run. `test/matrix.test.mjs` fails when the two drift apart.

## Credits

This is a hobby project and not for sale. Many of the models, textures and sounds were made by other people. They are listed, with their sources, in [CREDITS.md](CREDITS.md).
