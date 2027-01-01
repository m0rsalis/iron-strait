# The MT-LB, built from a three-sided drawing and photographs (one of them from above): the free model of it is bare plates.
# usage: Blender -b --factory-startup -noaudio -P mtlb.py -- <outDir>    writes mtlb.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TX, TZ = -.62, 1.30  # the turret turns here, right front
WZ = [1.94, 1.16, .38, -.40, -1.18, -1.96]
def hull(k):
    k.prism([(.40, -2.65), (.70, -3.02), (1.12, -3.07), (1.12, 2.90), (.93, 3.26), (.40, 2.40)], -1.04, 1.04, b=.02)
    k.loft([(.90, 3.24, .97), (1.13, 3.42, .97), (1.24, 3.42, .97), (1.46, 2.02, 1.03), (1.08, 2.02, 1.03)], b=.02)
    # body: a shoulder all round, drawn in at the front where the crew sits
    k.loft([(1.11, 2.42, 1.05), (1.50, 2.03, .99), (1.50, 1.15, 1.20), (1.11, 1.15, 1.32)], b=.016); k.loft([(1.11, 1.17, 1.32), (1.50, 1.17, 1.20), (1.50, -3.00, 1.20), (1.11, -3.06, 1.32)], b=.016)
    k.loft([(1.48, 2.05, 1.00), (1.68, 1.85, .84), (1.68, 1.15, 1.00), (1.48, 1.15, 1.215)], b=.018); k.loft([(1.48, 1.17, 1.215), (1.68, 1.17, 1.00), (1.68, -2.90, 1.00), (1.48, -3.01, 1.215)], b=.018)
    for s in (-1, 1):
        # windscreen with its armoured lid folded up
        m = k.at(s * .47, 1.585, 1.955, PI / 4); k.box(.62, .05, .27, 0, .005, 0, b=.015); k.box(.50, .05, .17, 0, .018, .01, 'glass', .006); k.M = m; k.box(.58, .030, .24, s * .47, 1.79, 1.93, b=.012, rx=-.30); [k.box(.05, .08, .07, s * .47 + q, 1.72, 1.82, b=.012) for q in (-.20, .20)]
        # mudguard with the headlamp in its cage
        k.prism([(1.05, 1.98), (1.11, 1.98), (1.09, 2.95), (.80, 3.20), (.765, 3.16), (1.03, 2.92)], s * 1.00, s * 1.43, b=.012); k.prism([(1.05, -3.06), (1.11, -3.06), (1.11, 2.02), (1.05, 2.02)], s * 1.0, s * 1.345, b=.01); k.lamp(s * 1.19, 1.27, 2.62, .11); k.box(.28, .05, .24, s * 1.19, 1.12, 2.60, b=.015)
        k.prism([(1.05, -3.04), (1.11, -3.04), (.86, -3.22), (.82, -3.18)], s * 1.0, s * 1.42, b=.01)
        # running gear: six big wheels with pressed rims, the track runs on top of them; toothed wheel in front, holed wheel behind
        for z in WZ:
            k.ring([(.342, -.13), (.342, .13), (.288, .14), (.288, -.14)], s * 1.255, .37, z, 'rubber', 32); k.ring([(.288, -.11), (.288, .11), (.235, .05), (.11, .07), (.11, -.07), (.235, -.05)], s * 1.255, .37, z, n=32); k.cyl(.09, .14, s * 1.335, .37, z, 'x', n=16, b=.025); k.bolts([(s * 1.345, .37 + math.cos(a) * .165, z + math.sin(a) * .165) for a in [i * PI / 4 for i in range(8)]], .016, .03, 'x'); k.box(.08, .11, .48, s * 1.08, .48, z + .18, 'dark', .02, rx=.42)
        sp = (2.66, .67, .29); idl = (-2.72, .65, .27)
        for q in (-1, 1):
            c = s * 1.255 + q * .11; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.11, .03), (.11, -.03)], c, sp[1], sp[0]); [k.box(.035, .07, .055, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI / 7 for i in range(14)]]
            k.ring([(idl[2], -.035), (idl[2], .035), (idl[2] - .055, .04), (idl[2] - .055, -.04)], c, idl[1], idl[0]); [k.box(.04, .17, .085, c, idl[1] + math.cos(a) * .14, idl[0] + math.sin(a) * .14, b=.012, rx=a) for a in [i * PI / 3 for i in range(6)]]
        k.cyl(.13, .30, s * 1.255, sp[1], sp[0], 'x', n=18, b=.03); k.cyl(.10, .32, s * 1.255, idl[1], idl[0], 'x', n=16, b=.03)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], .37, .36, -PI / 2, -PI / 2 + .55, 4); ar(sp[0], sp[1], sp[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 18): t = i / 18; P.append((.99 + (.95 - .99) * t - .20 * math.sin(t * PI) ** .45 - .010 * math.sin(t * PI * 5) ** 2, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .55, 9); ar(WZ[-1], .37, .36, -PI / 2 - .5, -PI / 2, 3); P.append(P[0]); k.belt(s * 1.255, P, .35, .111)
        # side: a loop of tow cable, hand grips, a firing port, the step for climbing up; rear corner lamps
        tl = math.atan2(.12, .39); X = lambda y: s * (1.32 - (y - 1.11) * .308 + .022)
        k.rod([(X(1.34), 1.34, .02), (X(1.38), 1.38, -.20), (X(1.38), 1.38, -1.10), (X(1.33), 1.33, -1.30), (X(1.26), 1.26, -1.36), (X(1.20), 1.20, -1.28), (X(1.17), 1.17, -1.05), (X(1.20), 1.20, -.30), (X(1.30), 1.30, .0)], .022, 'dark', 7); k.box(.05, .10, .12, X(1.33), 1.33, .05, 'dark', .015, rz=s * tl)
        [k.rod([(X(1.40), 1.40, z), (X(1.40) + s * .06, 1.39, z), (X(1.28) + s * .06, 1.27, z), (X(1.28), 1.28, z)], .014, 'paint', 6) for z in (-1.62, 1.28)]; k.cyl(.10, .05, X(1.34), 1.34, -1.50, 'x', n=18, b=.015, rz=s * tl); k.box(.10, .03, .26, s * 1.36, 1.14, .55, b=.008)
        [k.box(.06, .09, .12, s * .95, 1.71, z, b=.02, taper=(.6, .6)) for z in (.95, -2.82)]; k.cyl(.07, .15, s * .84, 1.76, -2.72, 'z', 'dark', 14, b=.02); k.cyl(.058, .012, s * .84, 1.76, -2.80, 'z', 'red', 14, b=0)
    # nose: the wave board lies folded on it, with stiffeners and hinges; tow hooks below
    a = math.atan2(1.46 - 1.24, 3.42 - 2.02); m = k.at(0, 1.35, 2.72, a); k.box(1.62, .035, .92, 0, .035, .08, b=.014); [k.box(1.56, .045, .05, 0, .065, z, b=.014) for z in (-.34, .50)]; [k.box(.05, .045, .86, x, .065, .08, b=.014) for x in (-.77, .77)]; [k.box(.14, .06, .10, x, .06, .60, 'dark', .012) for x in (-.55, 0, .55)]; k.M = m
    for s in (-1, 1): k.box(.10, .14, .12, s * .60, .86, 3.16, b=.02); k.rod([(s * .60, .80, 3.20), (s * .60, .77, 3.32), (s * .60, .90, 3.34)], .026, 'dark')
    # roof: the driver's lid beside the turret, louvres on the left shoulder, covers over the engine between them
    k.hatch(.50, 1.68, 1.30, .27, 3, -.75, .75)
    m = k.at(1.105, 1.60, .42, 0, 0, -.755); k.box(.27, .05, 1.42, 0, .0, 0, b=.01); k.box(.19, .02, 1.34, 0, .025, 0, 'dark', .002); [k.box(.19, .045, .028, 0, .035, -.63 + i * .09, b=.004) for i in range(15)]; k.M = m
    k.box(.98, .04, .84, .02, 1.69, .36, b=.014); k.box(.60, .03, .60, .22, 1.715, .36, b=.014); k.bolts([(.02 + x, 1.72, .36 + z) for x in (-.45, .45) for z in (-.38, -.13, .13, .38)], .022, .024)
    for w, d, x, z in ((.46, .52, -.66, .30),):
        k.box(w - .04, .02, d - .04, x, 1.69, z, 'dark', .002); [k.box(w, .08, .05, x, 1.715, z + q * (d / 2 - .025), b=.012) for q in (-1, 1)]; [k.box(.05, .08, d, x + q * (w / 2 - .025), 1.715, z, b=.012) for q in (-1, 1)]; n = round((d - .12) / .085); [k.box(w - .09, .06, .026, x, 1.725, z - (n - 1) * .0425 + i * .085, b=.004, rx=.5) for i in range(n)]
    k.cyl(.075, .62, .78, 1.76, -.32, 'z', 'rust', 16, b=.012); k.cyl(.060, .02, .78, 1.76, -.635, 'z', 'rubber', 16, b=0)  # exhaust
    # two lids over the men, hinged at the sides
    for s in (-1, 1):
        k.box(.80, .04, .92, s * .47, 1.69, -1.42, b=.012); k.box(.72, .045, .84, s * .47, 1.715, -1.42, b=.02); [k.box(.10, .06, .12, s * .88, 1.71, z, b=.015) for z in (-1.68, -1.16)]; k.rod([(s * .18, 1.73, -1.52), (s * .18, 1.775, -1.50), (s * .18, 1.775, -1.34), (s * .18, 1.73, -1.32)], .014, 'dark'); [k.box(.52, .032, .03, s * .47, 1.74, -1.42 + q, b=.008) for q in (-.22, .22)]
    k.cyl(.14, .11, .0, 1.73, -.55, n=22, b=.035); k.cyl(.17, .03, .0, 1.79, -.55, n=22, b=.012)
    # what the crew keeps behind: a rolled tarpaulin across, boxes
    k.tarp(1.35, .13, 0, 1.81, -2.22, 'x', 3, 'pack'); k.box(.52, .17, .24, -.40, 1.765, -2.56, 'paint', .018); k.box(.46, .15, .24, .28, 1.755, -2.56, 'roll', .03)
def turret(k):  # a small cone with one machine gun
    k.part = 'tur'; m = k.at(TX, 0, TZ); k.cyl(.50, .05, 0, 1.70, 0, n=32, b=.012); n = 16; A = [PI / n + i / n * 2 * PI for i in range(n)]
    V = [(math.sin(a) * .46, 1.725, math.cos(a) * .46) for a in A] + [(math.sin(a) * .27, 1.99, math.cos(a) * .25 - .03) for a in A]; k.add(V, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], 'paint', .014, cap=.5)
    k.cyl(.20, .05, 0, 2.01, -.04, n=24, b=.018); k.box(.04, .04, .16, .05, 2.045, -.04, 'dark', .012); k.box(.18, .17, .22, .04, 1.87, .36, b=.03); k.cyl(.050, .44, .04, 1.88, .62, 'z', 'dark', 14, b=.008); k.cyl(.046, .48, .04, 1.88, 1.02, 'z', 'dark', 12, b=0); k.cyl(.060, .09, .04, 1.88, 1.26, 'z', 'dark', 12, b=.008)
    k.box(.12, .11, .14, -.20, 1.95, .17, b=.02); k.box(.085, .07, .012, -.20, 1.96, .245, 'glass', .002); k.cyl(.085, .11, .31, 1.95, .14, 'z', n=18, b=.025); k.cyl(.072, .014, .31, 1.95, .198, 'z', 'glass', 18, b=0); k.M = m; k.part = 'hull'
save('mtlb', lambda k: (hull(k), turret(k)), OUT)
