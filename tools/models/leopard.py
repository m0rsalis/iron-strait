# The Leopard 2 of the middle of the eighties, built from photographs and its known measures. Its hull carries the recovery tank too (special.py), so the deck stays at the height it had.
# usage: Blender -b --factory-startup -noaudio -P leopard.py -- <outDir>    writes leopard.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -.10  # the turret turns here
WZ = [2.47, 1.61, .88, .125, -.60, -1.33, -2.06]; WY = .40; WR = .35; TX = 1.44
DECK = [(3.72, 1.06), (3.34, 1.23), (2.10, 1.48), (1.40, 1.55), (-.90, 1.57), (-2.25, 1.645), (-3.72, 1.70)]
top = lambda z: next(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(DECK, DECK[1:]) if a[0] >= z >= b[0]); lean = lambda z: math.atan2(top(z - .1) - top(z + .1), .2)
def plate(k, x, z, w, d, rib=0, h=.045):  # a cover on the deck with a dark joint all round
    m = k.at(x, top(z), z, lean(z)); k.box(w + .07, .016, d + .07, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.box(w - .12, .03, .05, 0, h + .008, (i - (rib - 1) / 2) * d / (rib + 1), b=.008) for i in range(rib)]; k.M = m
def grate(k, x, z, w, d, n):
    m = k.at(x, top(z), z, lean(z)); k.box(w, .02, d, 0, .006, 0, 'dark', .002); [k.box(w, .06, .05, 0, .03, q * (d / 2 - .025), b=.01) for q in (-1, 1)]; [k.box(.05, .06, d, q * (w / 2 - .025), .03, 0, b=.01) for q in (-1, 1)]; [k.box(w - .08, .045, .045, 0, .03, (i - (n - 1) / 2) * (d - .08) / n, b=.006, rx=.35) for i in range(n)]; k.M = m
