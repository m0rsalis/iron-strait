// THE BALANCE OF THE GAME. This is the only place where it is decided; everything else follows.
//   1. Change a number here.   2. node tools/balance/fit.mjs   works out the damage of every pair and writes src/sim/fit.js.   3. node tools/balance/page.mjs   writes docs/BALANCE.md.
//   test/matrix.test.mjs fails as soon as the game and this table say different things.
//
// TIME: seconds one attacker (a whole squad, a vehicle, a gun position) needs for one target in the open, from the front, that does not shoot back. '-': no use against it. '.': cannot aim at it.
// It is the middle of the two sides: a NATO rifle squad is a little better than its line says and a Soviet one a little worse, see FACTION_MOD.
//
// Where the numbers come from. Company of Heroes 2: equal squads 31 s with both of them shooting, medium tank against medium tank 22 to 40 s, the weaker one 39 to 58, heavy against heavy 46 to 81, an
// anti-tank gun needs four shots for a medium tank. Command & Conquer Generals: equal squads 11 s, tank against tank 14 s, heavy tank against tank 5 s. We stand between the two, nearer to the first:
//   nobody worth a squad is gone in less than five seconds, the right answer to something takes 6 to 15, equals take 16 to 28, a poor choice 40 to 90, and the wrong one achieves nothing.
export const COLS = ['rifle', 'mgun', 'at', 'flame', 'mortar', 'spec', 'aa', 'eng', 'jeep', 'truck', 'apc', 'ifv', 'spaa', 'td', 'arty', 'mlrs', 'tank', 'heavy', 'heli', 'lift', 'bunker', 'atgun', 'howpit', 'vulcan', 'gunfort'];
const T = `
          rifle mgun   at flame mortar spec   aa  eng  jeep truck  apc  ifv spaa   td arty mlrs  tank heavy  heli lift  bunker atgun howpit vulcan gunfort
rifle        16   12   11    12      8   26   11    3    40    45   90    -   80   80   50   40     -     -    65   70       -     -      -      -       -
mgun          9    8    7     8      6   16    7    2    18    22   45  110   40   40   26   20     -     -    22   24       -     -      -      -       -
at            -  120   90   100     60    -   90   40     7    11   12   16   12   12    9    7    20    38     .    .      40    40     40    110     130
flame         9    8    6     7      6   14    7    2    14    17   22   30   22   22   16   14    75   125     .    .      30    30     30     85     110
mortar       30   27   20    24     12   45   20    9    36    42   60   80   60   60   44   38   170   260     .    .      50    50     50    140     165
spec          6    5    5     5      4   10    5    2    32    40   70  170   60   60   45   35     -     -     .    .       -     -      -      -       -
aa            .    .    .     .      .    .    .    .     .     .    .    .    .    .    .    .     .     .    13   14       .     .      .      .       .
jeep         21   16   12    14      9   36   12    4    24    30   45   90   45   45   30   24     -     -    26   28       -     -      -      -       -
apc          21   16   12    14      9   36   12    4    24    30   42   85   42   45   30   24     -     -    26   28       -     -      -      -       -
ifv          14   11    8    10      6   22    8    3     8    11   13   17   13   13   10    7    38    75    20   23      50    50     50    130     150
spaa         17   13   10    11      7   26   10    3    17    22   27   40   27   27   19   16     -     -     7    9      90    90     90      -       -
td            -    -  120   130     70    -  120   30     6     7    8   12    8    8    7    6    12    24     .    .      40    40     40    110     130
arty         28   23   20    20     12   36   20    8    32    40   46   62   46   46   38   32   120   190     .    .      46    46     46    130     155
tank         23   17    9    14      7   34   11    3     4     7    8   10    7    8    7    5    24    50     .    .      32    32     32     95     115
heavy        15   11    7     9      5   22    8    3     4     5    6    7    6    7    6    4    15    30     .    .      20    20     20     65      78
heli         13   11    9    10      7   18    9    2     5     8    8   10    8    8    6    5    15    28     .    .      38    38     38      -       -
lift         16   12    9    10      6   22    9    3    30    36   52  100   52   52   34   28     -     -    24   28       -     -      -      -       -
bunker       11    8    6     8      5   17    6    2    14    19   26   48   26   26   18   14     -     -    12   14       .     .      .      .       .
atgun         -    -  130   140     60    -  130   40     4     8    8   12    8    8    6    4    15    30     .    .       .     .      .      .       .
howpit       25   22   18    21     11   34   18    7    32    42   50   66   48   48   40   34   140   220     .    .       .     .      .      .       .
vulcan        7    6    5     6      4   11    5    2     4     5    6    8    6    6    5    4    11    20     9   10       .     .      .      .       .
gunfort       8    7    6     7      5   13    6    2     4     5    6    8    6    6    5    4    11    21     8    9       .     .      .      .       .
sam           .    .    .     .      .    .    .    .     .     .    .    .    .    .    .    .     .     .     8   11       .     .      .      .       .`;
export const NEVER = 420; // what '-' means to the fitting: about seven minutes, so that after two and a half of them two thirds of the target are still there
const read = (T, cols) => Object.fromEntries(T.trim().split('\n').slice(1).map((l) => { const [a, ...v] = l.trim().split(/\s+/); if (v.length !== cols.length) throw new Error(a + ': ' + v.length + ' numbers'); return [a, Object.fromEntries(v.map((x, i) => [cols[i], x === '.' ? null : x === '-' ? NEVER : +x]))]; }));
export const TIME = read(T, COLS);
// The same at sea. Submarines sink what is big and slow, frigates hunt submarines, boats are quick and cheap, and the cruiser is the strongest ship there is, as long as somebody keeps submarines off it.
export const SEA_COLS = ['boat', 'sub', 'frigate', 'cruiser', 'heli'];
export const SEA = read(`
          boat  sub frigate cruiser heli
boat        22    .      75     170   12
sub          8    8      29      22    .
frigate     10    7      34     115   18
cruiser      8    .      19      50   16
heli        12    .      60     130    .`, SEA_COLS);
// PLANES come, do what they can with what they carry, and fly home. So: how many % of one target are gone after one flight that nobody disturbs. 100: all of it.
// The attack plane hunts vehicles and is of little use against walls. The bomber comes later, costs more and takes down buildings and strongpoints; the stealth bomber does it where there are guns. factory stands for all buildings of a base
export const AIR_COLS = ['rifle', 'at', 'ifv', 'spaa', 'arty', 'tank', 'heavy', 'bunker', 'atgun', 'vulcan', 'gunfort', 'sam', 'factory', 'frigate', 'cruiser'];
export const AIR = read(`
          rifle   at  ifv spaa arty tank heavy bunker atgun vulcan gunfort sam factory frigate cruiser
cas          75   85  100   80  100   80    50     60    60     20      18  50      45      45      20
bomber       90   90   70   90  100   50    30    100   100     50      45 100      80      40      22
stealth      70   70   70   75   90   45    30    100   100     60      55 100      75      40      22`, AIR_COLS);
export const AIR_LOOSE = 15; // the game may be off by so many points
// everything together, for the tools
export const FULL = structuredClone(TIME); for (const a in SEA) FULL[a] = { ...FULL[a], ...Object.fromEntries(Object.entries(SEA[a]).filter(([b]) => FULL[a]?.[b] === undefined)) };
// how far the game may be from it: this share, or one more shot
export const SLACK = .22;

