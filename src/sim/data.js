// Static game data. Distances in metres, times in seconds. No rendering code in src/sim.
import { unitSheet, bldSheet, whole } from './sheets.js';
export const CELL = 4;
export const DT = 0.05;

// Damage multiplier per warhead against each armour class.
export const WARHEAD = {
  bullet: { inf: 1, light: .2, heavy: .02, air: .3, bldg: .03, ship: .04 },
  hmg:    { inf: 1, light: .5, heavy: .03, air: .7, bldg: .12, ship: .1 },
  flak:   { inf: .42, light: .3, heavy: .12, air: .75, bldg: .25, ship: .25 },
  auto:   { inf: 1.4, light: 1.3, heavy: .35, air: .7, bldg: .7, ship: .4 },
  ap:     { inf: .45, light: 3.2, heavy: 2.3, air: 0, bldg: 1.5, ship: .75 },
  heat:   { inf: .06, light: 1.8, heavy: 2.2, air: .8, bldg: 1.1, ship: .8 },
  he:     { inf: .8, light: 1.1, heavy: .7, air: 0, bldg: 1.8, ship: .6 },
  rocket: { inf: .8, light: 1.15, heavy: .7, air: 0, bldg: 1.9, ship: .7 },
  sam:    { inf: 0, light: 0, heavy: 0, air: 1, bldg: 0, ship: 0 },
  demo:   { inf: 1.9, light: 1.9, heavy: 1.9, air: 0, bldg: 1, ship: 1 },
  fire:   { inf: 1.25, light: .6, heavy: .25, air: 0, bldg: 1.3, ship: .3 },
  mine:   { inf: 1, light: 1.7, heavy: 1.4, air: 0, bldg: 0, ship: .2 },
  gau:    { inf: .9, light: 1, heavy: .8, air: .4, bldg: .8, ship: .5 },
  naval:  { inf: 1, light: 1, heavy: .8, air: 0, bldg: 1.6, ship: 1 },
  torp:   { inf: 0, light: 0, heavy: 0, air: 0, bldg: 1.2, ship: 1.3 },
  depth:  { inf: 0, light: 0, heavy: 0, air: 0, bldg: 0, ship: 1 },
};

// p: hitscan | shell | missile | arc | torp | bomb.   g/a: can hit ground / air.   n: ships only (and shipyards).   u: reaches a submarine under water
// sup: seconds that infantry near the target is pinned down (slower, fires less).   fire: the ground burns afterwards, [radius, seconds, damage per second]
const W = (o) => ({ g: 1, a: 0, burst: 1, gap: .12, spread: 0, splash: 0, min: 0, ...o });
export const WEAPONS = {
  rifle:  W({ p: 'hitscan', wh: 'bullet', dmg: 6, cd: 1.5, burst: 2, range: 24, snd: 'rifle', a: 1 }),
  mg:     W({ p: 'hitscan', wh: 'hmg', dmg: 9, cd: .9, burst: 4, gap: .09, range: 26, snd: 'mg', a: 1 }),
  coax:   W({ p: 'hitscan', wh: 'bullet', dmg: 6, cd: 1.3, burst: 5, gap: .09, range: 25, snd: 'mg', a: 0, sup: 1.2 }),
  sniper: W({ p: 'hitscan', wh: 'bullet', dmg: 180, cd: 4.8, range: 40, snd: 'sniper' }),
  at:     W({ p: 'missile', wh: 'heat', dmg: 84, cd: 6.4, range: 30, speed: 45, snd: 'launch', prio: 'veh', hard: 1 }),
  // what the crews of launchers and mortars carry besides. soft: for soldiers only, and only when there is nothing for the real weapon to do
  carbine: W({ p: 'hitscan', wh: 'bullet', dmg: 5, cd: 2.2, burst: 2, range: 23, snd: 'rifle', soft: 1 }),
  manpad: W({ p: 'missile', wh: 'sam', dmg: 95, cd: 3, range: 46, speed: 70, g: 0, a: 1, snd: 'launch' }),
  auto:   W({ p: 'hitscan', wh: 'auto', dmg: 18, cd: 1.15, burst: 3, gap: .13, range: 31, snd: 'auto', a: 1, sup: 1.2 }),
  atgm:   W({ p: 'missile', wh: 'heat', dmg: 170, cd: 9, range: 32, speed: 45, snd: 'launch', prio: 'veh' }),
  gun:    W({ p: 'shell', wh: 'ap', dmg: 125, cd: 3.6, range: 31, speed: 160, splash: 3, snd: 'cannon', prio: 'veh' }),
  gunS:   W({ p: 'shell', wh: 'ap', dmg: 120, cd: 3.7, range: 30, speed: 160, splash: 3, snd: 'cannon', prio: 'veh' }),
  flak:   W({ p: 'hitscan', wh: 'flak', dmg: 16, cd: .55, burst: 4, gap: .05, range: 42, a: 1, snd: 'flak', prio: 'air' }),
  how:    W({ p: 'arc', wh: 'he', dmg: 215, cd: 9, range: 140, min: 18, speed: 78, splash: 7.5, spread: 3.2, snd: 'howitzer', prio: 'bldg' }),
  mlrs:   W({ p: 'arc', wh: 'rocket', dmg: 105, cd: 44, burst: 10, gap: .22, range: 150, min: 24, speed: 55, splash: 5.5, spread: 7, snd: 'rocket', prio: 'bldg' }),
  heli:   W({ p: 'missile', wh: 'heat', dmg: 100, cd: 3.5, use: 2, burst: 2, gap: .25, range: 32, speed: 55, snd: 'launch', prio: 'veh' }),
  hmg:    W({ p: 'hitscan', wh: 'bullet', dmg: 9.4, cd: 1.6, burst: 9, gap: .075, range: 29, snd: 'mg', a: 1, sup: 2 }),
  mortar: W({ p: 'arc', wh: 'he', dmg: 118, cd: 5.2, range: 70, min: 14, speed: 40, splash: 5.4, spread: 3, snd: 'mortar' }),
  flame:  W({ p: 'shell', wh: 'fire', dmg: 75, cd: 5.2, range: 23, speed: 55, splash: 4.6, snd: 'launch', fire: [4.4, 7, 19] }),
  tow:    W({ p: 'missile', wh: 'heat', dmg: 330, cd: 5.5, range: 46, speed: 52, snd: 'launch', prio: 'veh' }),
  gunH:   W({ p: 'shell', wh: 'ap', dmg: 190, cd: 3.9, range: 33, speed: 170, splash: 3.2, snd: 'cannon', prio: 'veh' }),
  howP:   W({ p: 'arc', wh: 'he', dmg: 212, cd: 7.5, range: 130, min: 22, speed: 84, splash: 8, spread: 3.4, snd: 'howitzer' }),
  bunker: W({ p: 'hitscan', wh: 'hmg', dmg: 15, cd: .75, burst: 5, gap: .08, range: 50, snd: 'mg', a: 1 }),
  atEmp:  W({ p: 'missile', wh: 'heat', dmg: 200, cd: 3.4, range: 64, speed: 80, snd: 'launch', prio: 'veh' }),
  vulcan: W({ p: 'hitscan', wh: 'auto', dmg: 13, cd: .62, burst: 6, gap: .05, range: 58, a: 1, snd: 'flak', sup: 1.5 }),
  towF:   W({ p: 'missile', wh: 'heat', dmg: 290, cd: 5.2, range: 66, speed: 70, snd: 'launch', prio: 'veh' }),
  gunF:   W({ p: 'shell', wh: 'ap', dmg: 240, cd: 4.6, range: 68, speed: 170, splash: 5, snd: 'cannon', prio: 'veh' }),
  mgF:    W({ p: 'hitscan', wh: 'hmg', dmg: 18, cd: .8, burst: 6, gap: .08, range: 52, snd: 'mg', a: 1, sup: 2 }),
  // what only one army has (NATIONS)
  sneb:   W({ p: 'shell', wh: 'rocket', dmg: 42, cd: 2.6, burst: 6, gap: .09, range: 30, speed: 85, splash: 3.2, spread: 2.4, snd: 'rocket' }),
  how3:   W({ p: 'arc', wh: 'he', dmg: 180, cd: 20, burst: 3, gap: .95, range: 136, min: 20, speed: 78, splash: 6.3, spread: 3.6, snd: 'howitzer', prio: 'bldg' }),
  tos:    W({ p: 'arc', wh: 'fire', dmg: 95, cd: 46, burst: 12, gap: .17, range: 64, min: 15, speed: 40, splash: 6, spread: 6, snd: 'rocket', prio: 'bldg', fire: [4.6, 8, 15] }),
  lgb:    W({ p: 'bomb', wh: 'demo', dmg: 620, cd: 9, burst: 2, gap: .13, range: 14, splash: 7, snd: 'howitzer', prio: 'bldg' }),
  roof:   W({ p: 'hitscan', wh: 'hmg', dmg: 6, cd: 1.0, burst: 4, gap: .1, range: 26, snd: 'mg', a: 1 }), // on top of a tank, see topgun.js
  mgT:    W({ p: 'hitscan', wh: 'hmg', dmg: 22, cd: .85, burst: 5, gap: .08, range: 48, snd: 'mg', a: 1 }),
  fort:   W({ p: 'arc', wh: 'he', dmg: 221, cd: 7, burst: 2, gap: .4, range: 134, min: 20, speed: 84, splash: 6.8, spread: 3.2, snd: 'howitzer' }),
  // the Nordic countries. cg: the other round of the Carl Gustaf, for men and the houses they sit in (soft 2). The howitzer empties a magazine in one go and then loads for a long time
  cg:     W({ p: 'shell', wh: 'he', dmg: 46, cd: 6, range: 27, speed: 90, splash: 3.2, snd: 'launch', soft: 2 }),
  rbs:    W({ p: 'missile', wh: 'sam', dmg: 125, cd: 1.4, range: 70, speed: 95, g: 0, a: 1, snd: 'launch', prio: 'air' }),
  howB:   W({ p: 'arc', wh: 'he', dmg: 172, cd: 32, burst: 5, gap: 1.15, range: 140, min: 18, speed: 78, splash: 7.2, spread: 3.2, snd: 'howitzer', prio: 'bldg' }),
  gun90:  W({ p: 'shell', wh: 'ap', dmg: 112, cd: 3.9, range: 31, speed: 150, splash: 2.6, snd: 'cannon', prio: 'veh' }),
  gunL:   W({ p: 'shell', wh: 'ap', dmg: 128, cd: 3.4, range: 32, speed: 165, splash: 3, snd: 'cannon', prio: 'veh' }),
  twin57: W({ p: 'hitscan', wh: 'auto', dmg: 27, cd: 1.5, burst: 4, gap: .14, range: 43, a: 1, snd: 'flak', prio: 'air' }),
  gunE:   W({ p: 'shell', wh: 'ap', dmg: 150, cd: 9.5, burst: 4, gap: .75, range: 66, speed: 170, splash: 5, snd: 'cannon', prio: 'veh' }),
  // aircraft
  aam:    W({ p: 'missile', wh: 'sam', dmg: 165, cd: 2.6, range: 62, speed: 135, sharp: .55, g: 0, a: 1, snd: 'launch' }),
  gau:    W({ p: 'hitscan', wh: 'gau', dmg: 36, cd: 1.1, burst: 14, gap: .045, range: 48, snd: 'flak', prio: 'veh' }),
  agm:    W({ p: 'missile', wh: 'heat', dmg: 140, cd: 2.4, range: 60, speed: 75, splash: 3, snd: 'launch', prio: 'veh' }),
  // the hovering jet: a light missile for vehicles and buildings, and a cannon for everything else. use: how much of the ammunition one shot takes; hard: never at soldiers
  as30:   W({ p: 'missile', wh: 'heat', dmg: 85, cd: 5, range: 42, speed: 75, splash: 2, snd: 'launch', prio: 'veh', use: 2, hard: 1 }),
  aden:   W({ p: 'hitscan', wh: 'auto', dmg: 8, cd: 2, burst: 8, gap: .07, range: 42, snd: 'flak' }),
  // the gun under the nose of a gunship: nobody may walk across a field below it
  nose:   W({ p: 'hitscan', wh: 'auto', dmg: 9, cd: 1.7, burst: 6, gap: .07, range: 31, snd: 'auto', sup: 1.2 }),
  bomb:   W({ p: 'bomb', wh: 'demo', dmg: 300, cd: 9, burst: 8, gap: .13, range: 14, splash: 8, snd: 'howitzer', prio: 'bldg' }),
  // ships
  bofors: W({ p: 'hitscan', wh: 'auto', dmg: 19, cd: .95, burst: 4, gap: .1, range: 40, a: 1, snd: 'flak' }),
  gun30:  W({ p: 'hitscan', wh: 'auto', dmg: 15, cd: .95, burst: 3, gap: .11, range: 38, a: 1, snd: 'auto' }), // the light gun of a minesweeper
  ssm:    W({ p: 'missile', wh: 'naval', dmg: 200, cd: 9, range: 56, speed: 62, splash: 4, snd: 'launch' }),
  gun76:  W({ p: 'shell', wh: 'naval', dmg: 112, cd: 1.9, range: 56, speed: 150, splash: 3.2, snd: 'cannon' }), // no further than the guns on the coast answer
  samN:   W({ p: 'missile', wh: 'sam', dmg: 170, cd: 3, range: 72, speed: 100, g: 0, a: 1, snd: 'launch' }),
  asroc:  W({ p: 'arc', wh: 'depth', dmg: 280, cd: 4.4, burst: 2, gap: .3, range: 50, speed: 26, splash: 6, spread: 2, g: 0, u: 1, snd: 'mortar' }),
  navy:   W({ p: 'arc', wh: 'he', dmg: 260, cd: 7, burst: 3, gap: .55, range: 145, min: 20, speed: 96, splash: 7.5, spread: 4, snd: 'howitzer', prio: 'bldg' }),
  torp:   W({ p: 'torp', wh: 'torp', dmg: 450, cd: 7, burst: 2, gap: .7, range: 60, speed: 17, g: 0, n: 1, u: 1, snd: 'mortar' }),
  // ballistic: a truck's missile, and what brings one down. hit: how often an interceptor hits
  srbm:   W({ p: 'bal', wh: 'demo', dmg: 460, cd: 70, range: 300, min: 60, splash: 13, spread: 7, g: 1, snd: 'howitzer', prio: 'bldg' }),
  abm:    W({ p: 'missile', wh: 'sam', dmg: 0, cd: 14, range: 56, speed: 95, hit: .75, g: 0, snd: 'launch' }),
  sam:    W({ p: 'missile', wh: 'sam', dmg: 340, cd: 2.4, range: 92, speed: 100, g: 0, a: 1, snd: 'launch' }),
};

