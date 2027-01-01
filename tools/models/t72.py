# The T-72A of 1979, after photographs (among them two straight from above) and its known measures. The hull also carries the TOS of special.py, so drums and log are not part of it.
# usage: Blender -b --factory-startup -noaudio -P t72.py -- <outDir>    writes t72.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = .40; WZ = [2.50, 1.70, .90, .10, -.70, -1.50]; WY = .43; WR = .345; TX = 1.40
def louvres(k, w, d, n, b=.075, rx=.35):
    k.box(w - .06, .02, d - .06, 0, .005, 0, 'dark', .002); [k.box(w, .07, .055, 0, .03, q * (d / 2 - .027), b=.012) for q in (-1, 1)]; [k.box(.055, .07, d, q * (w / 2 - .027), .03, 0, b=.012) for q in (-1, 1)]
    [k.box(w - .08, .05, b * .55, 0, .035, (i - (n - 1) / 2) * (d - .10) / n, b=.006, rx=rx) for i in range(n)]
def plate(k, x, y, z, w, d, rx=0, h=.045):
    m = k.at(x, y, z, rx); k.box(w + .07, .016, d + .07, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.cyl(.028, .025, p * (w / 2 - .07), h + .008, q * (d / 2 - .07), mt='dark', n=7, b=0) for p in (-1, 1) for q in (-1, 1)]; k.M = m
