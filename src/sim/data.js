// Static game data. Distances in metres, times in seconds. No rendering code in src/sim.
export const CELL = 4;
export const DT = 0.05;

// Damage multiplier per warhead against each armour class.
export const WARHEAD = {
  bullet: { inf: 1, light: .35, heavy: .06, air: .3, bldg: .1 },
  hmg:    { inf: 1, light: .6, heavy: .12, air: .7, bldg: .2 },
  auto:   { inf: .9, light: 1, heavy: .35, air: .7, bldg: .45 },
  ap:     { inf: .3, light: 1, heavy: 1, air: 0, bldg: .7 },
  heat:   { inf: .15, light: 1.05, heavy: 1.25, air: .8, bldg: .55 },
  he:     { inf: 1.1, light: .8, heavy: .5, air: 0, bldg: 1 },
  rocket: { inf: 1, light: .9, heavy: .55, air: 0, bldg: 1.1 },
  sam:    { inf: 0, light: 0, heavy: 0, air: 1, bldg: 0 },
  demo:   { inf: 1, light: 1, heavy: 1, air: 0, bldg: 1 },
};

// p: hitscan | shell | missile | arc.   g/a: can hit ground / air
const W = (o) => ({ g: 1, a: 0, burst: 1, gap: .12, spread: 0, splash: 0, min: 0, ...o });
export const WEAPONS = {
  rifle:  W({ p: 'hitscan', wh: 'bullet', dmg: 11, cd: .95, burst: 2, range: 24, snd: 'rifle', a: 1 }),
  mg:     W({ p: 'hitscan', wh: 'hmg', dmg: 9, cd: .9, burst: 4, gap: .09, range: 26, snd: 'mg', a: 1 }),
  sniper: W({ p: 'hitscan', wh: 'bullet', dmg: 110, cd: 2.2, range: 40, snd: 'sniper' }),
  at:     W({ p: 'missile', wh: 'heat', dmg: 85, cd: 3.6, range: 32, speed: 45, snd: 'launch', prio: 'veh' }),
  manpad: W({ p: 'missile', wh: 'sam', dmg: 95, cd: 3, range: 46, speed: 70, g: 0, a: 1, snd: 'launch' }),
  auto:   W({ p: 'hitscan', wh: 'auto', dmg: 15, cd: 1.15, burst: 3, gap: .13, range: 29, snd: 'auto', a: 1 }),
  atgm:   W({ p: 'missile', wh: 'heat', dmg: 90, cd: 7, range: 36, speed: 45, snd: 'launch', prio: 'veh' }),
  gun:    W({ p: 'shell', wh: 'ap', dmg: 78, cd: 2.5, range: 31, speed: 160, splash: 2, snd: 'cannon', prio: 'veh' }),
  gunS:   W({ p: 'shell', wh: 'ap', dmg: 74, cd: 2.55, range: 30, speed: 160, splash: 2, snd: 'cannon', prio: 'veh' }),
  flak:   W({ p: 'hitscan', wh: 'auto', dmg: 13, cd: .55, burst: 4, gap: .05, range: 42, a: 1, snd: 'flak', prio: 'air' }),
  how:    W({ p: 'arc', wh: 'he', dmg: 120, cd: 5.5, range: 82, min: 18, speed: 45, splash: 6.5, spread: 3.2, snd: 'howitzer', prio: 'bldg' }),
  mlrs:   W({ p: 'arc', wh: 'rocket', dmg: 48, cd: 13, burst: 10, gap: .22, range: 92, min: 24, speed: 55, splash: 5.5, spread: 7, snd: 'rocket', prio: 'bldg' }),
  heli:   W({ p: 'missile', wh: 'heat', dmg: 62, cd: 1.9, burst: 2, gap: .25, range: 32, speed: 55, snd: 'launch', prio: 'veh' }),
  bunker: W({ p: 'hitscan', wh: 'hmg', dmg: 13, cd: .75, burst: 5, gap: .08, range: 31, snd: 'mg', a: 1 }),
  atEmp:  W({ p: 'missile', wh: 'heat', dmg: 115, cd: 2.6, range: 40, speed: 55, snd: 'launch', prio: 'veh' }),
  sam:    W({ p: 'missile', wh: 'sam', dmg: 130, cd: 2.4, range: 62, speed: 85, g: 0, a: 1, snd: 'launch' }),
};

