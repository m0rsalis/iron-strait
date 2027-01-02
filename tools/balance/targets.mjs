// THE BALANCE OF THE GAME. This is the only place where it is decided; everything else follows.
//   1. Change a number here.   2. node tools/balance/fit.mjs   works out the damage of every pair and writes src/sim/fit.js.   3. node tools/balance/page.mjs   writes docs/BALANCE.md.
//   test/matrix.test.mjs fails as soon as the game and this table say different things.
//
// TIME: seconds one attacker (a whole squad, a vehicle, a gun position) needs for one target in the open, from the front, that does not shoot back. '-': no use against it. '.': cannot aim at it, or it is counted in % further down.
// factory stands for every building of a base that has no guns.
// It is the middle of the two sides: a NATO rifle squad is a little better than its line says and a Soviet one a little worse, see FACTION_MOD.
//
// Where the numbers come from. Company of Heroes 2: equal squads 31 s with both of them shooting, medium tank against medium tank 22 to 40 s, the weaker one 39 to 58, heavy against heavy 46 to 81, an
// anti-tank gun needs four shots for a medium tank. Command & Conquer Generals: equal squads 11 s, tank against tank 14 s, heavy tank against tank 5 s. We stand between the two, nearer to the first:
//   nobody worth a squad is gone in less than five seconds, the right answer to something takes 6 to 15, equals take 16 to 28, a poor choice 40 to 90, and the wrong one achieves nothing.
export const COLS = ['rifle', 'mgun', 'at', 'flame', 'mortar', 'spec', 'aa', 'eng', 'jeep', 'truck', 'apc', 'ifv', 'spaa', 'td', 'arty', 'mlrs', 'tank', 'heavy', 'heli', 'lift', 'bunker', 'atgun', 'howpit', 'vulcan', 'gunfort', 'factory'];
const T = `
          rifle  mgun   at  flame  mortar  spec   aa  eng  jeep  truck  apc  ifv  spaa  td  arty  mlrs  tank  heavy  heli  lift  bunker  atgun  howpit  vulcan  gunfort  factory
rifle        16    12   11     12       8    26   11    3    40     27   90    -    80  80    50    40     -      -    65    70       -      -       -       -        -        -
mgun          9     8    7      8       6    16    7    2    18     13   45  110    40  40    26    20     -      -    22    24       -      -       -       -        -        -
at           42    34   28     33      21    70   28    9     7      7   12   16    12  12     9     7    18     33     .     .      40     40      40     110      130       40
flame         9     8    6      7       6    14    7    2    14     10   22   30    22  22    16    14    75    125     .     .      30     30      30      85      110       28
mortar       30    27   20     24      12    45   20    9    36     25   60   80    60  60    44    38   170    260     .     .      50     50      50     140      165       45
spec          6     5    5      5       4    10    5    2    32     24   70  170    60  60    45    35     -      -     .     .       -      -       -       -        -        .
aa           42    34   28     33      21    70   28    9     .      .    .    .     .   .     .     .     .      .    13    14       .      .       .       .        .        .
jeep         21    16   12     14       9    36   12    4    24     18   45   90    45  45    30    24     -      -    26    28       -      -       -       -        -        -
apc          21    16   12     14       9    36   12    4    24     18   42   85    42  45    30    24     -      -    26    28       -      -       -       -        -        -
ifv          14    11    8     10       6    22    8    3     8      7   13   17    13  13    10     7    26     48    20    23      50     50      50     130      150       50
spaa         17    13   10     11       7    26   10    3    17     13   27   40    27  27    19    16     -      -   4.5   5.5      90     90      90       -        -       90
td            -     -  120    130      70     -  120   30     6      6    6   12     6   6     7     6    11     25     .     .      40     40      40     110      130       28
arty         28    23   20     20      12    36   20    8    32     24   46   62    46  46    38    32   120    190     .     .      46     46      46     130      155       55
tank         23    17    9     14       7    34   11    3     4      4    8   10     7   8     7     5    15     32     .     .      32     32      32      95      115       36
heavy        15    11    7      9       5    22    8    3     4      3    6    7     6   7     6     4    10     20     .     .      20     20      20      65       78       25
heli         13    11    9     10       7    18    9    2     5      5    8   10     8   8     6     5    10     19     .     .      38     38      38       -        -       35
lift         16    12    9     10       6    22    9    3    30     22   52  100    52  52    34    28     -      -    24    28       -      -       -       -        -        -
bunker       11     8    6      8       5    17    6    2    14     11   26   48    26  26    18    14     -      -    12    14       .      .       .       .        .        .
atgun         -     -  130    140      60     -  130   40     4      5    8   12     8   8     6     4    13     26     .     .       .      .       .       .        .        .
howpit       25    22   18     21      11    34   18    7    32     25   50   66    48  48    40    34   140    220     .     .       .      .       .       .        .        .
vulcan        7     6    5      6       4    11    5    2     4      3    6    8     6   6     5     4    11     20     7     8       .      .       .       .        .        .
gunfort       8     7    6      7       5    13    6    2     4      3    6    8     6   6     5     4    11     21     8     9       .      .       .       .        .        .
sam           .     .    .      .       .     .    .    .     .      .    .    .     .   .     .     .     .      .    10    11       .      .       .       .        .        .
harrier      15    11   10      9       6    22   10    3     7      5    9   13    10  10     7     6     .      .     .     .       .      .       .       .        .        .
hoplite      14    10    8      9       8    30    8    4     9      8   14   40    14  14    11    10     .      .    60    70       .      .       .       .        .        .
arv          22    16   12     14       9    36   12    4    28     22   50   95    50  50    34    28     -      -    28    30       -      -       -       .        -        -
border       10     7    6      7       5    15    6    2    13     11   24   45    24  24    17    13     -      -    11    13       .      .       .       .        .        .
redoubt      15    14   12     13       7    22   12    4    18     13   26   34    25  25    21    18    75    120     .     .       .      .       .       .        .        .
ikv          25    18   10     15       8    36   12    3     4      4    9   11     8   9     8     5    19     42     .     .      36     36      36     110      135       40
nm116        26    19   11     16       8    38   13    3     5      5   10   13     9  10     9     7    22     50     .     .      40     40      40     120      145       44
leo1         21    16    9     13       7    32   10    3     4      4    7    9     6   7     6     5    14     30     .     .      30     30      30      90      110       34
sav57        15    12    9     10       7    24    9    3    10      8   16   22    16  16    12    10    60    140     6     7      60     60      60     170      200       60
dome         10     9    7      9       6    16    7    3     5      3    6    8   4.5   5     5     6    12     23    10    11       .      .       .       .        .        .`;
export const NEVER = 420; // what '-' means to the fitting: about seven minutes, so that after two and a half of them two thirds of the target are still there
const read = (T, cols) => Object.fromEntries(T.trim().split('\n').slice(1).map((l) => { const [a, ...v] = l.trim().split(/\s+/); if (v.length !== cols.length) throw new Error(a + ': ' + v.length + ' numbers'); return [a, Object.fromEntries(v.map((x, i) => [cols[i], x === '.' ? null : x === '-' ? NEVER : +x]))]; }));
export const TIME = read(T, COLS);
// The same at sea. Submarines sink what is big and slow, frigates hunt submarines, boats are quick and cheap, and the cruiser is the strongest ship there is, as long as somebody keeps submarines off it.
export const SEA_COLS = ['boat', 'sub', 'frigate', 'cruiser', 'heli', 'lander', 'rhib', 'sweep'];
export const SEA = read(`
          boat  sub  frigate  cruiser  heli  lander  rhib  sweep
boat        12    .       36      105    12      28     5     16
sub          8    8       29       22     .       9     .      8
frigate     10    7       34      115    18      25     8     11
cruiser      8    .       19       50    16      22     8     10
heli        12    .       46      130     .      35     7     16
harrier     15    .        .        .     .      40     7     16
hoplite     40    .        .        .    74      80    10     34
lander     110    .        -        -    26     200    22     80
rhib       110    .        -        -    26     200    22     80
sweep       42    .      260        -    17      75     9     38`, SEA_COLS);
// Ships that fire at what stands on the shore. They are strong there, as long as nobody has built guns against them
export const COAST_COLS = ['rifle', 'at', 'jeep', 'ifv', 'tank', 'heavy', 'arty', 'bunker', 'atgun', 'gunfort', 'vulcan', 'factory'];
export const COAST = read(`
          rifle  at  jeep  ifv  tank  heavy  arty  bunker  atgun  gunfort  vulcan  factory
boat         12   8    10   30   100    180    18      50     50      180     150       55
frigate      13   9     8   16    40     75    10      28     28       85      85       35
cruiser      11   8     7   12    28     50     9      10     10       42      42       20
lander       21  12    28   85     -      -    30       -      -        -       -        -
rhib         21  12    28   85     -      -    30       -      -        -       -        -
sweep        13   8    13   38     -      -    20       -      -        -       -        -`, COAST_COLS);
// and the shore that fires back
export const SHORE_COLS = ['rhib', 'lander', 'sweep', 'boat', 'frigate', 'cruiser'];
export const SHORE = read(`
          rhib  lander  sweep  boat  frigate  cruiser
mgun        12       -     93   100        -        -
at           8      40     17    20       65      140
ifv          8      45     19    20       65      140
spaa        11      55     24    24       80      170
td           7      28     11    12       42       95
tank         7      38     16    17       55      120
heavy        5      26     11    11       38       80
arty        24     110     50    55      160      300
bunker       9     150     62    65        -        -
atgun        7      31     13    11       45      100
howpit      22     110     50    50      150      280
vulcan       5      17      7     7       24       52
gunfort      6      26     11    10       36       80
redoubt     14      57     24    25       88      190
ikv          8    42     17    18       60      135
nm116        9    46     19    20       68      150
leo1         7    36     15    16       52      115
sav57       10    50     18    18       75      160
dome         3    22      9     9       30       66`, SHORE_COLS);
// PLANES come, do what they can with what they carry, and fly home. So: how many % of one target are gone after one flight that nobody disturbs. 100: all of it.
// The attack plane hunts vehicles and is of little use against walls. The bomber comes later, costs more and takes down buildings and strongpoints; the stealth bomber does it where there are guns. factory stands for all buildings of a base
export const AIR_COLS = ['rifle', 'at', 'truck', 'ifv', 'spaa', 'arty', 'tank', 'heavy', 'bunker', 'atgun', 'vulcan', 'gunfort', 'sam', 'factory', 'frigate', 'cruiser'];
export const AIR = read(`
          rifle  at  truck  ifv  spaa  arty  tank  heavy  bunker  atgun  vulcan  gunfort  sam  factory  frigate  cruiser
cas          62  85    100  100    60   100    80     50      60     60      20       18   50       45       45       20
bomber       90  90    100   70    90   100    50     30     100    100      50       45  100       80       40       22
stealth      70  70    100   70    75    90    45     30     100    100       .       55  100       75       40       22`, AIR_COLS);
// Fighters hunt what flies, one flight as well. 0: the stealth bomber is not seen by them. Two fighters are equals, so half of the time it is the other one
export const HUNT_COLS = ['heli', 'lift', 'harrier', 'hoplite', 'cas', 'bomber', 'stealth', 'fighter'];
export const HUNT = read(`
          heli lift harrier hoplite cas bomber stealth fighter
fighter    100  100     100     100  90    100       0      60`, HUNT_COLS);
// What crossing one air defence costs a plane: it attacks something right beside it and flies home. How many % of the plane are gone, on average; many come home without a scratch and some do not come home
export const GUARD_COLS = ['cas', 'bomber', 'stealth'];
export const GUARD = read(`
          cas  bomber  stealth
aa         35      45       20
spaa       75      85       30
sam        70      90       50
vulcan     60      70        .
gunfort    12      12        6
bunker     12      12        6
border     12      12        6
sav57      60      72       26
dome       12      12        6
boat       25      30       12
frigate    60      70       40
cruiser    60      70       40`, GUARD_COLS);
// SALVOS. These fire once and then load for 20 to 70 seconds, so seconds say little. How many % of one target are gone after one salvo at somebody who does not get out of the way.
// The rocket truck covers ground, the TOS burns out whoever digs in, the DANA is a howitzer that is gone before the answer comes, and the big missile is for guns, artillery and positions, from half a map away
export const SALVO_COLS = ['rifle', 'at', 'mortar', 'jeep', 'apc', 'ifv', 'arty', 'mlrs', 'tank', 'heavy', 'bunker', 'atgun', 'howpit', 'gunfort', 'vulcan', 'factory'];
export const SALVO = read(`
          rifle   at mortar jeep  apc  ifv arty mlrs tank heavy bunker atgun howpit gunfort vulcan factory
mlrs         55   70     80   60   48   38   60   62   14     8     55    55     60      22     22      45
scud         95  100    100   80   60   50   75   75   30    18     45    45     50      16     16      35
tos          95  100    100  100   80   60   90   90   22    12     65    65     65       .     22      45
dana         65   75     85   50   34   25   45   50   12     7     38    38     38       .     14      30`, SALVO_COLS);
// ONE LOAD. The jet that hovers and the light gunship are empty after 30 and 14 seconds and fly home. How many % of a hard target they take with one load of ammunition
export const LOAD_COLS = ['tank', 'heavy', 'bunker', 'atgun', 'howpit', 'gunfort', 'vulcan', 'factory', 'frigate', 'cruiser'];
export const LOAD = read(`
          tank heavy bunker atgun howpit gunfort vulcan factory frigate cruiser
harrier     75    42     45    45     45      12      .      45      40      18
hoplite     15     8     28    28     28       .      8      25      10       5`, LOAD_COLS);
// everything that is counted in % and not in seconds, by the kind of fight in src/range.js
export const SHARE = { sortie: { ...AIR, ...HUNT }, guard: GUARD, salvo: SALVO, load: LOAD };
export const AIR_LOOSE = 15; // the game may be off by so many points
// Whoever has no column of their own takes as much as somebody of the same build, in proportion to the health bars. bite.js follows this list. SOFTER: and so many times of that under direct fire, because of size and armour
export const ALIKE = { ambu: 'jeep', fixer: 'truck', mlay: 'apc', scud: 'mlrs', dana: 'arty', tos: 'tank', arv: 'tank', mcv: 'heavy', harrier: 'heli', hoplite: 'heli', sam: 'atgun', abm: 'atgun', border: 'bunker', redoubt: 'gunfort', ikv: 'ifv', nm116: 'ifv', sav57: 'spaa', leo1: 'tank', dome: 'gunfort' }, SOFTER = { tos: .7, scud: 1.35 };
// everything together, for the tools
export const FULL = structuredClone(TIME); for (const M of [SEA, COAST, SHORE]) for (const a in M) for (const b in M[a]) (FULL[a] ??= {})[b] ??= M[a][b];
FULL.sam.harrier = 6; // it carries half the flares of a helicopter
// how far the game may be from it: this share, or one more shot
export const SLACK = .22;