// COVER: how many times longer somebody lasts than in the open and from the front, by what shoots at him. shot: bullets and light cannon, shell: tank guns and missiles, arc: howitzers and mortars, fire
export const KIND = { rifle: 'shot', mgun: 'shot', spec: 'shot', jeep: 'shot', apc: 'shot', ifv: 'shot', spaa: 'shot', lift: 'shot', bunker: 'shot', vulcan: 'shot', gunfort: 'shot', tank: 'shell', heavy: 'shell', at: 'shell', td: 'shell', mortar: 'arc', arty: 'arc', howpit: 'arc', flame: 'fire' };
export const COVER = {
  wood:   { shot: 1.9, shell: 1.7, arc: 1.3, fire: 1 },
  bags:   { shot: 1.9, shell: 1.7, arc: 1.3, fire: 1 },
  hole:   { shot: 2.4, shell: 2,   arc: 1.5, fire: 1.2 },
  trench: { shot: 2.9, shell: 2.3, arc: 1.6, fire: 1 },
  house:  { shot: 3,   shell: 1.7, arc: 1.7, fire: .6 },
  side: .7, rear: .47, berm: 1.4, pit: 2,
};
export const LOOSE = .3; // and how far the game may be from that

// WHO WINS when both of them shoot, and how it has to look afterwards. [attacker, target, how the target stands, who is left, at least and at most so many % of him]
export const MEET = [
  // equals: the better soldier wins, and not by much. Cover decides it
  ['rifle', 'rifle', 'open', '', 0, 45], ['rifle', 'rifle', 'hole', 'b', 30, 90], ['rifle', 'rifle', 'trench', 'b', 40, 95], ['rifle', 'rifle', 'house', 'b', 50, 100], ['rifle', 'rifle', 'wood', 'b', 10, 85], ['rifle', 'rifle', 'bags', 'b', 10, 85],
  ['tank', 'tank', 'front', '', 0, 45], ['tank', 'tank', 'berm', 'b', 10, 75], ['tank', 'tank', 'pit', 'b', 30, 90], ['tank', 'tank', 'rear', 'a', 20, 80], ['heavy', 'heavy', 'front', '', 0, 45], ['heavy', 'heavy', 'berm', 'b', 10, 75],
  // machine guns stop men in the open, and are stopped by armour
  ['mgun', 'rifle', 'open', 'a', 45, 100], ['rifle', 'mgun', 'open', 'b', 50, 100], ['rifle', 'mgun', 'hole', 'b', 70, 100], ['mgun', 'ifv', 'front', 'b', 70, 100], ['mgun', 'apc', 'front', 'b', 25, 90], ['mgun', 'tank', 'front', 'b', 90, 100],
  // a rocket team loses to a tank that sees it coming, and hurts it; dug in or from behind it is close, and from a house it wins
  ['tank', 'at', 'open', 'a', 20, 75], ['tank', 'at', 'hole', '', 0, 55], ['tank', 'at', 'trench', '', 0, 55], ['tank', 'at', 'house', 'b', 30, 100], ['at', 'tank', 'rear', '', 0, 35], ['at', 'tank', 'berm', 'b', 40, 95], ['rifle', 'at', 'open', 'a', 70, 100], ['at', 'ifv', 'front', 'b', 5, 85],
  // carriers support soldiers, they do not duel with tanks
  ['tank', 'ifv', 'front', 'a', 55, 95], ['ifv', 'tank', 'berm', 'b', 50, 100], ['ifv', 'rifle', 'open', 'a', 75, 100], ['td', 'tank', 'front', '', 0, 55], ['tank', 'td', 'front', 'a', 5, 85], ['ifv', 'apc', 'front', 'a', 60, 100], ['jeep', 'ifv', 'front', 'b', 75, 100],
  // positions hold against one attacker of the wrong kind and fall to the right one
  ['rifle', 'bunker', 'front', 'b', 85, 100], ['tank', 'bunker', 'front', 'a', 75, 100], ['tank', 'atgun', 'front', 'b', 35, 90], ['mortar', 'bunker', 'front', 'a', 60, 100], ['at', 'bunker', 'front', 'b', 60, 100], ['heavy', 'atgun', 'front', '', 0, 50],
  // at sea
  ['frigate', 'sub', 'front', 'a', 20, 90], ['sub', 'frigate', 'front', '', 0, 70], ['sub', 'cruiser', 'front', 'a', 30, 100], ['cruiser', 'frigate', 'front', 'a', 55, 100], ['frigate', 'boat', 'front', 'a', 60, 100], ['frigate', 'frigate', 'front', '', 0, 45],
  // from the air
  ['heli', 'tank', 'front', 'a', 40, 100], ['heli', 'spaa', 'front', 'b', 5, 90], ['aa', 'heli', 'front', '', 0, 90],
];

