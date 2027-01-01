# The Leopard 1A3 with the welded turret, as Denmark had it, built from photographs and its known measures (hull 7.09 m, here 6.9; width 3.37 m over the skirts).
# usage: Blender -b --factory-startup -noaudio -P leo1.py -- <outDir>    writes leo1a3.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = .35  # the turret turns here
WZ = [2.30, 1.55, .80, .05, -.70, -1.45, -2.20]; WY = .38; WR = .33; TX = 1.36
DECK = [(3.38, 1.02), (3.10, 1.12), (1.80, 1.44), (1.45, 1.49), (-1.10, 1.51), (-1.22, 1.63), (-3.40, 1.66)]
top = lambda z: next(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(DECK, DECK[1:]) if a[0] >= z >= b[0]); lean = lambda z: math.atan2(top(z - .05) - top(z + .05), .1)
def plate(k, x, z, w, d, rib=0, h=.045):  # a cover on the deck with a dark joint all round
    m = k.at(x, top(z), z, lean(z)); k.box(w + .08, .016, d + .08, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.box(w - .12, .03, .05, 0, h + .008, (i - (rib - 1) / 2) * d / (rib + 1), b=.008) for i in range(rib)]; k.M = m
def grate(k, x, z, w, d, n):
    m = k.at(x, top(z), z, lean(z)); k.box(w, .02, d, 0, .006, 0, 'dark', .002); [k.box(w, .06, .05, 0, .03, q * (d / 2 - .025), b=.01) for q in (-1, 1)]; [k.box(.05, .06, d, q * (w / 2 - .025), .03, 0, b=.01) for q in (-1, 1)]; [k.box(w - .08, .05, .07, 0, .03, (i - (n - 1) / 2) * (d - .08) / n, b=.008, rx=.35) for i in range(n)]; k.M = m