def hull(k):
    # tub: long glacis, flat roof, engine deck a little higher, stern leaning in
    k.prism([(.46, -2.62), (.95, -3.06), (1.34, -3.02), (1.42, -2.80), (1.42, 2.02), (.93, 3.06), (.84, 3.08), (.46, 2.30)], -.99, .99, b=.02)
    sl = math.atan2(.49, 1.04)
    m = k.at(0, 1.175, 2.54, sl)  # on the glacis: the splash board, lamps in their cages, hooks
    for s in (-1, 1):
        k.box(.055, .13, 1.13, s * .455, .05, -.12, b=.012, ry=-s * .925)  # the splash board: one wide V across the whole plate, its point low in the middle
        k.cyl(.105, .13, s * .76, .17, -.10, 'z', n=20, b=.02); k.cyl(.085, .02, s * .76, .17, -.03, 'z', 'glass', 18, b=0); k.box(.06, .12, .06, s * .76, .05, -.12, 'dark', .01); [k.rod([(s * .76 + q * .15, 0, .02), (s * .76 + q * .15, .28, .02), (s * .76 + q * .15, .28, -.20), (s * .76 + q * .15, 0, -.24)], .018, 'dark', 6) for q in (-1, 1)]; k.rod([(s * .76 - .15, .28, .02), (s * .76 + .15, .28, .02)], .018, 'dark', 6)
        k.box(.13, .14, .18, s * .74, .05, .42, b=.03); k.rod([(s * .74 - .09, .05, .50), (s * .74 - .09, .13, .58), (s * .74 + .09, .13, .58), (s * .74 + .09, .05, .50)], .025, 'dark', 7)
    k.M = m
    # driver: lid in the notch of the roof, wide glass block before it
    k.cyl(.40, .03, 0, 1.425, 1.52, n=34, b=.01); k.cyl(.335, .075, 0, 1.455, 1.50, n=32, b=.028); k.box(.05, .05, .20, .20, 1.50, 1.44, 'dark', .012); k.box(.36, .10, .13, 0, 1.465, 1.93, b=.018); k.box(.29, .06, .014, 0, 1.47, 2.0, 'glass', .002)
    k.cyl(1.19, .05, 0, 1.435, TZ, n=48, b=.016)
    for s in (-1, 1):
        # track covers: plate, mudguards bent down in front and behind, the row of fuel cells and lockers with pressed ribs and straps
        k.box(.74, .035, 5.3, s * 1.34, 1.285, -.18, b=.008)
        for P in ([(1.30, 2.44), (1.30, 2.82), (1.235, 3.12), (1.08, 3.33)], [(1.30, -2.78), (1.25, -3.02), (1.06, -3.26)]):
            for p, q in zip(P, P[1:]): L = math.dist(p, q); an = math.atan2(p[0] - q[0], abs(p[1] - q[1])) * (1 if P[0][1] > 0 else -1); k.box(.76, .035, L + .02, s * 1.35, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.008, rx=an); k.box(.03, .16, L + .015, s * 1.72, (p[0] + q[0]) / 2 - .07, (p[1] + q[1]) / 2, b=.008, rx=an); k.box(.03, .12, L + .015, s * .985, (p[0] + q[0]) / 2 - .05, (p[1] + q[1]) / 2, b=.008, rx=an)
        k.box(.72, .24, .03, s * 1.35, .98, 3.345, 'dark', .008)
        cells = [(2.44, 1.44), (1.38, .02), (-.04, -1.06), (-1.12, -1.92), (-1.98, -2.76)]
        for i, (a, b) in enumerate(cells):
            zm = (a + b) / 2; d = a - b; h = .165 if s < 0 and i in (1, 2) else .15; x = s * 1.36
            k.box(.60, h, d, x, 1.295 + h / 2, zm, b=.035); [k.box(.66, .012, .045, x, 1.30 + h, zm + q * d * .30, 'dark', .003) for q in (-1, 1)]
            if not (s > 0 and i == 1): [k.box(.035, .022, d - .20, x + e * .15, 1.297 + h, zm, b=.008) for e in (-1, 0, 1)]
            k.box(.05, .07, .09, s * 1.665, 1.34, zm, 'dark', .012)
        k.box(.30, .17, .34, 1.50, 1.38, -1.52, 'dark', .02) if s > 0 else None
        # skirt of rubbered cloth in six pieces, thin, its lower edge uneven
        E_ = [2.60, 1.64, .66, -.30, -1.26, -2.20, -2.78]
        for i, (a, b) in enumerate(zip(E_, E_[1:])): h = .40 + (.02 if i % 2 else 0); k.box(.025, h, a - b - .03, s * 1.725, 1.285 - h / 2, (a + b) / 2, b=.007); [k.box(.04, .05, .07, s * 1.735, 1.24, (a + b) / 2 + q * (a - b) * .32, 'dark', .008) for q in (-1, 1)]
        # running gear: six big wheels with rubber tyres, hub with its cap, three return rollers hidden behind the skirt
        for z in WZ:
            k.ring([(WR, -.25), (WR, -.05), (WR - .07, -.04), (WR - .07, .04), (WR, .05), (WR, .25), (WR - .055, .26), (WR - .055, -.26)], s * TX, WY, z, 'rubber', 30); k.ring([(WR - .055, -.23), (WR - .055, .23), (.22, .14), (.12, .18), (.12, -.18), (.22, -.14)], s * TX, WY, z, n=30)
            k.cyl(.10, .14, s * (TX + .19), WY, z, 'x', n=14, b=.025); [k.box(.03, .10, .035, s * (TX + .175), WY + math.cos(a) * .20, z + math.sin(a) * .20, 'dark', .006, rx=a) for a in [i * PI / 3 for i in range(6)]]; k.box(.10, .12, .46, s * 1.08, .54, z + .18, 'dark', .02, rx=.40)
        sp = (-2.34, .76, .32); idl = (3.02, .74, .25)
        for q in (-1, 1):
            c = s * TX + q * .20; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 14 for i in range(14)]]
            k.ring([(idl[2], -.07), (idl[2], .07), (idl[2] - .05, .075), (.10, .05), (.10, -.05), (idl[2] - .05, -.075)], c, idl[1], idl[0])
        k.cyl(.14, .46, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .46, s * TX, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .55, 3); ar(idl[0], idl[1], idl[2] + .03, -.85, PI / 2, 9)
        for i in range(1, 16): t = i / 16; P.append((idl[1] + idl[2] + .03 + (sp[1] + sp[2] - idl[1] - idl[2]) * t - math.sin(t * PI) * .03, idl[0] + (sp[0] - idl[0]) * t))
        ar(sp[0], sp[1], sp[2] + .03, PI / 2, PI * 1.5 - .48, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .48, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .56, .137 * 1.3)
        # stern: brackets of the fuel drums, rear lamps, hooks
        k.prism([(1.30, -2.92), (1.36, -3.34), (1.24, -3.36), (1.06, -3.02)], s * .60 - .03, s * .60 + .03, b=.008); k.box(.15, .15, .07, s * 1.50, 1.38, -3.0, 'red', .015); k.box(.14, .16, .12, s * .66, .84, -3.02, 'dark', .03)
    # engine deck: covers behind the turret, the wide field of louvres over the radiators, the outlet of the fan behind it
    plate(k, -.50, 1.42, -1.17, .84, .34); plate(k, .50, 1.42, -1.17, .84, .34); k.box(1.92, .09, .42, 0, 1.455, -1.60, b=.02); [k.box(1.80, .03, .05, 0, 1.505, -1.60 + q * .11, b=.01) for q in (-1, 0, 1)]
    # the radiator lies under one field of mesh in a heavy frame, with a bar along it and two across: slats would run together into a ladder
    k.box(1.90, .12, 1.08, 0, 1.46, -2.38, b=.02); m = k.at(0, 1.525, -2.28); k.box(1.76, .02, .76, 0, .004, 0, 'dark', .002); [k.box(1.84, .06, .075, 0, .02, q * .375, b=.014) for q in (-1, 1)]; [k.box(.075, .06, .82, q * .885, .02, 0, b=.014) for q in (-1, 1)]; [k.box(.06, .05, .70, q * .30, .02, 0, b=.014) for q in (-1, 1)]; k.M = m; m = k.at(0, 1.50, -2.90, -.22); louvres(k, 1.74, .30, 1, .22, -.3); k.M = m
    k.hose((-.80, 1.16, -3.07), (.80, 1.16, -3.07), .12, .028, 'dark', 9); k.box(.22, .18, .12, 0, .80, -3.0, 'dark', .03)