// cls: inf | veh | air.  loc: foot | wheel | track | air.  pull / stop: how fast a vehicle gathers and loses speed, m/s per second. A tank needs its time.
const U = (o) => ({ kind: 'u', sight: 56, r: 1.9, turn: 3, w: [], req: [], ...o });
export const UNITS = {
  rifle:  U({ cls: 'inf', loc: 'foot', armor: 'inf', squad: 8, hp: 225, cost: 95, speed: 4.6, r: .7, turn: 12, w: ['rifle'], garrison: 1, name: ['Rifle Squad', 'Motostrelki', 'Jäger Squad'], tip: 'Eight riflemen. They look for cover under fire, hold and storm houses, and dig in on B.' }),
  at:     U({ cls: 'inf', loc: 'foot', armor: 'inf', squad: 3, hp: 300, cost: 330, speed: 4.2, r: .7, turn: 12, w: ['at', 'carbine'], garrison: 1, name: ['Dragon Team', 'RPG Team', 'Carl Gustaf Team'], tip: 'Three anti-tank launchers. They have only a few rifles for enemy infantry.' }),
  aa:     U({ cls: 'inf', loc: 'foot', armor: 'inf', squad: 3, hp: 300, cost: 260, speed: 4.3, r: .7, turn: 12, w: ['manpad', 'carbine'], req: ['radar'], name: ['Stinger Team', 'Strela Team', 'RBS 70 Team'], tip: 'Three shoulder-fired anti-air launchers. They have only a few rifles for enemy infantry.' }),
  eng:    U({ cls: 'inf', loc: 'foot', armor: 'inf', hp: 280, cost: 500, speed: 4.8, r: .7, turn: 12, eng: 1, name: ['Engineer', 'Sapper', 'Pioneer'], tip: 'One man. Captures one building or oil pump, or repairs one of yours, and stays there.' }),
  mgun:   U({ cls: 'inf', loc: 'foot', armor: 'inf', squad: 3, hp: 400, cost: 265, speed: 4.1, r: .7, turn: 12, w: ['hmg'], garrison: 1, name: ['M60 Team', 'PKM Team', 'Ksp 58 Team'], tip: 'Three machine guns. Long bursts pin infantry down: they crawl and shoot less. Put the team in a house.' }),
  mortar: U({ cls: 'inf', loc: 'foot', armor: 'inf', squad: 2, hp: 310, cost: 520, speed: 3.7, r: .8, turn: 8, w: ['mortar', 'carbine'], still: 1, dep: [2.5, 2], sight: 60, req: ['factory'], name: ['81 mm Mortars', '82 mm Mortars', '81 mm Mortars'], tip: 'Two tubes that lob shells over woods and houses. They have to be set up first, which takes a moment: B, or leave them alone. Up close the crew has only rifles.' }),
  flame:  U({ cls: 'inf', loc: 'foot', armor: 'inf', squad: 3, hp: 340, cost: 370, speed: 4.4, r: .7, turn: 12, w: ['flame'], req: ['radar'], fac: [0, 1], name: ['M202 Team', 'Shmel Team'], tip: 'Three incendiary launchers. The ground keeps burning and houses offer no cover.' }),
  spec:   U({ cls: 'inf', loc: 'foot', armor: 'inf', squad: 4, hp: 700, cost: 360, speed: 5.2, r: .7, turn: 12, w: ['sniper'], sight: 72, goggles: 1, demo: 500, garrison: 1, heal: 2.5, req: ['tech'], name: ['Rangers', 'Spetsnaz', 'Coast Rangers'], tip: 'Four men with long-range rifles and night goggles. In the dark they see as far as by day and their shots give nothing away. Right-click a building to blow it up together.' }),
  truck:  U({ cls: 'veh', loc: 'wheel', armor: 'light', hp: 900, cost: 1000, speed: 10, pull: 4.5, stop: 11, r: 2.2, turn: 2.6, harv: 500, req: ['depot'], name: ['M35 Truck', 'ZIL-131 Truck', 'Scania Truck'], tip: 'Hauls supplies to a depot. Two at a time load at full speed, so spread them over several dumps.' }),
  jeep:   U({ cls: 'veh', carry: 3, loc: 'wheel', armor: 'light', hp: 640, cost: 750, speed: 13.5, pull: 9, stop: 16, r: 1.7, turn: 3.6, w: ['mg'], turret: 5, sight: 72, name: ['HMMWV Scout', 'BTR-80 Scout', 'C303 Scout'], tip: 'Fast scout with a heavy machine gun, and room for three soldiers.' }),
  apc:    U({ cls: 'veh', ride: 4, loc: 'track', armor: 'light', hp: 950, cost: 850, speed: 9.6, pull: 5, stop: 11, r: 2, turn: 2.5, w: ['mg'], turret: 4, carry: 8, name: ['M113', 'MT-LB', 'Bv 206'], tip: 'Carries eight soldiers inside and four on top. Right-click it to board, B or a double click to unload. Broken squads get new men beside it.' }),
  ifv:    U({ cls: 'veh', berm: 1, carry: 6, ride: 4, loc: 'track', armor: 'light', hp: 1200, cost: 1500, speed: 8, pull: 4.4, stop: 10, turn: 2.3, w: ['auto', 'atgm'], turret: 3.2, name: ['Marder', 'BMP-2', 'Pbv 302'], tip: 'Autocannon for soldiers, missiles for tanks. Room for six soldiers inside and four on top. Right-click it to board, B or a double click to unload. Empty, it digs in on B.' }),
  tank:   U({ cls: 'veh', berm: 1, ride: 8, loc: 'track', armor: 'heavy', hp: 2000, cost: 1900, speed: 6.2, pull: 3, stop: 8, r: 2.5, turn: 1.45, w: ['gun', 'coax'], top: 'roof', turret: 1.9, crush: 1, name: ['M1 Abrams', 'T-72', 'Strv 103'], tip: 'Main battle tank. One machine gun follows the cannon, the gunner on the roof picks his own targets. Soldiers find cover next to it, or ride on it. On B it digs in and takes less from the front.' }),
  td:     U({ cls: 'veh', berm: 1, loc: 'wheel', armor: 'light', hp: 950, cost: 1400, speed: 9.4, pull: 6, stop: 12, r: 2, turn: 2.7, w: ['tow'], turret: 2.6, still: 1, sight: 66, req: ['radar'], name: ['M901 ITV', 'BRDM-2 Konkurs', 'Pvrbv 551 TOW'], tip: 'Kills tanks from beyond their range. Must stop to fire and dies fast up close. On B it digs in and takes less from the front.' }),
  heavy:  U({ cls: 'veh', berm: 1, ride: 8, loc: 'track', armor: 'heavy', hp: 3500, cost: 2900, speed: 5.8, pull: 2.7, stop: 7.5, r: 2.7, turn: 1.3, w: ['gunH', 'coax'], top: 'roof', turret: 1.7, crush: 1, req: ['tech'], name: ['Leopard 2A4', 'T-80U', 'Strv 104'], tip: 'The best tank there is. One machine gun follows the cannon, the gunner on the roof picks his own targets. Eight soldiers can ride on it. On B it digs in and takes less from the front.' }),
  spaa:   U({ cls: 'veh', berm: 1, loc: 'track', armor: 'light', hp: 900, cost: 1300, speed: 8, pull: 4.4, stop: 10, turn: 2.4, w: ['flak'], turret: 5, req: ['radar'], name: ['Gepard', 'ZSU-23-4 Shilka', 'Lvrbv 701'], tip: 'Rapid-fire anti-air gun. Works on infantry too. On B it digs in and takes less from the front.' }),
  arty:   U({ cls: 'veh', loc: 'track', armor: 'light', hp: 700, cost: 1900, speed: 5.6, pull: 2.4, stop: 7, turn: 1.4, r: 2.2, w: ['how'], turret: 1.4, still: 1, dep: [6, 5], req: ['radar'], name: ['M109 Howitzer', '2S1 Gvozdika', 'Bandkanon 1'], tip: 'Long-range howitzer. It digs in before it fires and packs up before it drives. Keep it guarded.' }),
  mlrs:   U({ cls: 'veh', loc: 'track', armor: 'light', hp: 640, cost: 2600, speed: 7, pull: 2.8, stop: 7.5, turn: 1.6, r: 2.2, w: ['mlrs'], turret: 1.6, still: 1, dep: [8, 7], req: ['tech'], name: ['M270 MLRS', 'BM-21 Grad', 'RM-70'], tip: 'Ten rockets that come down over a wide area. It digs in before it fires and packs up before it drives.' }),
  scud:   U({ cls: 'veh', loc: 'wheel', armor: 'light', hp: 800, cost: 4500, speed: 7, pull: 2.4, stop: 7, r: 2.6, turn: 1.3, w: ['srbm'], still: 1, setup: 5, sight: 50, req: ['tech'], name: ['MGM-52 Lance', '9K72 Scud', 'Rb 08 Launcher'], tip: 'One heavy missile that reaches more than half way across the map. It has to stand still and set up first. Everybody sees the launch, and good air defence can shoot the missile down.' }),
  fixer:  U({ cls: 'veh', loc: 'wheel', armor: 'light', hp: 850, cost: 1000, speed: 8.6, pull: 4, stop: 10, r: 2.2, turn: 2.4, sight: 50, aid: 'veh', req: ['repair'], name: ['M816 Wrecker', 'MTO-AT Workshop', 'Bgbv 82 Recovery'], tip: 'Drives up to damaged vehicles by itself. Two men get out and repair one at a time, more slowly than the workshop.' }),
  ambu:   U({ cls: 'veh', loc: 'wheel', armor: 'light', hp: 560, cost: 700, speed: 9.6, pull: 5, stop: 12, r: 1.7, turn: 2.8, sight: 50, aid: 'inf', req: ['hospital'], name: ['M997 Ambulance', 'UAZ-452 Ambulance', 'Bv 206 Ambulance'], tip: 'Drives up to wounded soldiers by itself. Two medics get out and treat up to three men at a time.' }),
  mlay:   U({ cls: 'veh', loc: 'track', armor: 'light', hp: 900, cost: 1200, speed: 7.8, pull: 3.4, stop: 9, r: 2.4, turn: 1.8, sight: 56, lays: 'mines', rack: 4, finds: 36, req: ['radar'], name: ['Skorpion Minelayer', 'GMZ-2 Minelayer', 'FFV 5821 Minelayer'], tip: 'Lays four minefields anywhere, then fills up at the base. Finds enemy mines from afar and clears them by itself.' }),
  mcv:    U({ cls: 'veh', loc: 'wheel', armor: 'heavy', hp: 2400, cost: 4000, speed: 6, pull: 1.8, stop: 6, r: 2.6, turn: 1.4, deploy: 'hq', req: ['tech'], name: ['Mobile HQ', 'Mobile HQ', 'Mobile HQ'], tip: 'Press B to deploy into a new Command HQ.' }),
  heli:   U({ cls: 'air', flares: 4, loc: 'air', armor: 'air', hp: 560, cost: 2300, speed: 19, r: 2.4, turn: 2.6, w: ['heli', 'nose'], ammo: 24, alt: 13, sight: 70, name: ['AH-64 Apache', 'Mi-24 Hind', 'Bo 105 TOW'], tip: 'Missiles for vehicles and a cannon for soldiers caught in the open. Rearms at a heliport.' }),
  lift:   U({ cls: 'air', flares: 4, loc: 'air', armor: 'air', hp: 700, cost: 1500, speed: 20, r: 2.6, turn: 2.6, w: ['mg'], turret: 7, carry: 8, alt: 13, land: .25, sight: 66, name: ['UH-60 Black Hawk', 'Mi-8 Hip', 'Hkp 4'], tip: 'Flies eight soldiers anywhere. Lands to load. On B, or a double click, it hangs low and they slide down on ropes.' }),
};
// Planes. They live in hangars, two to each, and need a runway. An order sends one out; when its bombs are dropped, its fuel is low or the job is done, it comes home and docks.
// role: cap hunts aircraft, cas attacks what moves, bomb drops a stick of bombs. fuel: seconds in the air
Object.assign(UNITS, {
  fighter: U({ cls: 'air', flares: 1, loc: 'air', armor: 'air', hp: 450, cost: 1900, speed: 44, r: 3, turn: 1.45, w: ['aam'], ammo: 6, alt: 21, role: 'cap', fuel: 60, sight: 92, name: ['F-16 Falcon', 'MiG-29 Fulcrum', 'J 35 Draken'], tip: 'Fighter. Send it at an aircraft, or to a place to patrol there. It takes off by itself when enemy aircraft come near its hangar.' }),
  cas:    U({ cls: 'air', flares: 2, loc: 'air', armor: 'air', hp: 1050, cost: 2600, speed: 32, r: 3, turn: 1.25, w: ['gau', 'agm'], ammo: 4, alt: 17, role: 'cas', fuel: 70, sight: 74, name: ['A-10 Warthog', 'Su-25 Frogfoot', 'Sk 60'], tip: 'Ground attack. Cannon and missiles against vehicles, in several passes. Then it flies home to rearm.' }),
  bomber: U({ cls: 'air', flares: 1, loc: 'air', armor: 'air', hp: 620, cost: 3200, speed: 38, r: 3.4, turn: 1.1, w: ['bomb'], ammo: 8, alt: 23, role: 'bomb', fuel: 80, sight: 62, req: ['tech'], name: ['F-111 Aardvark', 'Su-24 Fencer', 'AJ 37 Viggen'], tip: 'Drops eight bombs in one run over a building or a place on the ground. One flight levels a gun position or most of a building.' }),
  // Ships. deep: how many squares of deep water a hull needs around it. sonar: finds submarines that near. size: places taken in a landing craft
  boat:   U({ cls: 'ship', loc: 'sea', armor: 'ship', hp: 640, cost: 1400, speed: 12.5, r: 3.0, turn: 1.7, w: ['bofors', 'ssm'], rush: 'bofors', turret: 3, deep: 1, sonar: 26, sight: 86, name: ['Pegasus Boat', 'Osa Boat', 'Norrköping Boat'], tip: 'Fast. Its missiles hurt ships and buildings, the gun keeps infantry and helicopters away.' }),
  lander: U({ cls: 'ship', loc: 'sea', armor: 'ship', hp: 1500, cost: 1200, speed: 9.5, r: 3.4, turn: 1.4, w: ['mg'], turret: 5, deep: 1, shoal: 1, carry: 16, bay: 1, sight: 60, name: ['LCU Lander', 'Ondatra Lander', 'Grim Lander'], tip: 'Carries four vehicles or sixteen soldiers. Right-click it to board. Then right-click the shore to land.' }),
  // An open boat: soldiers only, and everybody sees them sitting on it. It runs its bow up on the sand, and whoever is aboard when it is hit near a beach still gets ashore
  rhib:   U({ cls: 'ship', loc: 'sea', armor: 'light', hp: 420, cost: 550, speed: 17, r: 2.0, turn: 2.5, w: ['mg'], turret: 5, deep: 1, shoal: 1, carry: 8, bay: 1, open: 1, sight: 60, name: ['Commando RHIB', 'Desant RHIB', 'Group Boat'], tip: 'A fast open boat for eight soldiers. Right-click it to board, then right-click the shore: it runs up on the sand, puts them off in seconds and clears out. Any machine gun hurts it, so land where nobody is looking.' }),
  sweep:  U({ cls: 'ship', loc: 'sea', armor: 'ship', hp: 700, cost: 1200, speed: 9, r: 3.2, turn: 1.4, w: ['gun30'], turret: 5, deep: 1, sight: 72, lays: 'seamines', rack: 4, finds: 50, req: ['radar'], name: ['Hunt Minesweeper', 'Natya Minesweeper', 'Landsort Minesweeper'], tip: 'Lays mines at sea that ships and submarines run into, and fills up at the shipyard. Finds enemy mines and clears them by itself.' }),
  sub:    U({ cls: 'ship', loc: 'sea', armor: 'ship', hp: 1150, cost: 2200, speed: 8, r: 3.5, turn: .95, w: ['torp'], turret: 9, deep: 2, dive: 1, sonar: 40, sight: 74, req: ['radar'], name: ['Sturgeon Sub', 'Kilo Sub', 'Näcken Sub'], tip: 'Unseen until it fires. Torpedoes sink any ship, a battleship soonest for its price. Frigates and other submarines find it, and a frigate wins that fight.' }),
  frigate: U({ cls: 'ship', loc: 'sea', armor: 'ship', hp: 2100, cost: 2700, speed: 8.6, r: 4.0, turn: .9, broad: .36, w: ['gun76', 'samN', 'asroc'], turret: 1.8, deep: 2, sonar: 56, sight: 88, req: ['radar'], name: ['Perry Frigate', 'Krivak Frigate', 'Oslo Frigate'], tip: 'Escort. Gun, anti-air missiles and rockets against submarines.' }),
  cruiser: U({ cls: 'ship', loc: 'sea', armor: 'ship', hp: 4600, cost: 5000, speed: 6.2, r: 5.1, turn: .6, broad: .30, w: ['navy', 'samN', 'bofors'], turret: .8, deep: 2, sight: 90, req: ['tech'], name: ['Iowa Battleship', 'Kirov Cruiser', 'Halland Destroyer'], tip: 'The strongest ship afloat, and it shells the shore from very far away. Keep submarines off it.' }),
});
// What only one army of its side can build: fac and nat name the army (NATIONS).
// sly: metres from which an enemy sees it at all; a radar or an anti-air battery sees twice as far. mend: metres within which it repairs vehicles
Object.assign(UNITS, {
  stealth: U({ cls: 'air', loc: 'air', armor: 'air', hp: 420, cost: 4000, speed: 34, r: 3, turn: 1.1, w: ['lgb'], ammo: 2, alt: 22, role: 'bomb', fuel: 90, sight: 62, sly: 26, fac: 0, nat: 0, req: ['tech'], name: ['F-117 Nighthawk', ''], tip: 'Only the United States, which says there is no such aircraft. Guns open fire late or never. Drops two heavy guided bombs on a building.' }),
  harrier: U({ cls: 'air', flares: 2, loc: 'air', armor: 'air', hp: 600, cost: 2600, speed: 27, r: 2.6, turn: 2.2, w: ['as30', 'aden'], ammo: 24, alt: 14, sight: 78, fac: 0, nat: 1, name: ['Harrier GR.3', ''], tip: 'Only Great Britain. A jet that hovers: needs no runway, only a heliport. Cannon against soldiers, cannon and missiles against everything else. Stays over the target for about half a minute.' }),
  arv:    U({ cls: 'veh', loc: 'track', armor: 'heavy', hp: 1900, cost: 1500, speed: 7, pull: 3.2, stop: 8, r: 2.2, turn: 1.8, w: ['mg'], turret: 4, mend: 17, fac: 0, nat: 2, req: ['repair'], name: ['Bergepanzer 2', ''], tip: 'Only West Germany. Repairs up to three vehicles that stand around it, in the middle of the field. Keep it behind your tanks.' }),
  tos:    U({ cls: 'veh', loc: 'track', armor: 'heavy', hp: 1700, cost: 3300, speed: 6, pull: 2.6, stop: 7.5, r: 2.4, turn: 1.5, w: ['tos'], turret: 1.3, still: 1, dep: [6, 6], sight: 60, fac: 1, nat: 0, req: ['tech'], name: ['', 'TOS-1 Buratino'], tip: 'Only the Soviet Union. Twelve fire rockets burn everything in a wide circle, woods and all, then it loads for 46 seconds. Short range, and it takes 6 seconds to set up: bring it close, behind tanks.' }),
  dana:   U({ cls: 'veh', loc: 'wheel', armor: 'light', hp: 800, cost: 2300, speed: 9.5, pull: 4, stop: 10, r: 2.3, turn: 2, w: ['how3'], turret: 1.3, still: 1, dep: [4, 4], fac: 1, nat: 1, req: ['radar'], name: ['', 'DANA vz. 77'], tip: 'Only Czechoslovakia. A howitzer on eight wheels. The autoloader fires three shells in a row. It sets up in 4 seconds and packs up in 4, faster than any other heavy gun: drive off before the answer comes.' }),
  hoplite: U({ cls: 'air', flares: 3, loc: 'air', armor: 'air', hp: 360, cost: 1200, speed: 22, r: 2, turn: 3, w: ['sneb', 'mg'], ammo: 22, alt: 12, sight: 74, fac: 1, nat: 3, name: ['', 'Mi-2 Hoplite'], tip: 'Only Poland. A small, fast gunship with rocket pods. Nearly two for the price of one Hind, good against soldiers and trucks.' }),
  ikv:    U({ cls: 'veh', berm: 1, ride: 4, loc: 'track', armor: 'light', hp: 1150, cost: 1450, speed: 9.6, pull: 6, stop: 12, r: 2.2, turn: 2.6, w: ['gun90', 'coax'], turret: 3, sight: 64, fac: 2, nat: 0, req: ['radar'], name: ['', '', 'Ikv 91'], tip: 'Only Sweden. A tank gun on a hull that weighs a third of a tank. Faster than anything that can hurt it, as long as it does not stop to argue. On B it digs in.' }),
  sav57:  U({ cls: 'veh', berm: 1, loc: 'track', armor: 'light', hp: 1050, cost: 1700, speed: 7.6, pull: 4, stop: 9, r: 2.2, turn: 2, w: ['twin57'], turret: 2.6, sight: 66, fac: 2, nat: 1, req: ['radar'], name: ['', '', 'ItPsv SU-57'], tip: 'Only Finland. Two 57 mm guns in an open turret, bought from the neighbour. Made for aircraft, and just as good at carriers and trucks. On B it digs in.' }),
  nm116:  U({ cls: 'veh', berm: 1, ride: 4, loc: 'track', armor: 'light', hp: 1250, cost: 1150, speed: 8.4, pull: 5, stop: 11, r: 2.2, turn: 2.3, w: ['gun90', 'coax'], turret: 2.6, goggles: 1, fac: 2, nat: 2, name: ['', '', 'NM-116'], tip: 'Only Norway. A tank from 1944 with a French gun and a night sight. The works can build it from the first day, it is cheap, and in the dark it sees as far as by day.' }),
  leo1:   U({ cls: 'veh', berm: 1, ride: 8, loc: 'track', armor: 'heavy', hp: 1750, cost: 1950, speed: 7.6, pull: 4, stop: 10, r: 2.5, turn: 1.8, w: ['gunL', 'coax'], turret: 2.2, crush: 1, fac: 2, nat: 3, name: ['', '', 'Leopard 1A3'], tip: 'Only Denmark. A battle tank that trades armour for speed: quicker than any other one, with a gun that loads fast. Do not trade shells with it, drive round the side.' }),
});
// What the same unit is on each side: [NATO, USSR, Nordic countries]. NATO: fewer and better, and it sees and shoots further. USSR: many, cheap and quick to arrive. The Nordic countries: between the two, quicker than both.
// cost, hp, range, dmg, speed, spread (how far shells stray) multiply; squad, carry, harv, haul (how fast it loads), w, turret, hull (no turret: it aims with the whole vehicle), front (how much harder its front is), req and tip replace what stands in UNITS. cost is that of the whole squad
export const FACTION_MOD = {
  rifle: [{ squad: 6, cost: 1.04, hp: 1.3, range: 1.08, dmg: 1.17, tip: 'Six professional riflemen. Each is worth more than one conscript, and they learn fast. They hold and storm houses, and dig in on B.' }, { cost: .74, tip: 'Eight conscripts who were due home this autumn. The cheapest squad there is. They hold and storm houses, and dig in on B.' }, { squad: 7, cost: .88, hp: 1.15, range: 1.04, dmg: 1.07, speed: 1.06, tip: 'Seven reservists who hunt in these woods anyway. Between the other two in price and in skill, and quicker on their feet. They hold and storm houses, and dig in on B.' }],
  at: [{ range: 1.08, cost: 1.04 }, { cost: .9 }, { range: 1.04, cost: 1, w: ['at', 'cg'], tip: 'Three recoilless rifles with two kinds of shell: one for tanks, and one that bursts among soldiers and in windows. A little of everything a flame team does, without the fire.' }],
  mgun: [{ range: 1.05, dmg: 1.08 }, { cost: .88 }, { range: 1.03, cost: .95 }],
  mortar: [{ range: 1.05, spread: .7 }, { cost: .9 }, { range: 1.03, spread: .85, cost: .95 }],
  flame: [{ range: 1.06 }, { dmg: 1.12, cost: .92 }, {}],
  truck: [{ harv: 750, haul: 1.5, cost: 1.05, hp: 1.15, tip: 'Hauls supplies to a depot. A big load, but each one lost hurts. A dump loads two at a time at full speed: spread them.' }, { harv: 450, haul: 1, cost: .72, tip: 'Hauls supplies to a depot. A small load, but cheap to replace. A dump loads two at a time at full speed: spread them.' }, { harv: 600, haul: 1.25, cost: .88, speed: 1.08, tip: 'Hauls supplies to a depot. A fair load, and faster than the others. A dump loads two at a time at full speed: spread them.' }],
  apc: [{ hp: 1.1 }, { cost: .88, speed: 1.08 }, { hp: .96, cost: .88, speed: 1.12, tip: 'A snow carrier in two parts. Thin, but nothing on tracks is faster. Eight soldiers inside and four on top. Right-click it to board, B or a double click to unload. Broken squads get new men beside it.' }],
  ifv: [{ hp: 1.15, range: 1.08, cost: 1.06 }, { cost: .92, speed: 1.08, carry: 8, tip: 'Autocannon and missiles, and it brings its own infantry: room for eight soldiers inside and four on top. Right-click it to board, B or a double click to unload. Empty, it digs in on B.' }, { cost: .98, hp: 1.06, range: 1.03, speed: 1.06, carry: 7, tip: 'Autocannon and missiles, and room for a whole squad of seven inside and four on top. Right-click it to board, B or a double click to unload. Empty, it digs in on B.' }],
  tank: [{ range: 1.08, cost: 1.16, hp: 1.03, tip: 'Main battle tank. Costs more than a T-72, but sees it first and hits it first. Soldiers find cover next to it, or ride on it. On B it digs in and takes less from the front.' }, { cost: .82, tip: 'Main battle tank. Cheap and simple: bring one more than they have. Soldiers find cover next to it, or ride on it. On B it digs in and takes less from the front.' }, { turret: 0, hull: 1, cost: .98, hp: 1.1, range: 1.05, dmg: 1.06, turn: 2.1, speed: 1.05, front: .88, tip: 'A tank without a turret. It stops, turns the whole hull on its target and fires, so it cannot shoot on the move. Low and thick in front, thin everywhere else: never let them get beside it. Soldiers can ride on it. On B it digs in with its own blade.' }],
  heavy: [{ range: 1.1, cost: 1.1, dmg: 1.08, hp: 1.05 }, { cost: .88 }, { range: 1.06, cost: .97, hp: 1.03, tip: 'A Centurion with a new engine, a new gun sight and thirty years of practice. The best tank there is up here. Eight soldiers can ride on it. On B it digs in and takes less from the front.' }],
  td: [{ range: 1.08, cost: 1.04 }, { cost: .86, speed: 1.15 }, { range: 1.04, cost: .95, speed: 1.08 }],
  spaa: [{ range: 1.06 }, { cost: .88 }, { w: ['rbs'], cost: .84, tip: 'Guided missiles on a tracked carrier. They reach much further than guns, but only what flies: keep it away from soldiers. On B it digs in and takes less from the front.' }],
  arty: [{ range: 1.06, spread: .55, cost: 1.08, tip: 'Long-range howitzer that hits what it aims at. Takes 6 seconds to dig in before it can fire and 5 to pack up before it can drive. B does both, and left alone it digs in by itself. The enemy hears every shot: keep it guarded.' }, { hp: 1.1, cost: .85, tip: 'Long-range howitzer. Not very accurate, so use several. Takes 6 seconds to dig in before it can fire and 5 to pack up before it can drive. B does both, and left alone it digs in by itself. The enemy hears every shot: keep them guarded.' }, { w: ['howB'], range: 1.03, spread: .8, cost: 1, tip: 'Fires a magazine of five shells in as many seconds, then it loads for more than half a minute. Takes less than 4 seconds to dig in and 3 to pack up, so be gone before the answer comes. B does both.' }],
  mlrs: [{ dmg: 1.25, range: 1.12, spread: .5, cost: 1.2, tip: 'Ten heavy rockets, close together, from very far away, then it loads for 44 seconds. Takes 8 seconds to dig in and 7 to pack up, both on B. The enemy hears every barrage: keep it far behind.' }, { cost: .6, dmg: .8, spread: 1.25, speed: 1.2, req: ['radar'], tip: 'Ten rockets on a truck, cheap and early. They come down all over the place, so bring several. Then it loads for 44 seconds. Takes 8 seconds to dig in and 7 to pack up, both on B.' }, { dmg: 1.02, range: 1.05, spread: .85, cost: .9, speed: 1.14, tip: 'Ten rockets from an armoured truck, then it loads for 44 seconds. Takes less than 5 seconds to dig in and 4 to pack up, both on B. The enemy hears every barrage: do not stay.' }],
  heli: [{ range: 1.12, dmg: 1.06, tip: 'Tank hunter. Fires from beyond the reach of most guns. Rearms at a heliport.' }, { hp: 1.2, carry: 8, land: 1.6, tip: 'A flying armoured carrier: missiles against tanks, and room for eight soldiers. On B, or a double click, they slide down on ropes. Rearms at a heliport.' }, { cost: .76, hp: .95, speed: 1.1, range: 1.05, w: ['heli'], ammo: 16, tip: 'Small, quick and cheap. Eight missiles for tanks and no cannon, then back to the heliport. It hides behind a wood better than it fights over it.' }],
  lift: [{ speed: 1.08 }, { hp: 1.15 }, { hp: 1.1, carry: 14, cost: 1.15, tip: 'Two rotors and room for fourteen soldiers, two whole squads. Lands to load. On B, or a double click, it hangs low and they slide down on ropes.' }],
  fighter: [{ range: 1.08, cost: 1.05 }, { cost: .9, speed: 1.05 }, { cost: .94, speed: 1.05 }],
  cas: [{ dmg: 1.08 }, { cost: .9, speed: 1.08 }, { cost: .8, hp: .8, dmg: .97, speed: 1.06, tip: 'A trainer with a cannon and missiles. Cheap and nimble, and it does not survive what an A-10 survives. In several passes, then it flies home to rearm.' }],
  bomber: [{ range: 1, hp: 1.05 }, { cost: .92 }, { cost: .96, speed: 1.08 }],
  boat: [{ speed: 1.12, cost: 1.05 }, { dmg: 1.08, cost: .92 }, { speed: 1.06, dmg: 1.05 }],
  rhib: [{ speed: 1.06 }, { cost: .9 }, { speed: 1.03, cost: .95 }],
  sub: [{ speed: 1.12 }, { cost: .9 }, { speed: 1.05, cost: .95 }],
  frigate: [{ range: 1.05 }, { hp: 1.06, cost: .94 }, { range: 1.03, hp: .97, cost: .93 }],
  cruiser: [{ range: 1.05 }, { hp: 1.06, cost: .94 }, { range: 1.02, hp: .92, cost: .88, speed: 1.12, tip: 'A destroyer, not a battleship: faster and cheaper than the giants of the others, and it still shells the shore from very far away. Keep submarines off it.' }],
};
const MADE = {};
export function unitDef(type, fac) {
  const d = UNITS[type], m = FACTION_MOD[type]?.[fac];
  if (!m) return d;
  const made = MADE[type] ||= [];
  if (!made[fac]) { const rig = d.dep && DOCTRINE[fac].rig; const { cost, hp, speed, range, dmg, spread, ...own } = m, n = own.squad || d.squad || 1; made[fac] = whole(unitSheet, { ...d, ...own, cost: Math.round(d.cost * (d.squad || 1) * (cost || 1) / 10) * 10 / n, hp: Math.round(d.hp * (hp || 1)), speed: d.speed * (speed || 1), rangeMul: range || 1, dmgMul: dmg || 1, spreadMul: spread || 1, ...(rig && { dep: d.dep.map((v) => v * rig) }) }); }
  return made[fac];
}

