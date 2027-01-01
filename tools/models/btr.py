# The BTR-80, built from photographs taken all round and the measures of the old scan, which came out crumpled at the size the game shows. Its wheels come from src/render/tyres.js: they roll and steer.
# usage: Blender -b --factory-startup -noaudio -P btr.py -- <outDir>    writes btr.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
AX, R = (2.075, .63, -1.145, -2.47), .59  # axles and radius as in tyres.js
TZ = .85  # the turret turns here
NS = math.atan2(1.68 - 1.50, 3.72 - 2.72); nose = lambda z: 1.68 - (z - 2.72) * math.tan(NS)  # upper plate of the bow
FL = math.atan2(.38, .50)  # how far the flanks lean in
X = lambda y: 1.40 - (y - 1.42) * .76
def hull(k):
    # boat under the shelf: sharp bow, straight sides with arches over eight wheels, a slanted stern
    k.prism([(.60, -3.05), (1.42, -3.80), (1.42, 3.72), (1.30, 3.74), (.62, 2.30)], -.82, .82, b=.02)
    arch = lambda c: [(R + .02 + math.sin(PI - .12 - (PI - .24) * i / 12) * .70, c + math.cos(PI - .12 - (PI - .24) * i / 12) * .70) for i in range(13)]
    for s in (-1, 1):
        k.prism([(1.43, -3.55), (.95, -3.38), (.70, -3.20)] + [p for c in AX[::-1] for p in arch(c)] + [(.98, 2.84), (1.43, 3.10)], s * .80, s * 1.06, b=.012)
        # the shelf over the wheels: a folded edge with a pipe along it
        k.prism([(1.38, -3.50), (1.44, -3.50), (1.44, 2.72), (1.38, 2.72)], s * .90, s * 1.43, b=.012); k.prism([(1.25, -3.30), (1.44, -3.40), (1.44, 2.60), (1.25, 2.50), (1.31, 2.05), (1.31, -2.9)], s * 1.405, s * 1.435, b=.01)
        [k.box(.10, .40, .07, s * 1.05, .88, z, 'dark', .015) for z in (1.35, -.25, -1.81)]
    k.loft([(1.42, -3.74, 1.10), (.75, -3.20, .95), (.75, -2.9, .95), (1.42, -3.2, 1.40)], b=.015)
    # bow: lower plate runs up to an edge, the wave board lies folded on the upper one
    k.loft([(1.42, 3.80, 1.15), (1.50, 3.72, 1.13), (1.68, 2.72, 1.14), (1.42, 2.66, 1.40), (.78, 2.55, 1.04), (.66, 2.32, .92)], b=.02)
    m = k.at(0, nose(3.27), 3.27, NS); k.box(2.12, .02, .98, 0, .008, 0, 'dark', .002); k.box(2.04, .05, .90, 0, .028, 0, b=.015); [k.box(1.90, .035, .065, 0, .062, q, b=.01) for q in (-.28, -.10, .10, .28)]; [k.box(.10, .09, .16, x, .05, .48, 'dark', .015) for x in (-.80, -.56, .56, .80)]; [k.box(.07, .06, .10, x, .06, -.46, 'dark', .012) for x in (-.7, .7)]; k.M = m
    # crew and squad: one long body, flanks leaning in, tapering to the windows
    k.loft([(1.42, 2.72, 1.40), (1.66, 2.70, 1.14), (1.93, 2.22, .84), (1.94, 1.40, .98), (1.42, 1.40, 1.40)], b=.016)
    k.loft([(1.42, 1.44, 1.40), (1.94, 1.44, .98), (1.94, -1.40, 1.00), (1.42, -1.40, 1.40)], b=.016)
    k.loft([(1.42, -1.36, 1.40), (1.94, -1.36, 1.00), (1.90, -3.52, .98), (1.42, -3.82, 1.22), (1.42, -3.30, 1.40)], b=.016)
    for s in (-1, 1):
        # two big windows in the slope, their armour flaps swung up; a small one round the corner
        m = k.at(s * .40, 1.80, 2.47, math.atan2(.48, .27)); k.box(.62, .035, .42, 0, .012, 0, b=.012); k.box(.52, .03, .32, 0, .032, 0, 'dark', .004); k.box(.48, .02, .28, 0, .045, 0, 'glass', .003); k.M = m
        m = k.at(s * .40, 2.02, 2.38, -.16); k.box(.60, .035, .40, 0, 0, .06, b=.012); [k.box(.05, .09, .07, q, -.04, -.12, 'dark', .012) for q in (-.2, .2)]; k.M = m
        m = k.at(s * 1.13, 1.68, 2.24, 0, s * .22, s * FL); k.box(.035, .24, .36, 0, 0, 0, b=.01); k.box(.02, .15, .26, s * .02, 0, 0, 'glass', .003); k.M = m
        # lids over driver and commander, periscopes before them
        k.cyl(.31, .04, s * .42, 1.95, 1.86, n=34, b=.012); k.cyl(.28, .05, s * .42, 1.985, 1.86, n=34, b=.02); k.box(.05, .04, .16, s * .42, 2.02, 1.86, 'dark', .012); k.box(.12, .06, .10, s * .42, 1.985, 1.54, 'dark', .014)
        [k.box(.15, .09, .11, s * .42 + q, 1.97, 2.14 - abs(q) * .12, b=.018) or k.box(.11, .05, .014, s * .42 + q, 1.98, 2.20 - abs(q) * .12, 'glass', .002) for q in (-.17, .17)]
        # lamps in cages at the corners of the bow
        k.lamp(s * .98, 1.79, 2.60, .095); k.lamp(s * 1.18, 1.64, 2.56, .070)
        # firing ports: wedges that look forward, with a ball in each, and a periscope above
        for z in (1.46, .72, -.92):
            y = 1.68; m = k.at(s * (X(y) - .02), y, z, 0, s * .0, s * FL); k.add([(s * a, b_, c) for a, b_, c in ((.0, -.15, .17), (.0, .15, .17), (.17, -.13, .15), (.17, .13, .15), (.0, -.16, -.24), (.0, .16, -.24))], [(0, 1, 3, 2), (2, 3, 5, 4), (1, 5, 3), (0, 2, 4), (0, 4, 5, 1)], 'paint', .012); k.cyl(.085, .05, s * .09, 0, .165, 'z', 'dark', 16, b=.008); k.M = m
            k.box(.14, .09, .18, s * .90, 1.955, z - .05, b=.018); k.box(.014, .05, .13, s * .975, 1.965, z - .05, 'glass', .002)
        # door between the second and the third axle: the upper half opens forward, the lower one down as a step
        m = k.at(s * (X(1.66) + .012), 1.66, -.24, 0, 0, s * FL); k.box(.03, .56, .66, 0, 0, 0, 'dark', .003); k.box(.05, .50, .60, s * .008, 0, 0, b=.016); [k.box(.05, .08, .08, s * .03, q, .29, 'dark', .012) for q in (-.17, .17)]; k.box(.05, .05, .16, s * .04, -.02, -.18, 'dark', .012); k.M = m
        k.box(.03, .50, .60, s * 1.07, 1.10, -.25, 'dark', .003); k.box(.05, .45, .54, s * 1.08, 1.10, -.25, b=.014); k.box(.05, .05, .36, s * 1.105, 1.16, -.25, b=.012)
        # rails for the men on the roof, the tow cable along the shelf
        k.rod([(s * 1.02, 1.95, -.55), (s * 1.04, 2.02, -.60), (s * 1.04, 2.02, -1.35), (s * 1.02, 1.95, -1.40)], .018, 'dark')
        # silencers along the shoulders of the stern under a bent sheet, their pipes out of the deck
        k.cyl(.155, 1.06, s * 1.10, 1.83, -2.62, 'z', 'rust', 22, b=.03, rx=.05); [k.cyl(.163, .045, s * 1.10, 1.83 - q * .05, -2.62 + q, 'z', 'dark', 22, b=0) for q in (-.42, 0, .42)]; k.along([(s * .93, 1.97), (s * 1.10, 2.025), (s * 1.27, 1.93), (s * 1.30, 1.80), (s * 1.275, 1.80), (s * 1.25, 1.915), (s * 1.10, 2.0), (s * .93, 1.945)], -3.02, -2.18, b=.006); k.cyl(.06, .22, s * 1.10, 1.79, -3.24, 'z', 'dark', 14, b=0)
        k.hose((s * 1.05, 1.86, -2.08), (s * .84, 1.96, -1.66), -.05, .055, 'rust', 5)
        k.box(.11, .11, .05, s * .98, 1.55, -3.755, 'red', .015); k.rod([(s * .60, 1.10, -3.55), (s * .60, 1.04, -3.70), (s * .60, 1.20, -3.72)], .028, 'dark'); k.rod([(s * .66, 1.16, 3.52), (s * .66, 1.10, 3.68), (s * .66, 1.26, 3.70)], .028, 'dark')
        [k.wheel(s * 1.17, R, z, R, .34, s) for z in AX]  # only to stand on: the game puts its own in their place
        # two lids over the squad, hinged at the middle
        m = k.at(s * .44, 1.945, -.62); k.box(.66, .02, .70, 0, .0, 0, 'dark', .002); k.box(.58, .055, .62, 0, .028, 0, b=.02); k.box(.40, .03, .05, 0, .062, .12, b=.01); k.box(.40, .03, .05, 0, .062, -.12, b=.01); k.rod([(s * .20, .05, -.10), (s * .20, .10, -.08), (s * .20, .10, .08), (s * .20, .05, .10)], .014, 'dark'); k.M = m
    # engine deck: louvres across in two fields, two lids behind, caps, the closed snorkels
    for s in (-1, 1):
        m = k.at(s * .40, 1.935, -2.06); k.box(.72, .02, .78, 0, 0, 0, 'dark', .002); [k.box(.76, .07, .05, 0, .03, q, b=.012) for q in (-.39, .39)]; [k.box(.05, .07, .80, q, .03, 0, b=.012) for q in (-.37, .37)]; [k.box(.68, .05, .050, 0, .035, -.27 + i * .135, b=.006, rx=.4) for i in range(5)]; k.M = m
        m = k.at(s * .40, 1.915, -2.98, .02); k.box(.74, .02, .80, 0, .0, 0, 'dark', .002); k.box(.66, .05, .72, 0, .025, 0, b=.018); [k.box(.05, .03, .58, q, .058, 0, b=.008) for q in (-.17, .17)]; [k.box(.10, .06, .07, q, .04, .36, 'dark', .012) for q in (-.2, .2)]; k.M = m
    k.cyl(.13, .09, 0, 1.97, -1.48, n=20, b=.025); [k.cyl(.085, .10, x, 1.97, -1.48, n=18, b=.02) for x in (-.55, .55)]
    m = k.at(0, 1.12, -3.55, -.73); k.cyl(.30, .05, 0, 0, -.02, 'z', n=28, b=.012); k.box(.04, .50, .06, 0, 0, -.05, 'dark', .008); k.M = m
    # search light on the roof between the lids, tow cable over the bow
    k.cyl(.85, .05, 0, 1.955, TZ, n=44, b=.016)
