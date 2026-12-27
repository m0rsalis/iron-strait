# Iron Strait 1985

A real-time strategy game that runs in the browser. It is autumn 1985, and NATO and Soviet forces are fighting over cold islands, wet forests and one very unlucky city.

**[Play it at ironstrait.m0rsalis.com](https://ironstrait.m0rsalis.com/)**. It works best on a computer with a decent graphics chip.

![A base under attack, with the game's interface](docs/base.jpg)

## About the game

Iron Strait is made in the spirit of the classic base-building strategy games: build a base, send out the supply trucks, raise an army and break the other side. It keeps their fixed view from above and draws everything in 3D, with weather, mud, smoke and moving water.

You command infantry squads, tanks, helicopters, planes and ships. You can dig trenches, put up walls and barbed wire, occupy houses and flatten whatever is in the way. There are twelve maps, from pine forests and an arctic cape to a high-rise city, a group of islands where every base needs a navy, a river valley at night, lit by headlights and burning wrecks, and a desert with high dunes and an oasis where six can play. Play against the computer, or against and alongside friends, with computer players in the empty seats. On every map the day turns to night and back during a match, and showers, snow and thunder come and go. You can switch that off in the settings.

Each side has four armies, with their own flags and paint and one thing that only they can build:

| NATO | | Warsaw Pact | |
| --- | --- | --- | --- |
| United States | F-117 stealth bomber | Soviet Union | TOS-1 fire rockets |
| Great Britain | Harrier jump jet | Czechoslovakia | DANA wheeled howitzer |
| West Germany | Bergepanzer recovery tank | East Germany | Border watchtower |
| France | Fortress battery | Poland | Mi-2 armed helicopter |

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

## Credits

This is a hobby project and not for sale. Many of the models, textures and sounds were made by other people. They are listed, with their sources, in [CREDITS.md](CREDITS.md).