// cls: inf | veh | air.  loc: foot | wheel | track | air
const U = (o) => ({ kind: 'u', sight: 34, r: 1.9, turn: 3, w: [], req: [], ...o });
export const UNITS = {
  rifle:  U({ cls: 'inf', loc: 'foot', armor: 'inf', hp: 110, cost: 200, speed: 5.2, r: .7, turn: 12, w: ['rifle'], garrison: 1, name: ['Rifleman', 'Motostrelok'], tip: 'Basic infantry. Cheap, garrisons houses.' }),
  at:     U({ cls: 'inf', loc: 'foot', armor: 'inf', hp: 95, cost: 300, speed: 4.6, r: .7, turn: 12, w: ['at'], garrison: 1, name: ['Dragon Team', 'RPG Grenadier'], tip: 'Anti-tank missile. Weak against infantry.' }),
  aa:     U({ cls: 'inf', loc: 'foot', armor: 'inf', hp: 95, cost: 300, speed: 4.8, r: .7, turn: 12, w: ['manpad'], req: ['radar'], name: ['Stinger Team', 'Strela Team'], tip: 'Shoulder-fired anti-air missile. Air targets only.' }),
  eng:    U({ cls: 'inf', loc: 'foot', armor: 'inf', hp: 80, cost: 500, speed: 5, r: .7, turn: 12, eng: 1, name: ['Engineer', 'Sapper'], tip: 'Captures buildings and oil pumps. Repairs your own.' }),
  spec:   U({ cls: 'inf', loc: 'foot', armor: 'inf', hp: 170, cost: 900, speed: 6, r: .7, turn: 12, w: ['sniper'], sight: 44, demo: 1200, garrison: 1, heal: 3, req: ['tech'], name: ['Ranger Recon', 'Spetsnaz'], tip: 'Long-range rifle. Right-click a building to blow it up.' }),
  truck:  U({ cls: 'veh', loc: 'wheel', armor: 'light', hp: 600, cost: 1000, speed: 11, r: 2.2, turn: 2.6, harv: 500, req: ['depot'], name: ['M923 Supply Truck', 'Ural Supply Truck'], tip: 'Hauls supplies to a depot.' }),
  jeep:   U({ cls: 'veh', loc: 'wheel', armor: 'light', hp: 300, cost: 450, speed: 17, r: 1.7, turn: 4, w: ['mg'], turret: 5, sight: 44, name: ['HMMWV Scout', 'BRDM Scout'], tip: 'Fast scout with a heavy machine gun.' }),
  ifv:    U({ cls: 'veh', loc: 'track', armor: 'light', hp: 460, cost: 800, speed: 11.5, turn: 2.8, w: ['auto', 'atgm'], turret: 3.2, name: ['M2 Bradley', 'BMP-2'], tip: 'Autocannon and missiles. Good all-rounder.' }),
  tank:   U({ cls: 'veh', loc: 'track', armor: 'heavy', hp: 740, cost: 950, speed: 9.5, r: 2.2, turn: 2.2, w: ['gun'], turret: 2.2, crush: 1, name: ['M1 Abrams', 'T-72'], tip: 'Main battle tank. Crushes infantry.' }),
  spaa:   U({ cls: 'veh', loc: 'track', armor: 'light', hp: 420, cost: 700, speed: 11, w: ['flak'], turret: 5, req: ['radar'], name: ['M163 VADS', 'ZSU-23-4 Shilka'], tip: 'Rapid-fire anti-air gun. Also shreds infantry.' }),
  arty:   U({ cls: 'veh', loc: 'track', armor: 'light', hp: 380, cost: 1100, speed: 7.5, turn: 1.8, r: 2.2, w: ['how'], turret: 1.4, still: 1, req: ['radar'], name: ['M109 Howitzer', '2S3 Akatsiya'], tip: 'Long-range howitzer. Must stop to fire. Keep it guarded.' }),
  mlrs:   U({ cls: 'veh', loc: 'track', armor: 'light', hp: 340, cost: 1500, speed: 9, turn: 2, r: 2.2, w: ['mlrs'], turret: 1.6, still: 1, req: ['tech'], name: ['M270 MLRS', 'BM-21 Grad'], tip: 'Rocket barrage that saturates a wide area.' }),
  mcv:    U({ cls: 'veh', loc: 'wheel', armor: 'heavy', hp: 1100, cost: 3000, speed: 7, r: 2.6, turn: 1.6, deploy: 'hq', req: ['tech'], name: ['Mobile Command', 'Mobile Command'], tip: 'Press D to deploy into a new Command HQ.' }),
  heli:   U({ cls: 'air', loc: 'air', armor: 'air', hp: 360, cost: 1300, speed: 21, r: 2.4, turn: 2.6, w: ['heli'], ammo: 12, alt: 13, sight: 42, name: ['AH-64 Apache', 'Mi-24 Hind'], tip: 'Tank hunter. Rearms at an airfield.' }),
};
// Faction flavour: [NATO, USSR] multipliers. NATO sees and shoots further, USSR is cheaper and tougher.
export const FACTION_MOD = {
  tank: [{ range: 1.08, cost: 1.08 }, { cost: .94, hp: 1.03 }],
  ifv: [{ hp: 1.08 }, { cost: .94, speed: 1.08 }],
  rifle: [{ range: 1.08 }, { cost: .9 }],
  mlrs: [{ dmg: 1.12 }, { cost: .85 }],
  heli: [{ range: 1.08 }, { hp: 1.15 }],
  arty: [{ range: 1.05 }, { hp: 1.1 }],
};
export function unitDef(type, fac) {
  const d = UNITS[type], m = FACTION_MOD[type]?.[fac];
  if (!m) return d;
  const key = '_' + fac;
  if (!d[key]) Object.defineProperty(d, key, { value: { ...d, cost: Math.round(d.cost * (m.cost || 1) / 10) * 10, hp: Math.round(d.hp * (m.hp || 1)), speed: d.speed * (m.speed || 1), rangeMul: m.range || 1, dmgMul: m.dmg || 1 } });
  return d[key];
}