// How each side makes war, apart from its units. The computer's plan for it is in ai.js.
export const DOCTRINE = [
  { // NATO: professionals. learn: share of the usual experience a crew needs for a rank; school: with this building, every so many-th (`every`) new crew arrives as a veteran; mend: share of the usual price of repairs;
    // trace: with a working radar, a gun that shells something in sight is itself seen for so many seconds
    learn: .67, school: 'tech', every: 2, mend: .5, trace: 7,
    lead: 'Your crews took years to train and cost a great deal. Bring them home.', plan: ['Crews need a third less experience for a rank. With a Division HQ, every second new one arrives as a veteran.', 'Trucks carry half as much again, and repairs cost half.', 'A radar shows you every gun that shells you.', 'A recon flight shows you any place on the map for twenty seconds.'] },
  { // USSR: mass. line: every further one of the same kind in a row is built so much faster, up to `most` times; quota: supplies a second for each depot, whether trucks come or not, for so many depots
    learn: 1, mend: 1, line: .06, most: 5, quota: 4, depots: 3, trucks: 2,
    lead: 'Everything is cheap and there is more of it on the way. Keep sending it.', plan: ['Build the same thing again and again: each one in a row comes faster.', 'Every depot brings two trucks and a steady quota from the state.', 'Carriers and gunships bring their own infantry. Rocket trucks come early.', 'Reserves arrive for free once the Division HQ stands.'] },
  { // The Nordic countries: tempo. rig: share of the usual time a gun needs to set up and to pack up; arm: the same for arming a plane
    learn: .85, mend: .75, rig: .6, arm: .55,
    lead: 'You are few, and you know every road. Hit hard for ten seconds, then be somewhere else.', plan: ['Guns, mortars and rocket trucks set up and pack up in little more than half the time.', 'Planes are armed again in half the time, as on a road base at home.', 'Vehicles are a little faster and a little thinner. The S-tank aims with its whole hull.', 'The Home Guard turns up beside any place you hold: two squads and a Carl Gustaf team, for free.'] },
];