def turret(k):
    k.part = 'tur'; n = 44
    # the casting: seen from above two cheeks beside the gun, round behind; steep in front, flat on top, the roof falling towards the gun
    def r(a): c = math.cos(a); return 1.19 + .10 * math.exp(-((abs(a) - .72) / .34) ** 2) - .05 * max(0, -c) ** 2 - .05 * math.exp(-(a / .30) ** 2)
    V = []; LV = [(1.455, .90, 0), (1.53, .965, 0), (1.63, 1.0, 0), (1.76, .985, .2), (1.89, .925, .6), (1.99, .80, 1), (2.05, .62, 1), (2.085, .36, 1)]
    for y, f, t in LV:
        for i in range(n): a = (i / n * 2 - 1) * PI; R = r(a) * f; z = math.cos(a) * R; V.append((-math.sin(a) * R, y - t * .055 * (z + .2), TZ + z))
    k.add(V, [tuple(range(n)), tuple(range((len(LV) - 1) * n, len(LV) * n))] + [(l * n + i, l * n + (i + 1) % n, (l + 1) * n + (i + 1) % n, (l + 1) * n + i) for l in range(len(LV) - 1) for i in range(n)], 'paint', 0)
    # weld round the roof plate and the joint across it, lifting eyes, a strip of guard before the sights, the cable of the searchlight
    at = lambda a, f, y, t: (-math.sin(a) * r(a) * f, y - t * .055 * (math.cos(a) * r(a) * f + .2) + .006, TZ + math.cos(a) * r(a) * f)
    k.rod([at((i / 40 * 2 - 1) * PI, .80, 1.99, 1) for i in range(41)], .020, 'dark', 6); k.rod([at(-1.15, .79, 1.993, 1), at(-1.15, .36, 2.085, 1), at(1.15, .36, 2.085, 1), at(1.15, .79, 1.993, 1)], .014, 'dark', 6)
    k.rod([(-.60, 1.80, 1.36), (-.50, 1.93, 1.16), (-.30, 2.0, .92), (-.10, 2.045, .60), (-.16, 2.06, .34)], .022, 'dark', 7); k.box(.62, .07, .05, .62, 1.985, 1.06, b=.012, rx=.5)
    for a in (2.2, -2.2): q = at(a, .93, 1.89, .6); k.box(.10, .10, .05, *q, b=.02, ry=a)
    # gun in its canvas sleeve, sleeve of sheet metal in four lengths, the swelling that draws the smoke out
    y = 1.66; k.box(.50, .44, .24, 0, y + .01, 1.58, b=.08, taper=(.86, .80)); k.cyl(.20, .34, 0, y, 1.72, 'z', 'roll', 22, b=.06); k.cyl(.125, .16, 0, y, 1.94, 'z', 'dark', 20, b=.02)
    k.cyl(.092, 4.10, 0, y, 4.0, 'z', n=18, b=0); k.cyl(.138, .86, 0, y, 3.62, 'z', n=22, b=.05); [k.cyl(.104, .05, 0, y, z, 'z', 'dark', 18, b=.006) for z in (2.55, 3.13, 4.12, 4.78, 5.40)]; k.cyl(.104, .16, 0, y, 6.01, 'z', n=18, b=.012); k.cyl(.066, .02, 0, y, 6.095, 'z', 'dark', 14, b=0); k.cyl(.035, .14, -.27, y + .04, 1.66, 'z', 'dark', 9)
    # searchlight right of the gun on its arm
    k.box(.12, .12, .34, -.60, 1.80, 1.44, 'dark', .02); k.cyl(.22, .20, -.52, 1.84, 1.62, 'z', n=26, b=.04); k.cyl(.175, .02, -.52, 1.84, 1.722, 'z', 'dark', 24, b=0); k.cyl(.155, .03, -.52, 1.84, 1.735, 'z', n=24, b=.008); k.cyl(.10, .12, -.52, 1.84, 1.48, 'z', n=18, b=.03)  # its glass is behind a lid, as on most photographs
    # commander on the right: low cupola that turns, its glass blocks and sight in front, lid
    X, Z = -.52, -.03; k.cyl(.46, .09, X, 2.06, Z, n=36, b=.025); k.cyl(.36, .10, X, 2.14, Z, n=32, b=.03); k.cyl(.30, .05, X, 2.20, Z - .02, n=28, b=.02); k.box(.05, .05, .20, X + .14, 2.235, Z - .05, 'dark', .012)
    for i in range(5): a = -1.1 + i * .55; k.box(.17 if i != 2 else .24, .10 if i != 2 else .15, .10, X + math.sin(a) * .40, 2.13, Z + math.cos(a) * .40, b=.018, ry=a); k.box(.12 if i != 2 else .18, .055, .014, X + math.sin(a) * .458, 2.14, Z + math.cos(a) * .458, 'glass', .002, ry=a)
    # gunner on the left: round lid, his day sight in an armoured box, the night sight beside it
    k.cyl(.37, .05, .50, 2.065, -.20, n=32, b=.014); k.cyl(.31, .05, .50, 2.10, -.20, n=30, b=.02); k.box(.05, .05, .18, .62, 2.135, -.24, 'dark', .012); k.box(.14, .07, .09, .50, 2.12, -.02, b=.015)
    k.box(.30, .20, .36, .46, 2.05, .78, b=.025, taper=(.9, .9)); k.box(.20, .09, .016, .46, 2.06, .965, 'glass', .003); k.box(.22, .16, .24, .78, 2.0, .36, b=.02); k.box(.15, .08, .016, .78, 2.01, .485, 'glass', .003)
    # smoke tubes on the cheeks, in two slanted banks. The real ones are seven and five; at this size they would run together, so there are fewer and each has its true thickness
    for s, N in ((1, 5), (-1, 4)):
        for i in range(N): a = (.40 if s > 0 else .58) + i * .155; R = r(a) + .05; q = k.at(s * math.sin(a) * R, 1.74 + i * .018, TZ + math.cos(a) * R, .90, s * (a * .45)); k.cyl(.060, .34, 0, .10, 0, 'y', n=14, b=.008); k.cyl(.046, .02, 0, .275, 0, 'y', 'dark', 14, b=0); k.box(.10, .05, .12, 0, -.06, -.02, 'dark', .01); k.M = q
    # bins: one of a metre on the rear half of the right flank, with pressed ribs, and one across the back on the left; between them the wall is bare, and so is the cheek ahead. Measured on a photograph from the side
    def bin_(x, z, w, d, ry, h=.34, y=1.80): m = k.at(x, y, z, 0, ry); k.box(w, h, d, 0, 0, 0, b=.03); k.box(w + .03, .03, d + .03, 0, h / 2 + .005, 0, b=.01); [k.box(.05, .09, .02, q * w * .3, h / 2 - .05, d / 2 + .01, 'dark', .008) for q in (-1, 1)]; [k.box(w - .14, .05, .045, 0, e, d / 2 + .008, b=.014) for e in (-.11, .04)]; k.M = m
    bin_(-1.19, -.28, .98, .32, -1.40, .38, 1.80); bin_(.28, -1.00, 1.00, .34, PI - .08, .38, 1.82); bin_(1.19, -.10, .60, .22, 1.30, .26, 1.78)
    m = k.at(.93, 1.82, -.66, 0, .62); k.cyl(.11, .86, 0, 0, 0, 'x', n=20, b=.02); [k.cyl(.12, .04, q * .28, 0, 0, 'x', 'dark', 20, b=.006) for q in (-1, 1)]; k.M = m
    [k.rod([(s * .88, 1.92, .96), (s * .92, 2.0, .98), (s * 1.0, 1.98, .78), (s * 1.0, 1.90, .76)], .020, 'dark') for s in (-1, 1)]; k.box(.24, .12, .24, -.02, 2.02, -.60, b=.012); k.part = 'hull'
if __name__ == '__main__': save('t72', lambda k: (hull(k), turret(k)), OUT)