def hull(k):
    # the tub between the tracks, a bow that runs to an edge, a stern that leans under
    k.prism([(.46, -2.75), (.72, -3.34), (1.10, -3.42), (1.10, 3.05), (1.02, 3.38), (.90, 3.34), (.46, 2.55)], -1.06, 1.06, b=.02)
    # upper hull: low sides that lean far in, which is how one tells a Leopard 1 from above; behind, the engine room stands a step higher
    k.loft([(1.02, 3.38, 1.02), (1.12, 3.10, 1.05), (1.44, 1.80, 1.16), (1.49, 1.45, 1.20), (1.51, -1.14, 1.20), (1.00, -1.14, 1.20), (1.00, 3.30, 1.02)], b=.014)
    k.loft([(1.63, -1.12, 1.16), (1.66, -3.36, 1.16), (1.20, -3.42, 1.16), (1.00, -3.36, 1.16), (1.00, -1.12, 1.16)], b=.016)
    for s in (-1, 1):
        P = [(s * 1.10, 1.06), (s * 1.64, 1.06), (s * 1.64, 1.20), (s * 1.20, 1.50), (s * 1.10, 1.50)]
        k.along(P, -1.30, 1.50, b=.014)
        k.loft([(1.06, 2.62, 1.56), (1.16, 2.58, 1.50), (1.20, 2.45, 1.64), (1.20, 1.46, 1.64), (1.06, 1.46, 1.64)], (1.0, s), b=.014)
        V = [(s * 1.64, 1.20, 1.48), (s * 1.64, 1.20, 2.45), (s * 1.50, 1.16, 2.58), (s * 1.06, 1.25, 2.60), (s * 1.16, 1.44, 1.80), (s * 1.20, 1.50, 1.48)]; W = [(x - s * .05, y - .06, z) for x, y, z in V]; k.add(V + W, [tuple(range(6)), tuple(range(6, 12))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], 'paint', .008)
        # front mudguards: broad, round, drooping
        g = [(1.19, 2.40), (1.19, 2.80), (1.14, 3.12), (1.03, 3.36), (.86, 3.50), (.84, 3.47), (.99, 3.33), (1.10, 3.09), (1.15, 2.79), (1.15, 2.40)]; k.prism(g, s * 1.02, s * 1.66, b=.012); k.box(.035, .05, .9, s * 1.03, 1.18, 2.80, b=.008, rx=.16); [k.box(.60, .025, .05, s * 1.34, y, z, b=.008, rx=r) for y, z, r in ((1.195, 2.72, .05), (1.13, 3.15, .36))]
        # the louvres where the exhaust leaves: a box that fills the corner behind, with broad slats lengthwise
        k.along([(s * 1.10, 1.06), (s * 1.64, 1.06), (s * 1.64, 1.20), (s * 1.24, 1.60), (s * 1.10, 1.62)], -3.38, -1.28, 'dark', b=.006)
        for z, d in ((-1.33, .10), (-3.31, .14), (-2.34, .09)): k.along([(s * 1.10, 1.06), (s * 1.665, 1.06), (s * 1.665, 1.22), (s * 1.25, 1.64), (s * 1.10, 1.655)], z - d / 2, z + d / 2, b=.012)
        for i in range(4): t = (i + .5) / 4; m = k.at(s * (1.655 - .41 * t), 1.215 + .415 * t, -2.32, 0, 0, s * -.50); k.box(.085, .035, 2.02, 0, 0, 0, b=.008); k.M = m
        k.along([(s * 1.16, 1.60), (s * 1.27, 1.60), (s * 1.27, 1.645), (s * 1.16, 1.665)], -3.38, -1.26, b=.008)
        k.box(.05, .16, 4.9, s * 1.655, 1.12, -.95, b=.012)
        # rubber skirts in plates, wavy below
        E_ = [2.35, 1.42, .49, -.44, -1.37, -2.30, -3.10]
        for i, (a, b) in enumerate(zip(E_, E_[1:])): m_ = (a + b) / 2; k.prism([(1.08, a - .02), (1.08, b + .02), (.76, b + .02), (.70, m_), (.76, a - .02)], s * 1.655, s * 1.69, 'paint', .008); [k.box(.04, .07, .09, s * 1.70, 1.03, m_ + q * .28, 'dark', .012) for q in (-1, 1)]
        for z in WZ:
            k.ring([(WR, -.23), (WR, -.04), (WR - .07, -.03), (WR - .07, .03), (WR, .04), (WR, .23), (WR - .05, .24), (WR - .05, -.24)], s * TX, WY, z, 'rubber', 30); k.ring([(WR - .05, -.21), (WR - .05, .21), (.20, .11), (.11, .17), (.11, -.17), (.20, -.11)], s * TX, WY, z, n=30)
            k.cyl(.09, .12, s * (TX + .18), WY, z, 'x', n=14, b=.03); [k.cyl(.020, .03, s * (TX + .14), WY + math.cos(a) * .155, z + math.sin(a) * .155, 'x', 'dark', 6, b=0) for a in [i * PI / 4 for i in range(8)]]; k.box(.10, .12, .46, s * 1.10, .50, z + .17, 'dark', .02, rx=.40)
        sp = (-2.94, .74, .30); idl = (2.90, .70, .28)
        for q in (-1, 1):
            c = s * TX + q * .18; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 11 for i in range(11)]]
            k.ring([(idl[2], -.07), (idl[2], .07), (idl[2] - .05, .075), (.10, .05), (.10, -.05), (idl[2] - .05, -.075)], c, idl[1], idl[0])
        k.cyl(.14, .42, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .42, s * TX, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .55, 3); ar(idl[0], idl[1], idl[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 18): t = i / 18; P.append((idl[1] + idl[2] + .03 + (sp[1] + sp[2] - idl[1] - idl[2]) * t - math.sin(t * PI) * .03, idl[0] + (sp[0] - idl[0]) * t))
        ar(sp[0], sp[1], sp[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .50, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .55, .16)
        # lamps in their guards on the shoulders of the bow, tow eyes
        k.lamp(s * .86, top(3.02) + .12, 3.02, .085); k.box(.15, .10, .14, s * .66, top(3.04) + .05, 3.04, b=.02); k.box(.12, .18, .14, s * .60, .82, 3.34, b=.025)
        # boxes and tools on the leaning sides
        q = k.at(s * 1.40, 1.37, .55, 0, 0, s * -.60); k.box(.36, .11, .95, 0, .05, 0, b=.02); k.box(.37, .016, .96, 0, .085, 0, 'dark', .002); [k.box(.05, .05, .09, .16, .07, e, 'dark', .01) for e in (-.3, .3)]; k.M = q
        q = k.at(s * 1.41, 1.36, -.62, 0, 0, s * -.60); k.rod([(-.06, .05, -.55), (-.06, .05, .50)], .024, 'round', 7); k.rod([(.08, .05, -.50), (.08, .05, .55)], .022, 'dark', 7); k.box(.20, .035, .24, -.06, .05, .52, 'dark', .012); k.M = q
        # stern: flaps, lamps, hooks, a can of fuel on each side
        k.box(.56, .44, .03, s * TX, .84, -3.40, 'rubber', .008); k.box(.15, .10, .06, s * 1.48, 1.14, -3.42, 'red', .015); k.box(.14, .18, .14, s * .62, .80, -3.42, 'dark', .03); k.jerry(s * 1.02, 1.12, -3.50, PI / 2)
    # engine room: two big lids with a dark joint, the ring shaped fan gratings before them
    for s in (-1, 1): plate(k, s * .52, -2.72, .90, 1.02, 2)
    for s in (-1, 1): grate(k, s * .56, -1.72, .86, .62, 4)
    k.box(.30, .05, .50, 0, top(-1.7) + .02, -1.72, b=.016)
    # stern plate: convoy lamp, the long box for the cleaning rods, cable
    k.box(1.30, .16, .16, 0, 1.44, -3.48, b=.03); k.box(.20, .18, .16, 0, .84, -3.42, 'dark', .03); k.rod([(.95, 1.30, -3.46), (.40, 1.16, -3.48), (-.40, 1.16, -3.48), (-.95, 1.30, -3.46)], .028, 'dark', 7)
    # glacis: two rows of ice cleats in their frame
    z = 2.52; m = k.at(0, top(z), z, lean(z)); [k.box(.19, .07, .15, x, .035, q, 'dark', .02) for x in (-.60, -.36, -.12, .12, .36, .60) for q in (-.11, .11)]; [k.box(1.42, .03, .035, 0, .02, q, b=.006) for q in (-.22, .22)]; k.M = m
    k.box(1.60, .09, .04, 0, top(2.98) + .035, 2.98, b=.01, rx=-.2)
    # driver in front on the right: lid, three blocks of glass
    z = 1.72; x = -.58; m = k.at(x, top(z) + .005, z, lean(z)); k.cyl(.38, .02, 0, .004, 0, mt='dark', n=34, b=0); k.cyl(.33, .06, 0, .03, 0, n=34, b=.018); k.box(.05, .05, .20, .16, .08, -.06, 'dark', .012); [k.box(.19, .09, .11, math.sin(a) * .39, .04, math.cos(a) * .39, b=.018, ry=a) or k.box(.14, .05, .014, math.sin(a) * .448, .05, math.cos(a) * .448, 'glass', .002, ry=a) for a in (-.55, 0, .55)]; k.M = m
    k.cyl(.20, .05, .62, top(1.66) + .02, 1.66, n=24, b=.014)
    k.cyl(1.10, .10, 0, 1.55, TZ, n=48, b=.02)
def turret(k):
    k.part = 'tur'
    half = [[(.50, 1.60, 1.62), (1.02, 1.60, 1.02), (1.16, 1.60, .30), (1.14, 1.62, -.70), (1.00, 1.80, -1.62), (.80, 1.82, -1.86)],
            [(.52, 1.84, 1.66), (1.14, 1.84, 1.04), (1.29, 1.84, .28), (1.27, 1.84, -.72), (1.14, 1.90, -1.72), (.92, 1.90, -1.98)],
            [(.46, 2.20, 1.44), (.90, 2.24, .96), (1.04, 2.30, .26), (1.04, 2.34, -.72), (.96, 2.34, -1.66), (.78, 2.34, -1.86)]]
    V = [p for r in half for p in r + [(-x, y, z) for x, y, z in reversed(r)]]; n = 12; R = 2 * n
    k.add(V, [tuple(range(n)), (R, R + 1, R + 2, R + 9, R + 10, R + 11), (R + 2, R + 3, R + 8, R + 9), (R + 3, R + 4, R + 5, R + 6, R + 7, R + 8)] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in (0, 1) for i in range(n)], 'paint', .016)
    roof = lambda z: 2.20 + (1.44 - z) / 1.18 * .10 if z > .26 else 2.30 + min(1, (.26 - z) / .98) * .04
    # welds across the roof
    for z in (.62, -.86): k.box(1.86, .014, .035, 0, roof(z) + .007, z, 'dark', .002)
    # mantlet: the wedge of the A3, its dark canvas joint behind; gun in its sleeve with the drum for the smoke
    k.box(.92, .46, .10, 0, 1.93, 1.60, 'dark', .02); V = [(a * x, y, z) for x, y, z in ((.50, 1.66, 1.60), (.50, 2.20, 1.56), (.27, 2.10, 2.30), (.27, 1.76, 2.34)) for a in (-1, 1)]; k.add(V, [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (6, 7, 1, 0), (0, 2, 4, 6), (1, 3, 5, 7)], 'paint', .03)
    k.cyl(.150, .34, 0, 1.93, 2.44, 'z', n=22, b=.03, r2=.118); k.cyl(.094, 3.10, 0, 1.93, 4.05, 'z', n=18, b=0); k.cyl(.138, .62, 0, 1.93, 3.86, 'z', n=22, b=.05); [k.cyl(.104, .05, 0, 1.93, z, 'z', n=18, b=.01) for z in (3.05, 4.70)]; k.cyl(.108, .14, 0, 1.93, 5.56, 'z', n=18, b=.012); k.cyl(.064, .02, 0, 1.93, 5.635, 'z', 'dark', 14, b=0); k.cyl(.045, .10, .30, 1.94, 2.10, 'z', 'dark', 10)
    # the searchlight on the mantlet, left of the gun
    k.box(.20, .12, .22, .02, 2.22, 1.50, 'dark', .02); k.box(.48, .34, .32, .02, 2.40, 1.50, b=.03); k.box(.40, .26, .02, .02, 2.40, 1.67, 'glass', .004); k.box(.52, .03, .36, .02, 2.58, 1.50, b=.01)
    for s in (-1, 1):
        # heads of the rangefinder in the cheeks
        k.box(.16, .20, .34, s * 1.10, 2.17, .42, b=.03, rz=s * .3); k.box(.10, .11, .016, s * 1.11, 2.18, .60, 'glass', .003)
        # four smoke tubes in a row on each side
        k.box(.04, .07, .86, s * 1.20, 2.06, -.46, 'dark', .01)
        for i in range(4): q = k.at(s * 1.29, 2.09, -.14 - i * .22, .80, s * .62); k.cyl(.055, .26, 0, .03, 0, 'y', 'dark', 14, b=.008); k.cyl(.062, .03, 0, .14, 0, 'y', n=14, b=.004); k.M = q
        # lids over the racks behind, with a dark joint
        k.box(.70, .016, .58, s * .42, 2.344, -1.38, 'dark', .002); k.box(.62, .05, .50, s * .42, 2.360, -1.38, b=.016); k.box(.28, .03, .05, s * .42, 2.392, -1.38, 'dark', .01)
        [k.rod([(s * .86, roof(z_) - .01, z_ - .08), (s * .86, roof(z_) + .08, z_ - .06), (s * .86, roof(z_) + .08, z_ + .06), (s * .86, roof(z_) - .01, z_ + .08)], .022, 'dark') for z_ in (.80,)]
    # the basket round the whole back: tubes, a floor of mesh, what the crew keeps in it
    for y in (1.96, 2.24): k.rod([(1.12, y, -1.62), (1.06, y, -2.42), (-1.06, y, -2.42), (-1.12, y, -1.62)], .024, 'dark', 7)
    [k.rod([(x, 1.96, z), (x, 2.24, z)], .019, 'dark', 6) for x, z in ((1.06, -2.42), (.53, -2.42), (0, -2.42), (-.53, -2.42), (-1.06, -2.42), (1.09, -2.02), (-1.09, -2.02))]; k.box(2.06, .03, .46, 0, 1.95, -2.20, 'dark', .004)
    k.tarp(.95, .13, -.50, 2.10, -2.20, mt='roll'); k.box(.50, .24, .30, .36, 2.09, -2.20, 'pack', .05); k.box(.34, .20, .28, .82, 2.07, -2.20, 'log', .04)
    # commander on the right: ring of eight blocks, lid; his turning sight before him
    x, z = -.50, -.10; k.cyl(.45, .08, x, roof(z) + .03, z, n=36, b=.02); k.cyl(.36, .09, x, roof(z) + .10, z, n=32, b=.02); k.cyl(.30, .05, x, roof(z) + .17, z, n=30, b=.02)
    for i in range(8): a = i * PI / 4; k.box(.18, .10, .10, x + math.sin(a) * .40, roof(z) + .09, z + math.cos(a) * .40, b=.018, ry=a); k.box(.13, .055, .014, x + math.sin(a) * .458, roof(z) + .10, z + math.cos(a) * .458, 'glass', .002, ry=a)
    k.cyl(.15, .22, x, roof(.52) + .10, .56, n=22, b=.03); k.box(.16, .12, .016, x, roof(.52) + .15, .715, 'glass', .003)
    # loader on the left: his lid, the small gun on the rail
    x, z = .46, -.18; k.cyl(.42, .05, x, roof(z) + .02, z, n=34, b=.014); k.cyl(.35, .06, x, roof(z) + .06, z, n=34, b=.02); k.box(.62, .02, .03, x, roof(z) + .095, z, 'dark', .004); k.box(.17, .09, .11, x, roof(.30) + .05, .30, b=.018); k.box(.12, .05, .014, x, roof(.30) + .06, .362, 'glass', .002)
    k.cyl(.03, .20, .90, roof(-.2) + .10, -.14, mt='dark', n=8, b=0); k.box(.08, .11, .44, .90, roof(-.2) + .24, -.20, 'dark', .02); k.cyl(.020, .54, .90, roof(-.2) + .25, .28, 'z', 'dark', 8, b=0); k.box(.13, .12, .17, 1.01, roof(-.2) + .22, -.20, 'pack', .02)
    for s in (-1, 1): k.cyl(.05, .14, s * .72, 2.40, -1.80, mt='dark', n=10, b=0)
    k.part = 'hull'
save('leo1a3', lambda k: (hull(k), turret(k)), OUT)