// What an army eats. Fighting units worth up to `free` cost nothing to keep; above that every further `per` of worth takes the whole income once over, but never more than the share `most`
export const KEEP = { free: 28000, per: 80000, most: .4 };
// How fast one supply dump can be loaded from: at so much a second for a single truck, and never faster than `dump` for all of them together. Two trucks load at full speed, a third one makes them all wait. Where strongpoints pay as well, everything at a dump goes slower by `held`
export const LOAD = { truck: 38, dump: 76, crowd: 3, held: .8 };
// Soldiers in a house: how much further they shoot, how much harder they hit, and how much of a hit the sandbagged house lets through (not of flames)
// how much harder a unit hits with each stripe
export const FORCE = [1, 1.12, 1.3]; export const TWIN = .65; // what each of an elite crew's two quick shots does
// Soldiers in a house: metres of range they gain, how much harder they hit, how much harder a missile hits that comes down on the thin roof of a tank, what the walls let through; and houses stand longer than the table of buildings says
export const HIDE = [1, .92, .75]; // what gets through to a veteran, by rank
// a soldier in a house or on a vehicle: nobody can aim at him. Of a house, `inside` is the list of who is in it, and a list with one man in it is greater than 0 as well
export const away = (e) => !!e && e.kind === 'u' && e.inside > 0;
// Cover: how many times longer a man lives in it than lying flat in the open, by what comes at him. shot: bullets and light cannon, shell: tank guns and missiles, arc: howitzers and mortars. Flames find everybody.
// light: beside a hull, behind sandbags, among trees. solid: behind rubble or a wall. out: that much more while he leans out to shoot, and less while he hides
export const COVER = { light: { shot: 1.9, shell: 1.7, arc: 1.3 }, solid: { shot: 2.4, shell: 2, arc: 1.4 }, hole: { shot: 2.4, shell: 1.6, arc: 1 /* and the men lie further apart than in the open, which is worth half as much again */ }, trench: { shot: 2.9, shell: 2.3, arc: 1.6 }, house: { shot: 2.35, shell: 1.6, arc: 1.7, fire: .6 }, hides: .92, out: 1.15 };
// Whoever waits in a place he has prepared, or in cover, knows the ground in front of him and shoots so many metres further. Without it he lies in his hole and is shot at by somebody who stops just out of his reach
export const LIE = 5;
// tanks and other armoured vehicles that dig in, berm.js. Not the carriers and scout cars, which are there to drive, nor guns that have spades of their own
export const BERM = { time: 9, front: .7, gap: 6.5, turn: .3, off: 1.2 }; // seconds, what is left of a hit from the front, metres between two of them, how far a tank may turn while it digs, and how far it may move before it is out of it
// what each further shooter at the same target takes off its worth for the next one, and how many count (see acquire)
export const AIM = { each: 9, most: 4 };
export const HOUSE = { range: 11, dmg: 1.3, roof: 1.7, firm: 2.2 };
// Who is hit when somebody shoots at a house with soldiers in it: how many of them the shot reaches, and what the walls take. What is left of it for the men is COVER.house.
// Bullets come through the windows and leave the bricks alone, shells and rockets open the wall and hurt whoever is behind it. For the men it is cover, about as good as a trench.
export const INDOORS = { bullet: [1, .02], hmg: [1, .06], flak: [1, .15], auto: [1, .35], gau: [2, .5], ap: [2, .9], heat: [1, .7], he: [2, .9], rocket: [2, .9], naval: [3, 1], demo: [6, 1], fire: [3, .9] }; // how many men it reaches, and what the walls take
// w,h in cells. pow > 0 makes power, < 0 uses it. tab: s(tructures) | d(efence)
// block: what the footprint does to movement (4 stops everybody, 5 only vehicles, 6 slows vehicles, 0 nobody). minor: does not count as a base.
const B = (o) => ({ kind: 'b', armor: 'bldg', sight: 50, req: [], w: 3, h: 3, tab: 's', wp: [], ...o });
// Flares: seconds one salvo burns, how often a missile follows it, seconds a hovering helicopter dashes aside, seconds to put one salvo back at home
export const FLARE = { burn: 1.8, fool: 1, dash: 1.1, refill: 2 };
// Ballistic missiles: seconds they climb in sight and come down in sight. luck: how often one shot of ordinary air defence hits a small one;
// shots: how many it fires at each; again: seconds until it can take on the next, where that is sooner than its guns reload
// What a weapon looks and sounds like when it is not what the rules call it: the main battery of the Soviet cruiser is a salvo of missiles from the silos in its bow (faction as in facOf)
export const seenAs = (w, f) => w === 'navy' && f & 1 ? 'granit' : w;
export const BM = { up: 4, down: 3.2, luck: { sam: .30, samN: .30, manpad: .08, flak: .10, vulcan: .12 }, shots: { sam: 2, samN: 2 }, again: { sam: .7, samN: .7, abm: 1.2 } };
export const BUILDINGS = {
  hq:      B({ w: 4, h: 4, hp: 2600, cost: 3000, pow: 0, sight: 72, name: 'Command HQ', tip: 'Runs the base. Without it you cannot build.' }),
  power:   B({ w: 3, h: 2, hp: 800, cost: 700, pow: 150, req: ['hq'], name: 'Generator', tip: 'Supplies electrical power.' }),
  depot:   B({ w: 4, h: 3, hp: 1300, cost: 1900, pow: -40, req: ['power'], name: 'Supply Depot', tip: ['Trucks unload here. Comes with one truck.', 'Trucks unload here. Comes with two trucks, and the state adds a steady quota for up to three depots.', 'Trucks unload here. Comes with one truck.'] }),
  barracks:B({ w: 3, h: 2, hp: 900, cost: 500, pow: -15, req: ['power'], prod: 'inf', name: 'Barracks', tip: 'Trains infantry. Every further one trains them half as fast again.' }),
  factory: B({ w: 5, h: 4, hp: 1600, cost: 2000, pow: -40, req: ['depot', 'barracks'], prod: 'veh', name: 'Vehicle Works', tip: 'Builds vehicles. Every further one adds half the speed of the first.' }),
  radar:   B({ w: 2, h: 2, hp: 850, cost: 1000, pow: -45, req: ['depot'], sight: 96, name: 'Radar Station', tip: ['Turns on the tactical map, and shows you guns that shell you. Unlocks recon flights.', 'Turns on the tactical map. Unlocks rocket trucks.', 'Turns on the tactical map. Lets you call the Home Guard.'] }),
  airfield:B({ w: 5, h: 4, hp: 1000, cost: 1100, pow: -30, req: ['radar', 'factory'], prod: 'air', name: 'Heliport', tip: 'Builds, rearms and repairs helicopters.' }),
  airport: B({ w: 3, h: 3, hp: 1200, cost: 900, pow: -40, req: ['radar', 'factory'], prod: 'air', bed: 1, reach: 9, tall: 13, sight: 60, name: 'Control Tower', tip: 'An airfield starts here. Add a runway and as many hangars as you like.' }),
  runway:  B({ w: 2, h: 12, hp: 2200, cost: 700, pow: 0, req: ['airport'], strip: 1, block: 8, bed: 1, fell: 1, reach: 14, tall: 1, sight: 20, name: 'Runway', tip: 'Planes take off and land on it. It follows the slope of the ground, and vehicles can drive over it. Drag to turn it. With a second one, two planes can start at once.' }),
  hangar:  B({ w: 6, h: 4, hp: 1000, cost: 500, pow: -10, req: ['airport'], bays: 2, bed: 1, fell: 1, reach: 14, tall: 7, sight: 20, name: 'Hangar', tip: 'Room for two planes, which are repaired and armed here. Its doors must open onto a runway, or onto concrete that leads to one. Drag to turn it.' }),
  apron:   B({ w: 1, h: 1, hp: 300, cost: 10, set: 12, sec: 8, pow: 0, tab: 'd', sight: 6, block: 8, minor: 1, slab: 1, bed: 1, fell: 1, reach: 14, tall: 1, req: ['airport'], name: 'Concrete', tip: 'Drag a line, two squares wide. Joins hangars to a runway: planes roll on nothing else. Vehicles can drive over it.' }),
  yard:    B({ w: 5, h: 5, hp: 1700, cost: 1500, pow: -30, req: ['depot', 'barracks'], prod: 'ship', sea: 1, reach: 18, tall: 10, name: 'Shipyard', tip: 'Stands in the water near your base. Builds and repairs ships.' }),
  repair:  B({ w: 3, h: 3, hp: 1000, cost: 800, pow: -20, req: ['factory'], name: 'Field Workshop', tip: 'Repairs vehicles parked nearby.' }),
  hospital:B({ w: 3, h: 2, hp: 800, cost: 700, pow: -15, req: ['barracks'], name: 'Field Hospital', tip: 'Heals soldiers standing nearby.' }),
  fuel:    B({ w: 3, h: 3, hp: 750, cost: 2200, pow: -20, req: ['depot', 'barracks'], limit: 3, income: 8, name: 'Fuel Depot', tip: 'Steady income without trucks. Up to three. Explodes when destroyed: keep it away from the rest.' }),
  tech:    B({ w: 3, h: 3, hp: 1000, cost: 2000, pow: -80, req: ['radar', 'factory'], name: 'Division HQ', tip: ['Unlocks the best units and paratroopers. While it stands, every second new crew arrives as a veteran.', 'Unlocks the best units, paratroopers and the second echelon.', 'Unlocks the best units and paratroopers.'] }),
  silo:    B({ w: 3, h: 3, hp: 1400, cost: 5000, pow: -120, req: ['tech'], limit: 1, name: 'Missile Site', tip: 'Theatre ballistic missile. Everyone on the map gets a warning.' }),
  bunker:  B({ w: 2, h: 2, hp: 1850, cost: 1000, pow: 0, tab: 'd', wp: ['bunker'], sight: 60, turret: 6, req: ['barracks'], name: 'MG Nest', tip: 'Stops infantry long before it can shoot back. Needs no power.' }),
  atgun:   B({ w: 2, h: 2, hp: 1950, cost: 1700, pow: -35, tab: 'd', wp: ['atEmp'], sight: 70, turret: 3, req: ['barracks'], name: 'ATGM Post', tip: 'Anti-tank missiles that reach further than any tank. Needs power.' }),
  sam:     B({ w: 3, h: 3, hp: 1850, cost: 1600, pow: -50, tab: 'd', wp: ['sam'], sight: 96, turret: 4, req: ['radar'], name: 'SAM Battery', tip: 'Long-range anti-air missiles. Also stops about every second ballistic missile from a truck, and more with a second battery. Needs power.' }),
  abm:     B({ w: 3, h: 3, hp: 1850, cost: 5000, pow: -90, limit: 1, tab: 'd', shield: 'abm', sight: 70, req: ['tech'], name: ['Patriot Battery', 'S-300V Battery', 'Hawk Battery'], tip: 'Shoots down ballistic missiles that would land inside its circle, from trucks as well as from missile sites. You can have one, so choose what it covers. It ignores aircraft. Needs power.' }),
  tower:   B({ w: 2, h: 2, hp: 900, cost: 400, pow: 0, tab: 'd', sight: 102, detect: 40, req: ['barracks'], name: 'Watchtower', tip: 'Sees far and spots minefields. Long guns can use its view. At night its searchlight lets everybody around it see as by day.' }),
  teeth:   B({ w: 1, h: 1, hp: 2100, cost: 100, set: 4, sec: 6, reach: 11, pow: 0, tab: 'd', sight: 6, block: 5, minor: 1, req: ['barracks'], name: "Dragon's Teeth", tip: 'Drag a line. Heavy concrete that stops vehicles, not soldiers.' }),
  seamines: B({ w: 3, h: 3, hp: 240, cost: 0, pow: 0, tab: 'd', sight: 6, block: 0, afloat: 1, minor: 1, hidden: 1, charges: 4, shop: 0, name: 'Sea Mines', tip: 'Four mines on their chains, just under the waves. Hidden from the enemy.' }),
  mines:   B({ w: 2, h: 2, hp: 300, cost: 300, set: 4, sec: 10, reach: 11, pow: 0, tab: 'd', sight: 6, block: 0, minor: 1, hidden: 1, charges: 5, req: ['factory'], name: 'Minefield', tip: 'Drag a line of fields. Hidden from the enemy. Five charges against vehicles. Your own troops go round it. Engineers and watchtowers find mines, engineers clear them.' }),
  howpit:  B({ w: 3, h: 3, hp: 1950, cost: 2600, pow: -60, tab: 'd', wp: ['howP'], sight: 60, turret: .9, req: ['radar'], name: 'Howitzer Pit', tip: 'Shells anything you can see within a very long range. Helpless up close. Needs power.' }),
  // Bought as a set of so many pieces that are drawn by dragging (works.js). sec: seconds for the whole set, cost: of one piece. reach: squares
  // from the nearest building of the base. pit: one vehicle stands inside. lee: how well men behind it are covered. shapes: joins its neighbours
  bags:    B({ w: 1, h: 1, hp: 700, cost: 30, set: 4, sec: 3.5, pow: 0, tab: 'd', sight: 8, block: 9, minor: 1, lee: 1, shapes: 1, reach: 11, tall: 1, req: ['barracks'], name: 'Sandbags', tip: 'Drag a line. Soldiers right behind it last about twice as long under fire. Vehicles drive through it and flatten it.' }),
  wall:    B({ w: 1, h: 1, hp: 2400, cost: 90, set: 4, sec: 7, pow: 0, tab: 'd', sight: 8, block: 4, minor: 1, lee: 2, shapes: 1, reach: 11, tall: 2.6, req: ['barracks'], name: 'Wall', tip: 'Drag a line. Nobody gets through, not even your own. Soldiers right behind it last more than twice as long under fire.' }),
  wire:    B({ w: 1, h: 1, hp: 200, cost: 25, set: 4, sec: 3, pow: 0, tab: 'd', sight: 6, block: 7, minor: 1, shapes: 1, reach: 11, tall: 1, req: ['barracks'], name: 'Barbed Wire', tip: 'Drag a line. Soldiers get through very slowly. Every vehicle that drives over it rolls it flat, your own too. Engineers cut it.' }),
  traps:   B({ w: 1, h: 1, hp: 1150, cost: 50, set: 4, sec: 4, pow: 0, tab: 'd', sight: 6, block: 5, minor: 1, reach: 11, tall: 1.4, req: ['barracks'], name: 'Tank Traps', tip: 'Drag a line. Welded steel beams that stop vehicles, not soldiers. Cheaper than concrete teeth, but easier to blast away.' }),
  trench:  B({ w: 1, h: 1, hp: 900, cost: 60, set: 4, sec: 5, pow: 0, tab: 'd', sight: 14, block: 6, minor: 1, dig: 1, reach: 11, tall: 1.4, req: ['barracks'], name: 'Trench', tip: 'Drag a line. Joins the defences beside it. Right-click it with soldiers to man it: against bullets they last about three times as long as in the open, against tank guns twice. Flames get at them as before. Vehicles crawl across.' }),
  tankpit: B({ w: 2, h: 2, hp: 2600, cost: 300, set: 4, sec: 16, pow: 0, tab: 'd', sight: 14, block: 4, minor: 1, dig: 1, pit: 1, reach: 11, tall: 2, req: ['factory'], name: 'Tank Position', tip: 'Drag to set the front. Right-click it with a tank to drive in: half the damage, and a longer reach.' }),
  // the last word in defence, one for each side
  vulcan:  B({ w: 2, h: 2, hp: 5400, cost: 4200, pow: -90, tab: 'd', wp: ['vulcan', 'towF'], sight: 78, turret: 3.4, fac: 0, req: ['tech'], name: 'Vulcan Strongpoint', tip: 'Six-barrel cannon and heavy TOW missiles behind sandbags. Stops infantry, tanks and helicopters. Needs power.' }),
  gunfort: B({ w: 3, h: 3, hp: 6500, cost: 4200, pow: -90, tab: 'd', wp: ['gunF', 'mgF'], sight: 76, turret: 1.5, fac: 1, req: ['tech'], name: 'Heavy Gun Fort', tip: 'A heavy tank turret with a 122 mm gun set in concrete, and a machine gun beside it. Needs power.' }),
  dome:    B({ w: 3, h: 3, hp: 5900, cost: 4200, pow: -90, tab: 'd', wp: ['gunE', 'mgF'], sight: 76, turret: 2.4, fac: 2, req: ['tech'], name: 'Coast Gun', tip: 'A 12 cm automatic gun under a steel dome, set in rock. Four shells in three seconds, then it loads for eight, and a machine gun looks after the time between. Needs power.' }),
  // what only one army has
  redoubt: B({ w: 3, h: 3, hp: 7400, cost: 5200, pow: -80, tab: 'd', wp: ['fort'], sight: 66, turret: .9, limit: 3, fac: 0, nat: 3, req: ['tech'], name: 'Fortress Battery', tip: 'Only France. Two 155 mm guns under a steel dome, as on the Maginot Line. Shells what you can see from very far and shrugs off what comes back. Up to three. Needs power.' }),
  border: B({ w: 2, h: 2, hp: 1750, cost: 1200, pow: 0, tab: 'd', wp: ['mgT'], sight: 98, detect: 44, turret: 4, fac: 1, nat: 2, req: ['barracks'], name: 'Border Tower', tip: 'Only East Germany. The concrete tower from the border, with searchlight and machine gun. Sees far, spots mines and stops infantry. At night everybody around it sees as by day. Needs no power.' }),
  // neutral
  oil:     B({ w: 2, h: 2, hp: 900, cost: 1000, tab: '', neutral: 1, income: 5, sight: 32, name: 'Oil Pump', tip: 'Capture with an engineer for steady income.' }),
  house:   B({ w: 2, h: 2, hp: 700, cost: 400, tab: '', neutral: 1, slots: 8, sight: 42, name: 'Farmhouse', tip: 'Infantry can take cover inside: they shoot further and harder from the windows.' }),
  house2:  B({ w: 3, h: 2, hp: 850, cost: 400, tab: '', neutral: 1, slots: 8, sight: 42, name: 'Village House', tip: 'Infantry can take cover inside: they shoot further and harder from the windows.' }),
  barn:    B({ w: 3, h: 2, hp: 600, cost: 300, tab: '', neutral: 1, slots: 8, sight: 40, name: 'Barn', tip: 'Infantry can take cover inside: they shoot further and harder from the windows.' }),
  // the desert
  dacha:   B({ w: 2, h: 2, hp: 420, cost: 200, tab: '', neutral: 1, slots: 4, sight: 38, name: 'Summer House', tip: 'Boards and tin. A squad can take cover inside, but not for long.' }),
  wtower:  B({ w: 2, h: 2, hp: 1300, cost: 500, tab: '', neutral: 1, slots: 4, tall: 14, sight: 78, name: 'Water Tower', tip: 'Brick and an iron tank. Four soldiers fit in, and they see further than anybody on the ground.' }),
  t34:     B({ w: 2, h: 2, hp: 1600, cost: 0, tab: '', neutral: 1, slots: 0, sight: 6, name: 'Memorial', tip: 'A T-34 on a plinth, for 1941. It does not start.' }),
  panel:   B({ w: 5, h: 3, hp: 3000, cost: 1000, tab: '', neutral: 1, slots: 16, tall: 27, sight: 72, name: 'Panel Flats', tip: 'Nine storeys of concrete panels. Infantry can take cover inside: they shoot further and harder from the windows. Sees over the yards.' }),
  point:   B({ w: 4, h: 4, hp: 3900, cost: 1500, tab: '', neutral: 1, slots: 16, tall: 48, sight: 96, name: 'Tower Block', tip: 'Sixteen storeys, room for sixteen soldiers and a view far down the avenues.' }),
  stal:    B({ w: 5, h: 5, hp: 6500, cost: 2400, tab: '', neutral: 1, slots: 20, tall: 54, sight: 110, name: 'Tower on the Square', tip: 'Built in the fifties to be seen from everywhere. Room for twenty soldiers, and the best view in town. Takes a lot to bring down.' }),
  mag:     B({ w: 4, h: 3, hp: 1000, cost: 500, tab: '', neutral: 1, slots: 10, sight: 46, name: 'Store', tip: 'A shop front of glass with a letter missing from the sign. Infantry can take cover inside: they shoot further and harder from the windows.' }),
  halt:    B({ w: 4, h: 2, hp: 1100, cost: 500, tab: '', neutral: 1, slots: 8, sight: 46, name: 'Railway Halt', tip: 'Waiting room and ticket office. Infantry can take cover inside: they shoot further and harder from the windows.' }),
  han:     B({ w: 4, h: 4, hp: 2600, cost: 900, tab: '', neutral: 1, slots: 16, sight: 58, name: 'Caravan Inn', tip: 'Walls two metres thick around a courtyard. Room for sixteen soldiers: they shoot further and harder from the windows.' }),
  chalet:  B({ w: 3, h: 2, hp: 900, cost: 400, tab: '', neutral: 1, slots: 8, sight: 42, name: 'Alpine Farm', tip: 'Infantry can take cover inside: they shoot further and harder from the windows.' }),
  inn:     B({ w: 4, h: 3, hp: 1500, cost: 600, tab: '', neutral: 1, slots: 12, sight: 54, name: 'Mountain Inn', tip: 'Room for twelve soldiers, on stone walls: they shoot further and harder from the windows.' }),
  mud:     B({ w: 2, h: 2, hp: 700, cost: 400, tab: '', neutral: 1, slots: 8, sight: 42, name: 'Mud House', tip: 'Infantry can take cover inside: they shoot further and harder from the windows.' }),
  mudh:    B({ w: 3, h: 2, hp: 850, cost: 400, tab: '', neutral: 1, slots: 8, sight: 42, name: 'Walled House', tip: 'Infantry can take cover inside: they shoot further and harder from the windows.' }),
  fort:    B({ w: 3, h: 3, hp: 1700, cost: 700, tab: '', neutral: 1, slots: 12, sight: 66, name: 'Desert Fort', tip: 'Room for twelve soldiers behind thick old walls: they shoot further and harder from the slits. The keep sees far.' }),
  // industry: the refinery, the airfield, the mine and the power station
  hall:    B({ w: 5, h: 4, hp: 2600, cost: 900, tab: '', neutral: 1, slots: 16, tall: 9, sight: 54, name: 'Works Hall', tip: 'A machine shop with room for sixteen soldiers. Infantry can take cover inside: they shoot further and harder from the windows.' }),
  column:  B({ w: 4, h: 3, hp: 1800, cost: 900, tab: '', neutral: 1, slots: 8, tall: 22, sight: 76, name: 'Distillation Plant', tip: 'Steel decks around three columns. Eight soldiers fit in, and from the galleries they see far across the works.' }),
  tankf:   B({ w: 3, h: 3, hp: 1100, cost: 0, tab: '', neutral: 1, slots: 0, sight: 6, name: 'Storage Tank', tip: 'Oil or gas behind a low wall. Nobody can take cover in it. Explodes when destroyed.' }),
  flare:   B({ w: 2, h: 2, hp: 900, cost: 0, tab: '', neutral: 1, slots: 0, tall: 26, sight: 6, name: 'Flare Stack', tip: 'Burns off the gas that nobody needs. At night it lights the ground around it.' }),
  pipes:   B({ w: 5, h: 1, hp: 700, cost: 0, tab: '', neutral: 1, slots: 0, sight: 6, name: 'Pipe Bridge', tip: 'Pipes on trestles. Vehicles have to drive around it.' }),
  pipev:   B({ w: 1, h: 5, hp: 700, cost: 0, tab: '', neutral: 1, slots: 0, sight: 6, name: 'Pipe Bridge', tip: 'Pipes on trestles. Vehicles have to drive around it.' }),
  ctower:  B({ w: 3, h: 3, hp: 2000, cost: 1000, tab: '', neutral: 1, slots: 8, tall: 20, sight: 124, name: 'Control Tower', tip: 'Eight soldiers fit in. Whoever holds it sees most of the airfield.' }),
  bighang: B({ w: 6, h: 5, hp: 2400, cost: 900, tab: '', neutral: 1, slots: 16, tall: 9, sight: 52, name: 'Bomber Hangar', tip: 'Room for sixteen soldiers around a bomber that nobody finished. Infantry can take cover inside: they shoot further and harder from the windows.' }),
  shelter: B({ w: 4, h: 4, hp: 5200, cost: 1100, tab: '', neutral: 1, slots: 12, sight: 40, name: 'Aircraft Shelter', tip: 'Thick concrete under earth, built to survive bombs. Twelve soldiers fit in, but they do not see far.' }),
  wind:    B({ w: 4, h: 3, hp: 2200, cost: 900, tab: '', neutral: 1, slots: 10, tall: 19, sight: 84, name: 'Winding Tower', tip: 'The shaft of the mine. Ten soldiers fit in, and the lookout on the wheels sees far.' }),
  washer:  B({ w: 4, h: 4, hp: 3000, cost: 1000, tab: '', neutral: 1, slots: 14, tall: 18, sight: 72, name: 'Coal Washery', tip: 'Three floors of brick above the railway track, with room for fourteen soldiers. Infantry can take cover inside: they shoot further and harder from the windows.' }),
  digger:  B({ w: 7, h: 4, hp: 2600, cost: 1000, tab: '', neutral: 1, slots: 8, tall: 13, sight: 70, name: 'Bucket-Wheel Excavator', tip: 'It ate its way through half the valley. Eight soldiers can take cover on its decks.' }),
  cooler:  B({ w: 7, h: 7, hp: 7000, cost: 0, tab: '', neutral: 1, slots: 0, tall: 33, sight: 6, name: 'Cooling Tower', tip: 'A shell of thin concrete, as tall as a block of flats. Nobody can take cover in it, but it hides whoever stands behind it.' }),
  turb:    B({ w: 6, h: 4, hp: 3800, cost: 1300, tab: '', neutral: 1, slots: 20, tall: 18, sight: 72, name: 'Turbine Hall', tip: 'The heart of the power station, with room for twenty soldiers. Infantry can take cover inside: they shoot further and harder from the windows.' }),
  // segments: they stand wall to wall and make up one large building, see segments.js
  wing:    B({ w: 4, h: 4, hp: 2600, cost: 900, tab: '', neutral: 1, slots: 12, tall: 12, sight: 56, name: 'Factory Wing', tip: 'One wing of a long factory, with room for twelve soldiers. Each wing is taken by itself and falls by itself. From the windows they shoot further and harder.' }),
  phouse:  B({ w: 6, h: 6, hp: 5200, cost: 1500, tab: '', neutral: 1, slots: 20, tall: 24, sight: 78, name: 'Power House', tip: 'One bay of the power house, with turbines in front and boilers behind. Twenty soldiers fit in. Each bay is taken by itself and falls by itself.' }),
  row:     B({ w: 4, h: 4, hp: 2700, cost: 1000, tab: '', neutral: 1, slots: 14, tall: 20, sight: 62, name: 'Tenement Row', tip: 'One house of a block built around a court, with room for fourteen soldiers. Each house is taken by itself and falls by itself. From the windows they shoot further and harder.' }),
  dom:     B({ w: 4, h: 4, hp: 3400, cost: 1200, tab: '', neutral: 1, slots: 16, tall: 26, sight: 72, name: 'Apartment House', tip: 'One staircase of a stone block from the fifties. Sixteen soldiers fit in. Each part is taken by itself and falls by itself. From the windows they shoot further and harder.' }),
  term:    B({ w: 5, h: 4, hp: 2400, cost: 900, tab: '', neutral: 1, slots: 14, tall: 11, sight: 66, name: 'Air Terminal', tip: 'One part of the old passenger terminal, with room for fourteen soldiers. Each part is taken by itself and falls by itself. From the windows they shoot further and harder.' }),
  swyd:    B({ w: 4, h: 3, hp: 1200, cost: 0, tab: '', neutral: 1, slots: 0, sight: 6, name: 'Switchyard', tip: 'Transformers and high tension lines behind a fence. Nobody can take cover in it.' }),
  // the city. tall: metres from the street to the roof
  shop:    B({ w: 3, h: 2, hp: 1100, cost: 500, tab: '', neutral: 1, slots: 10, tall: 9, sight: 46, name: 'Shops', tip: 'Infantry can take cover inside: they shoot further and harder from the windows.' }),
  flats:   B({ w: 3, h: 3, hp: 2000, cost: 800, tab: '', neutral: 1, slots: 14, tall: 20, sight: 62, name: 'Tenement', tip: 'Infantry can take cover inside: they shoot further and harder from the windows. Sees over the shops.' }),
  office:  B({ w: 3, h: 3, hp: 2600, cost: 1000, tab: '', neutral: 1, slots: 14, tall: 34, sight: 80, name: 'Office Block', tip: 'Infantry can take cover inside: they shoot further and harder from the windows. Sees far down the avenues.' }),
  high:    B({ w: 4, h: 4, hp: 4200, cost: 1600, tab: '', neutral: 1, slots: 16, tall: 48, sight: 100, name: 'Skyscraper', tip: 'Room for sixteen soldiers, and the best view in town. Takes a lot to bring down.' }),
  church:  B({ w: 3, h: 3, hp: 1200, cost: 500, tab: '', neutral: 1, slots: 10, sight: 66, name: 'Church', tip: 'Infantry can take cover inside: they shoot further and harder from the windows. The tower sees far.' }),
};
for (const [k, v] of Object.entries(UNITS)) v.id = k;
for (const [k, v] of Object.entries(BUILDINGS)) { v.id = k; if (v.slots) v.hp = Math.round(v.hp * HOUSE.firm); }
// every sheet gets the same lines in the same order, filled in or not: the rules look at them some hundred thousand times a second, and that is fast only if they are all laid out alike (see sheets.js)
for (const k in UNITS) UNITS[k] = whole(unitSheet, UNITS[k]); for (const k in BUILDINGS) BUILDINGS[k] = whole(bldSheet, BUILDINGS[k]);
{ const K = [...new Set(Object.values(WEAPONS).flatMap(Object.keys))]; for (const k in WEAPONS) { const o = {}; for (const f of K) o[f] = WEAPONS[k][f]; WEAPONS[k] = o; } } // few enough for a loop
// Which buildings may be turned while they are put down (quarter turns, see b.face). A shipyard follows the shore, and mines and
// tank traps look the same from everywhere; a tank position has always had its own way of being turned (see dig in world.js)
export const mayTurn = (type) => { const d = BUILDINGS[type]; return !!d && !d.neutral && !d.sea && !d.set && !d.hidden && type !== 'hq'; };
// buildings that are not square, lying across; every other property is shared
export const TURNED = {}; for (const k in BUILDINGS) if (mayTurn(k) && BUILDINGS[k].w !== BUILDINGS[k].h) TURNED[k] = bldSheet({ ...BUILDINGS[k], w: BUILDINGS[k].h, h: BUILDINGS[k].w });
export const laid = (type, face) => face & 1 && TURNED[type] || BUILDINGS[type];