def hull(k):
    k.prism([(.50, -2.85), (.70, -3.50), (1.16, -3.66), (1.16, 3.50), (1.05, 3.72), (.95, 3.70), (.50, 2.85)], -1.10, 1.10, b=.02)
    k.loft([(1.05, 3.72, 1.10), (1.23, 3.34, 1.10), (1.48, 2.10, 1.10), (1.48, 1.95, 1.10), (1.05, 1.95, 1.10)], b=.014)
    k.loft([(1.10, 2.62, 1.78), (1.372, 2.60, 1.78), (1.48, 2.10, 1.78), (1.55, 1.40, 1.78), (1.57, -.90, 1.78), (1.645, -2.25, 1.78), (1.70, -3.70, 1.72), (1.26, -3.72, 1.72), (1.12, -2.40, 1.78)], b=.018)
    for s in (-1, 1):
        # mudguards with a raised edge, their flap bent down in front
        k.prism([(1.37, 2.60), (1.27, 3.44), (1.17, 3.66), (.98, 3.72), (.97, 3.69), (1.145, 3.63), (1.24, 3.42), (1.33, 2.60)], s * 1.08, s * 1.79, b=.01); k.box(.03, .14, 1.0, s * 1.10, 1.30, 3.02, b=.008, rx=.13); [k.box(.66, .02, .045, s * 1.43, y, z, b=.006, rx=.12) for z, y in ((2.82, 1.353), (3.18, 1.31))]
        k.box(.60, .46, .03, s * TX, .90, -3.62, 'rubber', .008)
        # skirts: two deep boxes of armour in front, thin rubber plates with a wavy edge behind
        for a, b in ((3.52, 2.54), (2.50, 1.52)): k.box(.13, .54, a - b, s * 1.80, 1.02, (a + b) / 2, b=.018); k.box(.03, .05, a - b - .1, s * 1.87, 1.22, (a + b) / 2, 'dark', .006); [k.box(.05, .10, .10, s * 1.87, .90, (a + b) / 2 + q * .30, 'dark', .014) for q in (-1, 1)]
        E_ = [1.48, .36, -.76, -1.88, -2.98]
        for i, (a, b) in enumerate(zip(E_, E_[1:])): m_ = (a + b) / 2; lo = .80 if i < 3 else 1.02; k.prism([(1.28, a - .02), (1.28, b + .02), (lo + (.0 if i < 3 else .06), b + .02), (lo - .07, m_), (lo, a - .02)], s * 1.775, s * 1.81, 'paint', .008); [k.box(.04, .07, .09, s * 1.82, 1.20, m_ + q * .34, 'dark', .012) for q in (-1, 1)]
        k.box(.04, .045, 6.2, s * 1.80, 1.315, -.45, b=.01); k.box(.05, .035, 5.1, s * 1.775, 1.555, -.95, b=.01)
        # running gear: seven wheels, unevenly spaced as on the real one
        for z in WZ:
            k.ring([(WR, -.25), (WR, -.04), (WR - .07, -.03), (WR - .07, .03), (WR, .04), (WR, .25), (WR - .05, .26), (WR - .05, -.26)], s * TX, WY, z, 'rubber', 30); k.ring([(WR - .05, -.23), (WR - .05, .23), (.22, .14), (.12, .19), (.12, -.19), (.22, -.14)], s * TX, WY, z, n=30)
            k.cyl(.10, .14, s * (TX + .20), WY, z, 'x', n=14, b=.03); [k.cyl(.022, .03, s * (TX + .17), WY + math.cos(a) * .17, z + math.sin(a) * .17, 'x', 'dark', 6, b=0) for a in [i * PI / 4 for i in range(8)]]; k.box(.10, .12, .48, s * 1.12, .52, z + .18, 'dark', .02, rx=.40)
        sp = (-2.96, .80, .31); idl = (3.12, .76, .29)
        for q in (-1, 1):
            c = s * TX + q * .20; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 12 for i in range(12)]]
            k.ring([(idl[2], -.07), (idl[2], .07), (idl[2] - .05, .075), (.10, .05), (.10, -.05), (idl[2] - .05, -.075)], c, idl[1], idl[0])
        k.cyl(.15, .46, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .46, s * TX, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .55, 3); ar(idl[0], idl[1], idl[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 18): t = i / 18; P.append((idl[1] + idl[2] + .03 + (sp[1] + sp[2] - idl[1] - idl[2]) * t - math.sin(t * PI) * .03, idl[0] + (sp[0] - idl[0]) * t))
        ar(sp[0], sp[1], sp[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .50, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .62, .184)
        # lamps, tow lugs and hooks
        k.lamp(s * .90, top(3.24) + .13, 3.24, .085); k.box(.15, .11, .14, s * .68, top(3.26) + .05, 3.26, b=.02); k.box(.12, .20, .14, s * .62, .86, 3.68, b=.025); k.rod([(s * .62, .80, 3.70), (s * .62, .76, 3.78)], .03, 'dark')
        # the two round fans over the radiators: a hub, three hoops, spokes
        m = k.at(s * .56, top(-2.98), -2.98, lean(-2.98)); k.ring([(.53, 0), (.53, .07), (.47, .07), (.47, 0)], 0, 0, 0, n=44, ax='y'); k.cyl(.48, .02, 0, .01, 0, mt='dark', n=40, b=0); [k.ring([(r + .024, .025), (r + .024, .06), (r - .024, .06), (r - .024, .025)], 0, 0, 0, n=36, ax='y') for r in (.20, .33)]; k.cyl(.09, .07, 0, .035, 0, n=18, b=.02); [k.box(.84, .03, .045, 0, .035, 0, b=.006, ry=a) for a in (0, PI / 3, 2 * PI / 3)]; k.M = m
        plate(k, s * 1.42, -2.98, .52, 1.10, 2); grate(k, s * 1.38, -1.98, .56, .56, 5)
        # stern: round mouth of the exhaust under the grating, lamp, flap
        k.cyl(.21, .10, s * .98, 1.04, -3.70, 'z', n=26, b=.02); k.cyl(.17, .02, s * .98, 1.04, -3.755, 'z', 'dark', 22, b=0); [k.box(.34, .035, .02, s * .98, 1.04 + q * .09, -3.765, b=.004) for q in (-1, 0, 1)]
        k.box(.16, .11, .06, s * 1.56, 1.16, -3.68, 'red', .015)
        [k.rod([(s * 1.64, top(z) - .02, z - .08), (s * 1.64, top(z) + .08, z - .06), (s * 1.64, top(z) + .08, z + .06), (s * 1.64, top(z) - .02, z + .08)], .020, 'dark') for z in (2.0, -3.58)]
        # cables laid along the deck
        k.rod([(s * 1.20, top(1.55) + .04, 1.55), (s * 1.50, top(1.2) + .04, 1.2), (s * 1.56, top(.2) + .04, .2), (s * 1.54, top(-1.4) + .04, -1.4)], .026, 'dark', 7)
    plate(k, 0, -2.00, 1.90, .62, 0); k.cyl(.11, .05, .62, top(-2.0) + .06, -2.0, n=18, b=.012); k.cyl(.11, .05, -.62, top(-2.0) + .06, -2.0, n=18, b=.012)
    # the slatted grating across the whole stern
    k.box(3.30, .46, .04, 0, 1.44, -3.72, 'dark', .004); [k.box(3.36, .05, .07, 0, 1.27 + i * .112, -3.745, b=.008, rx=-.3) for i in range(4)]; [k.box(.05, .44, .07, x, 1.44, -3.745, b=.008) for x in (-1.66, -.55, .55, 1.66)]
    k.box(.20, .18, .16, 0, .84, -3.66, 'dark', .03); k.box(.10, .10, .14, 0, .84, -3.73, 'dark', .02)
    # glacis: spare links across it, the splash rail, driver on the right with his lid and blocks
    z = 2.86; m = k.at(0, top(z), z, lean(z)); [k.box(.19, .07, .13, x, .035, q, 'dark', .02) for x in (-.84, -.60, -.36, -.12, .12, .36, .60, .84) for q in (-.085, .085)]; k.box(1.86, .03, .035, 0, .02, 0, b=.006); k.M = m
    z = 2.12; x = -.60; m = k.at(x, top(z) + .005, z, lean(z)); k.cyl(.39, .02, 0, .004, 0, mt='dark', n=34, b=0); k.cyl(.35, .06, 0, .03, 0, n=34, b=.018); k.box(.05, .05, .20, .16, .08, -.06, 'dark', .012); [k.box(.19, .09, .11, math.sin(a) * .40, .04, math.cos(a) * .40, b=.018, ry=a) or k.box(.14, .05, .014, math.sin(a) * .458, .05, math.cos(a) * .458, 'glass', .002, ry=a) for a in (-.55, 0, .55)]; k.M = m
    # shovel, bar and axe on the left of the nose
    z = 1.98; m = k.at(.66, top(z) + .03, z, lean(z), .12); k.rod([(-.02, .0, -.40), (-.02, .0, .20)], .020, 'round', 7); k.box(.20, .03, .26, -.02, .0, .32, 'dark', .012); k.rod([(.20, 0, -.40), (.20, 0, .42)], .018, 'dark', 7); k.M = m
    k.cyl(1.20, .06, 0, 1.575, TZ, n=48, b=.02)
def turret(k):
    k.part = 'tur'
    half = [[(.46, 1.60, 1.82), (1.12, 1.60, 1.42), (1.24, 1.60, 1.00), (1.25, 1.60, .20), (1.24, 1.60, -.95), (1.18, 1.80, -1.78), (.84, 1.82, -2.24)], [(.46, 1.76, 1.98), (1.23, 1.76, 1.52), (1.37, 1.76, 1.02), (1.39, 1.76, .20), (1.37, 1.78, -.95), (1.32, 1.93, -1.82), (.94, 1.94, -2.34)], [(.46, 2.19, 1.86), (1.14, 2.214, 1.42), (1.26, 2.24, .98), (1.29, 2.285, .20), (1.28, 2.30, -.95), (1.24, 2.31, -1.72), (.88, 2.31, -2.22)]]
    V = [p for r in half for p in r + [(-x, y, z) for x, y, z in reversed(r)]]; n = 14; R = 2 * n
    k.add(V, [tuple(range(n)), (R, R + 1, R + 2, R + 3, R + 10, R + 11, R + 12, R + 13), (R + 3, R + 4, R + 5, R + 6, R + 7, R + 8, R + 9, R + 10)] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in (0, 1) for i in range(n)], 'paint', .018)
    roof = lambda z: 2.19 + (1.86 - z) / 1.66 * .095 if z > .2 else 2.285 + min(1, (.2 - z) / 1.15) * .015 if z > -.95 else 2.30
    # seams across the roof and where the cheeks are closed up
    for z in (.90, -1.02): k.box(2.44, .014, .035, 0, roof(z) + .007, z, 'dark', .002)
    for s in (-1, 1): k.rod([(s * .50, 2.20, 1.78), (s * 1.12, 2.224, 1.38)], .012, 'dark', 6); k.rod([(s * .47, 1.66, 1.90), (s * .47, 2.19, 1.875)], .016, 'dark', 6)
    # mantlet: a broad box that sits in the gap between the cheeks; gun with its covers, drum and collar
    k.box(.86, .58, .44, 0, 1.91, 1.90, b=.05, taper=(.93, .86)); k.box(.50, .42, .28, 0, 1.91, 2.20, b=.07, taper=(.84, .8)); k.cyl(.145, .40, 0, 1.91, 2.48, 'z', n=22, b=.03); k.cyl(.090, .51, 0, 1.91, 4.285, 'z', n=18, b=0); k.cyl(.090, .90, 0, 1.91, 5.02, 'z', n=18, b=0);  # in pieces that end at the rings: a single tube has its middle inside the drum, counts as hidden and is thrown away
    k.cyl(.114, .80, 0, 1.91, 3.02, 'z', n=20, b=.02); k.cyl(.160, .66, 0, 1.91, 3.72, 'z', n=24, b=.05); k.cyl(.104, .05, 0, 1.91, 4.55, 'z', n=18, b=.01); k.cyl(.104, .14, 0, 1.91, 5.48, 'z', n=18, b=.012); k.cyl(.064, .02, 0, 1.91, 5.555, 'z', 'dark', 14, b=0); k.cyl(.045, .10, .30, 1.96, 2.14, 'z', 'dark', 10)
    # gunner's main sight: its armoured head in a cut on the right, doors open before the glass
    k.box(.56, .22, .76, -.84, 2.19, 1.16, b=.025); k.box(.44, .15, .016, -.84, 2.205, 1.545, 'glass', .003); k.box(.62, .035, .30, -.84, 2.305, 1.42, b=.010); [k.box(.035, .18, .18, -.84 + q * .30, 2.20, 1.60, b=.008, ry=q * .35) for q in (-1, 1)]  # it lies in a notch of the cheek, nearly level with the roof
    # commander on the right: ring of blocks, lid lying open to the back; his turning sight before him
    x, z = -.55, -.06; k.cyl(.46, .08, x, roof(z) + .03, z, n=36, b=.02); k.cyl(.36, .08, x, roof(z) + .10, z, n=32, b=.02); k.cyl(.29, .02, x, roof(z) + .145, z, mt='dark', n=28, b=0)
    for a in (-1.3, -.78, -.26, .26, .78, 1.3): k.box(.18, .10, .10, x + math.sin(a) * .40, roof(z) + .09, z + math.cos(a) * .40, b=.018, ry=a); k.box(.13, .055, .014, x + math.sin(a) * .458, roof(z) + .10, z + math.cos(a) * .458, 'glass', .002, ry=a)
    k.cyl(.33, .055, x, roof(z) + .17, z - .56, n=32, b=.02, rx=-.12); k.box(.20, .06, .12, x, roof(z) + .13, z - .34, 'dark', .015); k.cyl(.17, .08, -.12, roof(.42) + .03, .42, n=24, b=.02); k.cyl(.12, .26, -.12, roof(.42) + .19, .42, n=22, b=.03); k.box(.15, .12, .016, -.12, roof(.42) + .22, .535, 'glass', .003)
    # loader on the left: lid on his ring, the small gun on the rail behind it
    x, z = .54, -.10; k.cyl(.45, .05, x, roof(z) + .02, z, n=34, b=.014); k.cyl(.37, .06, x, roof(z) + .06, z, n=34, b=.02); k.box(.66, .02, .03, x, roof(z) + .095, z, 'dark', .004); k.box(.17, .09, .11, x + .04, roof(.38) + .05, .38, b=.018); k.box(.12, .05, .014, x + .04, roof(.38) + .06, .442, 'glass', .002)
    k.cyl(.03, .18, 1.04, roof(-.2) + .09, -.20, mt='dark', n=8, b=0); k.box(.08, .11, .44, 1.04, roof(-.2) + .22, -.26, 'dark', .02); k.cyl(.020, .54, 1.04, roof(-.2) + .23, .22, 'z', 'dark', 8, b=0); k.box(.13, .12, .17, 1.15, roof(-.2) + .20, -.26, 'pack', .02)
    # roof behind: lids over the electrics, the crosswind mast between the aerials
    for s in (-1, 1):
        k.box(.70, .016, .60, s * .44, 2.307, -1.50, 'dark', .002); k.box(.63, .05, .53, s * .44, 2.322, -1.50, b=.016); k.box(.30, .03, .05, s * .44, 2.355, -1.50, 'dark', .01)
        # eight smoke tubes in two rows on a rail on each side of the back half
        for j in (0, 1):
            k.box(.03, .05, 1.0 - j * .18, s * 1.395, 1.97 + j * .17, -1.12 + j * .09, 'dark', .008)
            for i in range(4): q = k.at(s * 1.46, 1.98 + j * .17, -.76 - i * .25 + j * .10, .85, s * .62); k.cyl(.052, .25, 0, .03, 0, 'y', 'dark', 14, b=.008); k.cyl(.058, .03, 0, .13, 0, 'y', n=14, b=.004); k.M = q
        k.box(.05, .30, .62, s * 1.355, 2.02, .42, b=.016, rz=s * .19); [k.box(.03, .07, .08, s * 1.37, 2.11, .42 + q * .2, 'dark', .01) for q in (-1, 1)]
        [k.rod([(s * 1.10, roof(z_) - .01, z_ - .08), (s * 1.10, roof(z_) + .08, z_ - .06), (s * 1.10, roof(z_) + .08, z_ + .06), (s * 1.10, roof(z_) - .01, z_ + .08)], .022, 'dark') for z_ in (.66,)]
        # baskets in the corners behind
        for y in (1.94, 2.20): k.rod([(s * 1.26, y, -1.88), (s * 1.20, y, -2.62), (s * .20, y, -2.62), (s * .20, y, -2.34)], .022, 'dark', 7)
        [k.rod([(s * a, 1.94, b), (s * a, 2.20, b)], .018, 'dark', 6) for a, b in ((1.20, -2.62), (.70, -2.62), (.20, -2.62), (1.23, -2.25))]; k.box(1.0, .03, .30, s * .70, 1.93, -2.48, 'dark', .004)
    k.box(.56, .22, .24, -.72, 2.06, -2.47, 'pack', .05); k.box(.66, .20, .22, .70, 2.05, -2.47, 'roll', .05)
    k.cyl(.05, .20, 0, 2.40, -1.98, mt='dark', n=10, b=0); k.cyl(.035, .10, 0, 2.52, -1.98, mt='dark', n=8); k.part = 'hull'
save('leopard', lambda k: (hull(k), turret(k)), OUT)
