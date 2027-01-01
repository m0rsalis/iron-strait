# The Marder 1A2, built from a side drawing and photographs: the free scan of it was a plain slab with a brown lump on it at the size the game shows.
# usage: Blender -b --factory-startup -noaudio -P marder.py -- <outDir>    writes marder.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -.08  # the turret turns here
WZ = [2.05, 1.26, .48, -.30, -1.09, -1.87]; WY = .42; WR = .33
SL = math.atan2(1.89 - 1.35, 2.94 - .755)  # slope of the long nose
def nose(z): return 1.89 - (z - .755) * math.tan(SL) if z > .755 else 1.89
def louvres(k, w, d, n, b=.075):  # coarse bars over a black pit, lying in the plane x, z of the frame that is set
    k.box(w - .06, .02, d - .06, 0, .005, 0, 'dark', .002); [k.box(w, .07, .05, 0, .03, q * (d / 2 - .025), b=.012) for q in (-1, 1)]; [k.box(.05, .07, d, q * (w / 2 - .025), .03, 0, b=.012) for q in (-1, 1)]
    [k.box(w - .08, .05, b * .55, 0, .035, (i - (n - 1) / 2) * (d - .10) / n, b=.006, rx=.35) for i in range(n)]
def hull(k):
    # the trough between the tracks, then the body above them: wedge nose, flat roof, flanks leaning in
    k.prism([(.45, -2.80), (.86, -3.22), (1.34, -3.27), (1.34, 3.05), (1.06, 3.40), (.50, 2.55)], -1.02, 1.02, b=.02)
    k.loft([(1.30, 2.98, 1.50), (1.36, 2.92, 1.48), (1.89, .755, 1.27), (1.89, -3.20, 1.22), (1.80, -3.30, 1.22), (1.30, -3.30, 1.52)], b=.022)
    tilt = math.atan2(.27, .55)
    flank = lambda y: 1.50 - (y - 1.33) * .49
    for s in (-1, 1):
        # shelf over the tracks and the skirt: four plates hung on hinges, their lower edge in waves
        k.prism([(1.28, -3.20), (1.335, -3.20), (1.335, 3.10), (1.28, 3.10)], s * 1.00, s * 1.60, b=.01)
        for z0, z1 in ((-3.12, -1.58), (-1.54, -.02), (.02, 1.55), (1.59, 3.12)):
            zm = (z0 + z1) / 2; k.prism([(1.30, z0), (1.30, z1), (.86, z1), (.74, zm + .08), (.74, zm - .02), (.86, z0)], s * 1.575, s * 1.61, b=.008)
            k.box(.03, .045, z1 - z0 - .06, s * 1.615, 1.265, zm, b=.008); k.box(.03, .035, z1 - z0 - .06, s * 1.615, .965, zm, b=.008); [k.box(.05, .09, .07, s * 1.615, y, z1 - .02, 'dark', .012) for y in (1.27, .95)]; k.box(.05, .075, .15, s * 1.59, .815, zm + .02, 'dark', .01)
        # mudguards: in front the flap drops beside the track, behind it hangs down with a white disc
        k.loft([(1.335, 3.08, 1.60), (1.30, 3.30, 1.60), (1.05, 3.46, 1.56), (1.02, 3.43, 1.56), (1.26, 3.27, 1.60), (1.28, 3.08, 1.60)], (.98, s), b=.01)
        k.loft([(1.33, -3.18, 1.60), (1.26, -3.38, 1.60), (.80, -3.50, 1.52), (.79, -3.46, 1.52), (1.22, -3.34, 1.60), (1.28, -3.18, 1.60)], (1.06, s), b=.01); k.box(.10, .10, .02, s * 1.44, .98, -3.475, 'red' if s < 0 else 'white', .01)
        # running gear: six rubber tyred wheels with a dished disc and a ring of holes, sprocket in front, idler behind
        for z in WZ:
            k.ring([(WR, -.125), (WR, .125), (WR - .055, .135), (WR - .055, -.135)], s * 1.30, WY, z, 'rubber', 32); k.ring([(WR - .055, -.11), (WR - .055, .11), (.215, .05), (.10, .085), (.10, -.085), (.215, -.05)], s * 1.30, WY, z, n=32)
            k.cyl(.085, .13, s * 1.385, WY, z, 'x', n=16, b=.025); [k.cyl(.030, .03, s * 1.355, WY + math.cos(a) * .175, z + math.sin(a) * .175, 'x', 'dark', 8, b=0) for a in [i * PI / 5 for i in range(10)]]; k.box(.09, .12, .50, s * 1.08, .52, z + .20, 'dark', .02, rx=.40)
        sp = (2.89, .74, .275); idl = (-2.70, .74, .29)
        for q in (-1, 1):
            c = s * 1.30 + q * .11; k.ring([(sp[2] - .03, -.022), (sp[2] - .03, .022), (.10, .03), (.10, -.03)], c, sp[1], sp[0]); [k.box(.036, .075, .06, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI / 6 for i in range(12)]]
            k.ring([(idl[2], -.04), (idl[2], .04), (idl[2] - .06, .045), (.10, .05), (.10, -.05), (idl[2] - .06, -.045)], c, idl[1], idl[0])
        k.cyl(.12, .28, s * 1.30, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.095, .30, s * 1.30, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .62, 4); ar(sp[0], sp[1], sp[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 16): t = i / 16; P.append((sp[1] + sp[2] + .03 + (idl[1] + idl[2] - sp[1] - sp[2]) * t - math.sin(t * PI) * .03 - .014 * math.sin(t * PI * 3) ** 2, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .42, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .42, -PI / 2, 3); P.append(P[0])
        k.belt(s * 1.30, P, .40)
        # flank: two ports in ball mounts, grips in two rows, the tow cable along the shelf
        for z in (-1.22, -1.66): x = flank(1.60); k.cyl(.135, .05, s * (x + .01), 1.60, z, 'x', n=24, b=.018, rz=s * tilt); k.cyl(.095, .05, s * (x + .035), 1.60, z, 'x', 'dark', 20, b=.012, rz=s * tilt); k.cyl(.045, .05, s * (x + .06), 1.60, z, 'x', 'steel', 12, b=.01, rz=s * tilt)
        for z in (.52, .02, -.48):
            for y in (1.74, 1.47): x = flank(y); k.rod([(s * (x - .01), y, z - .08), (s * (x + .05), y + .02, z - .07), (s * (x + .05), y + .02, z + .07), (s * (x - .01), y, z + .08)], .018, 'dark')
        k.rod([(s * 1.555, 1.37, 2.15 - i * .5) for i in range(11)], .030, 'dark', 8); [k.cyl(.065, .05, s * 1.555, 1.37, z, 'y', 'dark', 14, b=.01) for z in (2.24, -2.94)]; [k.box(.10, .05, .05, s * 1.54, 1.375, z, b=.01) for z in (1.57, .78, 0, -.78, -1.56, -2.34)]
        # pioneer tools and a locker behind the ports
        k.locker(.16, .22, .74, s * (flank(1.52) - .01), 1.49, -2.62, s, 2) if s < 0 else (k.rod([(flank(1.72) + .05, 1.72, -2.10), (flank(1.72) + .05, 1.72, -2.90)], .024, 'wood'), k.box(.05, .17, .26, flank(1.72) + .05, 1.72, -3.03, 'dark', .012, rz=tilt), k.rod([(flank(1.52) + .05, 1.52, -2.02), (flank(1.52) + .05, 1.52, -3.08)], .026, 'dark'), [k.box(.07, .32, .05, flank(1.62) + .04, 1.62, z, b=.01, rz=tilt) for z in (-2.25, -2.80)])
        # lamps on the shoulders of the nose behind bent guards, mirrors on rods, tow hooks
        k.lamp(s * 1.16, 1.50, 2.82, .105); k.rod([(s * 1.34, 1.38, 2.62), (s * 1.42, 1.72, 2.60)], .016, 'dark'); k.box(.20, .15, .04, s * 1.44, 1.78, 2.60, 'dark', .015); k.box(.17, .12, .012, s * 1.44, 1.78, 2.575, 'glass', .002)
        k.box(.13, .16, .14, s * .70, .96, 3.20, b=.02); k.rod([(s * .70, .92, 3.28), (s * .70, .86, 3.42), (s * .70, 1.02, 3.43)], .030, 'dark')
        [k.box(.06, .10, .14, s * 1.17, 1.92, z, b=.025, taper=(.6, .6)) for z in (.60, -3.02)]
        # stern: louvres of the two radiators beside the ramp, slanted ones on the corners
        m = k.at(s * .86, 1.24, -3.29, -PI / 2); louvres(k, .48, .88, 8); k.M = m; m = k.at(s * 1.27, 1.60, -3.31, -PI / 2, 0, s * .30); louvres(k, .40, .44, 5); k.M = m
        k.box(.24, .12, .10, s * 1.10, 1.83, -3.33, b=.02); k.box(.08, .07, .02, s * 1.14, 1.83, -3.385, 'red', .008)
    # the glacis: the big cover over the engine with its seam and strips to walk on, the exhaust under louvres on the right, the bolted plate of the nose
    m = k.at(-.34, nose(1.86), 1.86, SL); k.box(1.62, .02, 1.74, 0, .006, 0, 'dark', .002); k.box(1.50, .05, 1.62, 0, .018, 0, b=.012); [k.box(1.36, .040, .07, 0, .05, -.66 + i * .22, b=.008) for i in range(7)]; [k.box(.14, .06, .08, x, .035, -.80, 'dark', .012) for x in (-.55, .55)]; k.bolts([(x, .035, z) for x in (-.72, .72) for z in (-.6, -.3, 0, .3, .6)], .022, .03); k.M = m
    m = k.at(0, 1.20, 3.235, .88); k.box(1.86, .03, .30, 0, .015, 0, b=.01); k.bolts([(-.84 + i * .28, .035, .11) for i in range(7)], .022, .022); k.M = m; k.rod([(-.95, 1.37, 2.96), (.95, 1.37, 2.96)], .022, 'paint')
    # driver on the left behind three periscopes, his lid; the lid of the man behind him
    m = k.at(.74, nose(1.62), 1.62, SL); k.hatch(0, 0, 0, .28, 3, -.75, .75); k.M = m
    k.cyl(.10, .10, -1.02, 1.91, .45, n=18, b=.025)
    # roof: louvres of the cooling air on the right of the turret, two long lids over the men behind, periscopes along the edges, ventilator
    m = k.at(0, 1.895, -1.42); louvres(k, 1.50, .30, 3, .10); k.M = m
    for s in (-1, 1):
        k.box(.94, .03, 1.28, s * .50, 1.895, -2.34, 'dark', .002); k.box(.84, .05, 1.16, s * .50, 1.93, -2.34, b=.022); [k.box(.10, .06, .14, s * .95, 1.93, z, b=.015) for z in (-2.72, -1.96)]; k.rod([(s * .20, 1.95, -2.50), (s * .20, 2.0, -2.48), (s * .20, 2.0, -2.22), (s * .20, 1.95, -2.20)], .016, 'dark'); [k.box(.045, .03, 1.0, s * (.50 + q), 1.962, -2.34, b=.008) for q in (-.20, .18)]
        for z in (-1.20, -1.68, -2.34): k.box(.13, .10, .24, s * 1.10, 1.93, z, b=.018); k.box(.014, .055, .18, s * 1.17, 1.945, z, 'glass', .002)
    k.cyl(.15, .10, -.98, 1.94, -.98, n=22, b=.03); k.cyl(1.06, .07, 0, 1.91, TZ, n=44, b=.02)
def turret(k):
    k.part = 'tur'; m = k.at(0, 0, TZ)
    # flat body of plates: a wedge in front, slanted cheeks, cut corners behind
    low = [(-.50, .88), (.50, .88), (.98, .34), (1.00, -.42), (.56, -.80), (-.56, -.80), (-1.00, -.42), (-.98, .34)]; top = [(-.36, .58), (.36, .58), (.80, .22), (.84, -.34), (.48, -.64), (-.48, -.64), (-.84, -.34), (-.80, .22)]; n = 8
    k.add([(x, 1.935, z) for x, z in low] + [(x, 2.02, z) for x, z in low] + [(x, 2.24, z) for x, z in top], [tuple(range(n)), tuple(range(2 * n, 3 * n))] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in (0, 1) for i in range(n)], 'paint', .016)
    # gunner left, commander right: lids with a crown of vision blocks
    k.hatch(.46, 2.24, -.14, .25, 5, -1.2, .7); k.hatch(-.46, 2.24, -.14, .27, 6, -1.6, .7)
    # the column with the crown mount: round cheeks, the gun above everything
    k.cyl(.27, .22, 0, 2.33, -.34, n=26, b=.03, r2=.22)
    k.loft([(2.38, .10, .15), (2.66, .02, .17), (2.90, -.22, .20), (2.95, -.52, .21), (2.88, -.96, .17), (2.50, -1.04, .15), (2.36, -.78, .18)], b=.05)
    for s in (-1, 1): k.cyl(.30, .05, s * .215, 2.64, -.44, 'x', n=30, b=.015); k.cyl(.10, .05, s * .25, 2.64, -.44, 'x', 'dark', 16, b=.012); [k.cyl(.020, .03, s * .245, 2.64 + math.cos(a) * .23, -.44 + math.sin(a) * .23, 'x', 'dark', 6, b=0) for a in [i * PI / 5 for i in range(10)]]
    k.box(.20, .20, .30, 0, 2.67, .12, b=.04, taper=(.8, .8)); k.cyl(.070, .34, 0, 2.67, .40, 'z', 'dark', 16, b=.01); k.cyl(.052, 1.16, 0, 2.67, 1.12, 'z', 'dark', 14, b=0); k.cyl(.074, .17, 0, 2.67, 1.70, 'z', 'dark', 14, b=.01); k.cyl(.034, .46, -.13, 2.60, .34, 'z', 'dark', 10)
    # box of the searchlight on the left of the gun, its lid open to the front, the belt boxes on the right
    k.box(.30, .38, .42, .40, 2.80, -.38, b=.02); k.box(.34, .04, .46, .40, 3.0, -.38, b=.012); k.box(.24, .28, .016, .40, 2.80, -.168, 'glass', .003); k.box(.10, .22, .10, .28, 2.56, -.38, b=.02)
    k.box(.20, .26, .36, -.34, 2.62, -.62, b=.02); k.box(.16, .05, .30, -.34, 2.77, -.62, 'dark', .012)
    # six smoke mortars in two rows on the left, the guard round the gunner's sight before them
    for i in range(3):
        for j in range(2): q = k.at(.34 + j * .15, 2.46 + i * .13, .14 - i * .04, .95, .30); k.cyl(.052, .25, 0, .06, 0, 'y', 'dark', 14, b=.008); k.cyl(.058, .03, 0, .12, 0, 'y', n=14, b=.004); k.M = q
    k.box(.10, .40, .08, .36, 2.52, -.02, b=.015)
    k.box(.24, .17, .20, .42, 2.32, .34, b=.02); k.box(.19, .10, .014, .42, 2.33, .446, 'glass', .002); k.rod([(.27, 2.24, .48), (.27, 2.46, .48), (.57, 2.46, .48), (.57, 2.24, .48)], .016)
    # the missile launcher on its post at the commander's right hand
    k.cyl(.05, .30, -.76, 2.36, .02, n=12, b=.01); k.box(.16, .18, .30, -.76, 2.50, .02, b=.02); q = k.at(-.76, 2.66, .10, -.05); k.cyl(.085, 1.16, 0, 0, 0, 'z', 'round', 20, b=.008); [k.cyl(.098, .07, 0, 0, z, 'z', 'dark', 20, b=.008) for z in (-.56, -.14, .24, .56)]; k.box(.13, .13, .30, .14, -.05, -.10, 'dark', .02); k.M = q
    # bolts on the cheeks, lifting eyes, a roll on the back
    for s in (-1, 1): [k.cyl(.026, .03, s * .995, 2.0, .20 - i * .26, 'x', 'dark', 8, b=0) for i in range(3)]; k.rod([(s * .62, 2.25, -.44), (s * .68, 2.31, -.46), (s * .62, 2.26, -.54)], .018, 'paint')
    k.tarp(.95, .11, 0, 2.10, -.88, 'x', 3, 'pack'); k.M = m; k.part = 'hull'
save('marder', lambda k: (hull(k), turret(k)), OUT)