// fac: only this side has it. say: who reports that it is ready, where that is not the announcer.
// None of them bombs from off the map: whoever wants to break a defence has to bring something that can be shot at
export const POWERS = {
  recon:   { fac: 0, req: 'radar', cd: 110, r: 60, name: 'Recon Flight', tip: 'Reveals an area for 20 seconds.' },
  echelon: { fac: 1, say: 'i_s7', req: 'tech', cd: 240, r: 8, men: 2, armour: ['tank', 'ifv'], name: 'Second Echelon', tip: 'Reserves for free: a tank and an infantry vehicle leave your base for the place you choose, each with a squad riding on it.' },
  guard:   { fac: 2, say: 'i_s7', req: 'radar', cd: 230, r: 8, near: 16, men: ['rifle', 'rifle', 'at'], name: 'Home Guard', tip: 'Volunteers from the next village: two squads and an anti-tank team turn up beside any building of yours, or any strongpoint that you or an ally hold.' },
  para:    { req: 'tech', cd: 260, r: 10, name: 'Paratroopers', tip: 'Drops nineteen soldiers anywhere you have scouted.' },
  missile: { req: 'silo', cd: 330, r: 26, name: 'Ballistic Missile', tip: 'Flattens a wide area.' },
};
export const powersOf = (fac) => Object.keys(POWERS).filter((k) => POWERS[k].fac === undefined || POWERS[k].fac === fac);
export const FACTIONS = [
  { id: 'nato', name: 'NATO', full: 'NATO Northern Command', color: 0x3f7fd0 },
  { id: 'ussr', name: 'USSR', full: 'Soviet Northern Front', color: 0xc8372d },
  { id: 'nord', name: 'Nordic', full: 'Nordic Joint Command', color: 0xe0b23a },
];
// The armies of each side. They share the arsenal of their side; each brings its own flag, paint and one thing of its own (own)
export const NATIONS = [[
  { id: 'usa', name: 'United States', own: 'stealth' }, { id: 'gbr', name: 'Great Britain', own: 'harrier' }, { id: 'frg', name: 'West Germany', own: 'arv' }, { id: 'fra', name: 'France', own: 'redoubt' },
], [
  { id: 'sov', name: 'Soviet Union', own: 'tos' }, { id: 'csr', name: 'Czechoslovakia', own: 'dana' }, { id: 'gdr', name: 'East Germany', own: 'border' }, { id: 'pol', name: 'Poland', own: 'hoplite' },
], [
  { id: 'swe', name: 'Sweden', own: 'ikv' }, { id: 'fin', name: 'Finland', own: 'sav57' }, { id: 'nor', name: 'Norway', own: 'nm116' }, { id: 'den', name: 'Denmark', own: 'leo1' },
]];
// The number of an army, for everything that is drawn or heard: 0, 2, 4, 6 are those of NATO, 1, 3, 5, 7 those of the Pact, 8, 10, 12, 14 the Nordic ones. The lowest bit still says whether it comes from the east
export const armyOf = (p) => (!p ? 0 : p.faction < 2 ? p.faction : 8) + 2 * (p?.nat || 0), playerOf = (a) => a < 8 ? { faction: a & 1, nat: a >> 1 } : { faction: 2, nat: (a - 8) >> 1 }, ARMIES = () => NATIONS.flatMap((l, faction) => l.map((_, nat) => armyOf({ faction, nat })));
export const north = (a) => a >= 8, third = (a) => a > 7 ? 2 : a & 1 /* which of the three sides */, sideOf = (a) => a > 7 ? 8 : a & 1; // and the first army of that side
export const isOf = (d, fac) => d.fac === undefined || (Array.isArray(d.fac) ? d.fac.includes(fac) : d.fac === fac);
export const mayHave = (d, p) => isOf(d, p.faction) && (d.nat === undefined || d.nat === p.nat);
export const COLORS = [0x387fdc, 0xd2352a, 0xe6a826, 0x4ab263, 0x965cd4, 0x28b6b6, 0xdfe0d6, 0xe8742c, 0xe83ca6, 0x4038d8, 0x9ad8ff];
export const LEVELS = [
  { id: 0, name: 'Conscript', tip: 'Slow to react, but keeps sending small attacks. Earns 25% less.', income: .75 },
  { id: 1, name: 'Regular', tip: 'Attacks steadily with a good mix of troops. Earns 10% less.', income: .9 },
  { id: 2, name: 'Veteran', tip: 'Expands, counters your army, harasses trucks. Earns 15% extra.', income: 1.15 },
  { id: 3, name: 'Elite', tip: 'Several attacks at once, and the guns pick one target together. Earns 40% extra.', income: 1.4 },
];

// What a hit leaves in the ground: radius and depth in metres. From a radius of 1.6 on, soldiers can lie down in it.
export const homeOf = (type) => { const d = UNITS[type]; return d.role ? 'airport' : d.alt ? 'airfield' : d.cls === 'ship' ? 'yard' : d.cls === 'veh' ? 'factory' : 'barracks'; };
// where the planes stand in a hangar, seen from its door: metres to the side and back from its middle; half the length of a runway that is used
export const BAYS = [-5.85, 5.85], BAYZ = -.8, END = 21, PAVE = 8, UNEVEN = 1.7; // UNEVEN: how much ground may have to be moved under a part of an airfield, in metres of height
// places a unit takes up in a landing craft
export const sizeOf = (d) => d.cls === 'inf' ? 1 : d.cls === 'veh' ? 4 : 99;