// WORTH THE UPGRADE. A better unit costs more, and often a building before it. So for the same money it has to give more than the plain one, or nobody has a reason to go for it.
// from, to. wins: what `to` has left at least when both meet for the same money, in % of the money. more: against these it does better than `from` on average, by at least `by` points.
// less: against no enemy in `all` does it do worse than `from` by more than this. A unit nobody can beat would be no choice either, so its weak spot stays: `weak` still wins against it for the same money
export const UP = [
  { from: 'tank', to: 'heavy', wins: 15, more: ['tank', 'ifv', 'mgun', 'flame'], by: 5, less: 15, all: ['rifle', 'mgun', 'at', 'flame', 'jeep', 'apc', 'ifv', 'td', 'tank', 'heli'], weak: ['at', 'td', 'heli'] },
  { from: 'rifle', to: 'spec', wins: 30, more: ['rifle', 'mgun', 'flame'], by: 40, less: 20, all: ['rifle', 'mgun', 'at', 'flame', 'jeep', 'apc', 'ifv', 'td', 'tank', 'heavy'], weak: ['jeep', 'apc', 'ifv', 'tank'] },
  { from: 'jeep', to: 'apc', wins: 20, more: ['rifle', 'mgun', 'spaa'], by: 10, less: 15, all: ['rifle', 'mgun', 'at', 'flame', 'apc', 'ifv', 'td', 'tank', 'heavy', 'heli'], weak: ['ifv', 'td', 'tank'] },
  { from: 'apc', to: 'ifv', wins: 30, more: ['apc', 'ifv', 'td', 'tank', 'heavy'], by: 25, less: 30, all: ['rifle', 'mgun', 'at', 'flame', 'jeep', 'apc', 'td', 'tank', 'heavy'], weak: ['tank'] },
  // at sea
  { from: 'frigate', to: 'cruiser', wins: 15, more: ['boat', 'frigate', 'heli'], by: 0, less: 30, all: ['boat', 'frigate', 'heli'], weak: ['sub'] },
  { from: 'boat', to: 'frigate', wins: 20, more: ['boat', 'sub', 'frigate'], by: 40, less: 30, all: ['boat', 'frigate', 'sub'], weak: ['cruiser'] },
  // positions do not meet each other: what counts is what is left of them when the same money walks up to them
  { from: 'bunker', to: 'vulcan', more: ['ifv', 'tank', 'heavy'], by: 60, less: 25, all: ['rifle', 'mgun', 'at', 'flame', 'spec', 'apc', 'ifv', 'tank', 'heavy'], weak: ['mortar'] },
  { from: 'bunker', to: 'gunfort', more: ['ifv', 'tank', 'heavy'], by: 60, less: 30, all: ['rifle', 'mgun', 'at', 'flame', 'spec', 'apc', 'ifv', 'tank', 'heavy'], weak: ['mortar'] },
  { from: 'atgun', to: 'vulcan', more: ['rifle', 'mgun', 'at', 'spec'], by: 60, less: 30, all: ['rifle', 'mgun', 'at', 'ifv', 'tank', 'heavy'], weak: ['mortar'] },
  { from: 'atgun', to: 'gunfort', more: ['rifle', 'mgun', 'at', 'spec'], by: 60, less: 30, all: ['rifle', 'mgun', 'at', 'ifv', 'tank', 'heavy'], weak: ['mortar'] },
];