// w,h in cells. pow > 0 makes power, < 0 uses it. tab: s(tructures) | d(efence)
const B = (o) => ({ kind: 'b', armor: 'bldg', sight: 30, req: [], w: 3, h: 3, tab: 's', wp: [], ...o });
export const BUILDINGS = {
  hq:      B({ w: 4, h: 4, hp: 2600, cost: 3000, pow: 0, sight: 44, name: 'Command HQ', tip: 'Heart of your base. Lose it and you cannot build.' }),
  power:   B({ w: 3, h: 2, hp: 800, cost: 700, pow: 150, req: ['hq'], name: 'Generator', tip: 'Supplies electrical power.' }),
  depot:   B({ w: 4, h: 3, hp: 1300, cost: 1900, pow: -40, req: ['power'], name: 'Supply Depot', tip: 'Trucks unload here. Comes with one truck.' }),
  barracks:B({ w: 3, h: 2, hp: 900, cost: 500, pow: -15, req: ['power'], prod: 'inf', name: 'Barracks', tip: 'Trains infantry.' }),
  factory: B({ w: 5, h: 4, hp: 1600, cost: 2000, pow: -40, req: ['depot', 'barracks'], prod: 'veh', name: 'Vehicle Works', tip: 'Builds vehicles.' }),
  radar:   B({ w: 2, h: 2, hp: 850, cost: 1000, pow: -45, req: ['depot'], sight: 58, name: 'Radar Station', tip: 'Turns on the tactical map. Unlocks recon flights.' }),
  airfield:B({ w: 5, h: 4, hp: 1000, cost: 1100, pow: -30, req: ['radar', 'factory'], prod: 'air', name: 'Airbase', tip: 'Builds and rearms helicopters. Unlocks air strikes.' }),
  repair:  B({ w: 3, h: 3, hp: 1000, cost: 800, pow: -20, req: ['factory'], name: 'Field Workshop', tip: 'Repairs vehicles parked nearby.' }),
  tech:    B({ w: 3, h: 3, hp: 1000, cost: 2000, pow: -80, req: ['radar', 'factory'], name: 'Division HQ', tip: 'Unlocks top-tier units and paratroopers.' }),
  silo:    B({ w: 3, h: 3, hp: 1400, cost: 5000, pow: -120, req: ['tech'], limit: 1, name: 'Missile Site', tip: 'Theatre ballistic missile. Everyone on the map gets a warning.' }),
  bunker:  B({ w: 1, h: 1, hp: 650, cost: 500, pow: 0, tab: 'd', wp: ['bunker'], turret: 6, req: ['barracks'], name: 'MG Bunker', tip: 'Stops infantry. Needs no power.' }),
  atgun:   B({ w: 1, h: 1, hp: 700, cost: 900, pow: -20, tab: 'd', wp: ['atEmp'], turret: 3, req: ['barracks'], name: 'ATGM Post', tip: 'Anti-tank missiles. Needs power.' }),
  sam:     B({ w: 2, h: 2, hp: 700, cost: 900, pow: -30, tab: 'd', wp: ['sam'], turret: 4, req: ['radar'], name: 'SAM Battery', tip: 'Long-range anti-air missiles. Needs power.' }),
  // neutral
  oil:     B({ w: 2, h: 2, hp: 900, cost: 1000, tab: '', neutral: 1, income: 5, sight: 20, name: 'Oil Pump', tip: 'Capture with an engineer for steady income.' }),
  house:   B({ w: 2, h: 2, hp: 700, cost: 400, tab: '', neutral: 1, slots: 5, sight: 26, name: 'Farmhouse', tip: 'Infantry can take cover inside.' }),
  house2:  B({ w: 3, h: 2, hp: 850, cost: 400, tab: '', neutral: 1, slots: 6, sight: 26, name: 'Village House', tip: 'Infantry can take cover inside.' }),
  barn:    B({ w: 3, h: 2, hp: 600, cost: 300, tab: '', neutral: 1, slots: 4, sight: 24, name: 'Barn', tip: 'Infantry can take cover inside.' }),
  church:  B({ w: 3, h: 3, hp: 1200, cost: 500, tab: '', neutral: 1, slots: 8, sight: 40, name: 'Church', tip: 'Infantry can take cover inside. The tower sees far.' }),
};
for (const [k, v] of Object.entries(UNITS)) v.id = k;
for (const [k, v] of Object.entries(BUILDINGS)) v.id = k;