// COVER: how many times longer somebody lasts than in the open and from the front, by what shoots at him. shot: bullets and light cannon, shell: tank guns and missiles, arc: howitzers and mortars, fire
export const KIND = { rifle: 'shot', mgun: 'shot', spec: 'shot', jeep: 'shot', apc: 'shot', ifv: 'shot', spaa: 'shot', lift: 'shot', bunker: 'shot', vulcan: 'shot', gunfort: 'shot', arv: 'shot', border: 'shot', tank: 'shell', heavy: 'shell', at: 'shell', td: 'shell', mortar: 'arc', arty: 'arc', howpit: 'arc', redoubt: 'arc', flame: 'fire', ikv: 'shell', nm116: 'shell', leo1: 'shell', sav57: 'shot', dome: 'shell' };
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
  ['tank', 'ifv', 'front', 'a', 30, 85], ['ifv', 'tank', 'berm', 'b', 50, 100], ['ifv', 'rifle', 'open', 'a', 75, 100], ['td', 'tank', 'front', '', 0, 55], ['tank', 'td', 'front', 'a', 5, 85], ['ifv', 'apc', 'front', 'a', 60, 100], ['jeep', 'ifv', 'front', 'b', 75, 100],
  // dug in they hold against their like, and a tank still beats a carrier. A tank destroyer in its pit just about stops one
  ['ifv', 'ifv', 'berm', 'b', 10, 60], ['tank', 'ifv', 'berm', 'a', 5, 50], ['td', 'td', 'berm', 'b', 20, 75], ['tank', 'td', 'berm', 'b', 0, 45],
  // positions hold against one attacker of the wrong kind and fall to the right one
  ['rifle', 'bunker', 'front', 'b', 85, 100], ['tank', 'bunker', 'front', 'a', 75, 100], ['tank', 'atgun', 'front', 'b', 35, 90], ['mortar', 'bunker', 'front', 'a', 60, 100], ['at', 'bunker', 'front', 'b', 60, 100], ['heavy', 'atgun', 'front', '', 0, 50],
  // at sea
  ['frigate', 'sub', 'front', 'a', 20, 90], ['sub', 'frigate', 'front', '', 0, 70], ['sub', 'cruiser', 'front', 'a', 30, 100], ['cruiser', 'frigate', 'front', 'a', 55, 100], ['frigate', 'boat', 'front', 'a', 60, 100], ['frigate', 'frigate', 'front', '', 0, 45],
  // the coast: guns on land hold against one frigate or cost it dearly, and only the big ship outranges them. Tanks and a frigate wear each other down
  ['frigate', 'atgun', 'front', 'a', 15, 65], ['frigate', 'gunfort', 'front', 'b', 35, 80], ['frigate', 'vulcan', 'front', 'b', 45, 90], ['cruiser', 'gunfort', 'front', 'a', 80, 100], ['tank', 'frigate', 'front', 'b', 15, 60], ['td', 'boat', 'front', 'a', 30, 85], ['tank', 'rhib', 'front', 'a', 80, 100], ['rifle', 'rhib', 'front', 'b', 40, 90],
  // the units of single nations. The border tower is a machine gun nest that sees further, the fortress battery is for what stands far away
  ['tank', 'border', 'front', 'a', 75, 100], ['rifle', 'border', 'front', 'b', 85, 100], ['rifle', 'redoubt', 'front', 'b', 85, 100], ['tank', 'redoubt', 'front', 'b', 20, 65], ['heavy', 'redoubt', 'front', 'a', 5, 50], ['arv', 'rifle', 'open', 'a', 75, 100],
  // what only the North has. The light tanks hurt a battle tank and lose to it, the Leopard 1 is its equal, and the coast gun is a fort that is made for ships
  ['ikv', 'tank', 'front', 'b', 15, 75], ['nm116', 'tank', 'front', 'b', 20, 80], ['leo1', 'tank', 'front', '', 0, 50], ['ikv', 'ifv', 'front', 'a', 10, 85], ['nm116', 'rifle', 'open', 'a', 60, 100], ['sav57', 'apc', 'front', 'a', 40, 100], ['sav57', 'heli', 'front', '', 0, 95], ['tank', 'dome', 'front', 'b', 50, 95], ['rifle', 'dome', 'front', 'b', 85, 100], ['frigate', 'dome', 'front', 'b', 35, 90],
  // from the air
  ['heli', 'tank', 'front', 'a', 40, 100], ['heli', 'spaa', 'front', 'b', 5, 90], ['aa', 'heli', 'front', '', 0, 90], ['harrier', 'spaa', 'front', 'b', 5, 60], ['harrier', 'rifle', 'open', 'a', 60, 100], ['hoplite', 'rifle', 'open', 'a', 55, 100], ['hoplite', 'spaa', 'front', 'b', 45, 100], ['hoplite', 'tank', 'front', 'b', 35, 90],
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