def turret(k):
    k.part = 'tur'; m = k.at(0, 0, TZ)
    k.ring([(.76, 1.975), (.76, 2.01), (.47, 2.30), (.40, 2.335), (.05, 2.345), (.05, 1.975)], ax='y', n=40); k.cyl(.44, .03, 0, 2.335, 0, n=34, b=.01)
    # heavy machine gun with the small one beside it in a bolted shield, the sight on the left
    k.box(.34, .24, .22, 0, 2.17, .56, b=.05, taper=(.85, .75), rx=-.35); k.cyl(.060, .28, .03, 2.17, .78, 'z', 'dark', 14, b=.01); k.cyl(.042, 1.10, .03, 2.17, 1.36, 'z', 'dark', 12, b=0); k.cyl(.064, .14, .03, 2.17, 1.88, 'z', 'dark', 14, b=.01); k.cyl(.030, .62, -.12, 2.15, .94, 'z', 'dark', 10)
    k.box(.20, .18, .24, .30, 2.35, .18, b=.03); k.box(.15, .10, .014, .30, 2.36, .306, 'glass', .002); k.cyl(.11, .11, -.30, 2.42, .26, 'z', n=20, b=.03); k.cyl(.095, .014, -.30, 2.42, .322, 'z', 'glass', 20, b=0); k.box(.06, .10, .06, -.30, 2.34, .24, 'dark', .01)
    k.box(.16, .05, .20, -.06, 2.365, -.12, b=.018); [k.bolts([(math.sin(a) * .62, 2.165, math.cos(a) * .62) for a in [i * PI / 6 + .26 for i in range(12)]], .020, .03)]
    # six smoke mortars in a fan behind
    k.box(.78, .05, .10, 0, 2.14, -.66, 'dark', .012)
    for i in range(6): a = (i - 2.5) * .10; q = k.at((i - 2.5) * .135, 2.20, -.70, .80, a); k.cyl(.050, .24, 0, .05, 0, 'y', 'dark', 14, b=.008); k.cyl(.056, .03, 0, .15, 0, 'y', n=14, b=.004); k.M = q
    k.M = m; k.part = 'hull'
save('btr', lambda k: (hull(k), turret(k)), OUT)