export const POWERS = {
  recon:   { req: 'radar', cd: 110, r: 38, name: 'Recon Flight', tip: 'Reveals an area for 20 seconds.' },
  strike:  { req: 'airfield', cd: 200, r: 14, name: 'Air Strike', tip: 'Ground-attack jets hit a strip.' },
  para:    { req: 'tech', cd: 260, r: 10, name: 'Paratroopers', tip: 'Drops eight soldiers anywhere you have scouted.' },
  missile: { req: 'silo', cd: 330, r: 26, name: 'Ballistic Missile', tip: 'Flattens a wide area.' },
};
export const FACTIONS = [
  { id: 'nato', name: 'NATO', full: 'NATO Northern Command', color: 0x3f7fd0 },
  { id: 'ussr', name: 'USSR', full: 'Soviet Northern Front', color: 0xc8372d },
];
export const COLORS = [0x3f7fd0, 0xc8372d, 0xd9a02b, 0x4fa35a, 0x8a5fc0, 0x30a7a7];
export const LEVELS = [
  { id: 0, name: 'Conscript', tip: 'Slow to react and attacks in small groups. Earns 35% less.', income: .65 },
  { id: 1, name: 'Regular', tip: 'Plays a solid standard game with equal income.', income: 1 },
  { id: 2, name: 'Veteran', tip: 'Expands, counters your army, harasses trucks. Earns 15% extra.', income: 1.15 },
  { id: 3, name: 'Elite', tip: 'Relentless, multi-pronged and focuses fire. Earns 40% extra.', income: 1.4 },
];
