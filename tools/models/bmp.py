# The BMP-2, built from a five-sided drawing and photographs: the free scan of it came out crumpled at the size the game shows.
# usage: Blender -b --factory-startup -noaudio -P bmp.py -- <outDir>    writes bmp2.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ = -.62  # the turret turns here: 4 m behind the tip of the nose, measured on a photograph square from the side
WZ = [1.48, .83, .17, -.50, -1.18, -1.90]
SL = math.atan2(1.63 - 1.24, 3.40 - 1.50)  # slope of the long nose
def nose(z): return 1.63 - (z - 1.50) * math.tan(SL) if z > 1.5 else 1.63 + (1.5 - z) * .0066
def hull(k):
    k.prism([(.42, -2.75), (.80, -3.20), (1.24, -3.25), (1.24, 3.28), (1.12, 3.34), (.42, 2.10)], -1.05, 1.05, b=.02)
    k.loft([(1.16, 3.40, 1.26), (1.24, 3.40, 1.26), (1.63, 1.50, 1.24), (1.66, -3.05, 1.20), (1.58, -3.17, 1.20), (1.22, -3.28, 1.42), (1.20, 2.60, 1.42)], b=.022)
    k.cyl(.98, .09, 0, 1.69, TZ, n=40, b=.02)
    tilt = math.atan2(.20, .40)
    for s in (-1, 1):
        # covers over the tracks, one plain panel each (its ribs are finer than a point of the screen), drooping at both ends
        top = [(1.20, -3.14), (1.27, -3.04), (1.27, 2.60), (1.06, 3.04), (1.00, 3.00), (1.21, 2.56), (1.21, -3.00)]
        k.prism(top, s * 1.02, s * 1.56, b=.01); k.prism([(.90, -2.50), (1.03, -3.05), (1.18, -3.16), (1.27, -3.05), (1.27, 2.60), (1.10, 2.97), (.98, 3.0), (.90, 2.38)], s * 1.53, s * 1.575, b=.01)
        for z0, z1 in ((-2.40, -.86), (-.80, .74), (.80, 2.30)):
            k.box(.05, .27, z1 - z0 - .09, s * 1.582, 1.075, (z0 + z1) / 2, b=.014); k.box(.03, .36, .05, s * 1.582, 1.08, z1 + .03, b=.008)
        [k.box(.05, .05, .09, s * 1.50, 1.285, z, b=.01) for z in (-2.3, -1.2, -.1, 1.0, 2.1)]
        # firing ports with the periscopes of the men behind them
        for z in (-2.72, -2.02, -1.32): k.cyl(.135, .05, s * 1.335, 1.40, z, 'x', n=22, b=.015, rz=s * tilt); k.cyl(.055, .07, s * 1.355, 1.41, z, 'x', 'dark', 12, b=.01, rz=s * tilt); k.box(.11, .09, .20, s * 1.08, 1.69, z + .12, b=.018); k.box(.014, .05, .15, s * 1.14, 1.70, z + .12, 'glass', .002)
        k.box(.05, .20, .46, s * 1.32, 1.43, .55, b=.02, rz=s * tilt); k.cyl(.10, .04, s * 1.335, 1.40, 1.35, 'x', n=18, b=.012, rz=s * tilt)
        # running gear: six single wheels, each a plain disc (its pressed spokes are finer than a point of the screen), sprocket in front, idler behind
        for z in WZ:
            k.ring([(.318, -.115), (.318, .115), (.262, .125), (.262, -.125)], s * 1.30, .345, z, 'rubber', 30); k.ring([(.262, -.10), (.262, .10), (.20, .03), (.09, .055), (.09, -.055), (.20, -.03)], s * 1.30, .345, z, n=30)
            k.cyl(.245, .04, s * 1.375, .345, z, 'x', n=28, b=.012); k.cyl(.075, .10, s * 1.41, .345, z, 'x', n=14, b=.02); k.box(.09, .11, .46, s * 1.10, .45, z + .18, 'dark', .02, rx=.45)
        for z in (1.25, .60, -2.05): k.cyl(.045, .46, s * 1.12, .78, z, 'y', 'dark', 10, rx=.35)
        sp = (2.13, .66, .255); idl = (-2.58, .66, .275)
        for q in (-1, 1):
            c = s * 1.30 + q * .10; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.10, .03), (.10, -.03)], c, sp[1], sp[0]); [k.box(.035, .07, .055, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI / 6 for i in range(12)]]
            k.ring([(idl[2], -.035), (idl[2], .035), (idl[2] - .055, .04), (idl[2] - .055, -.04)], c, idl[1], idl[0]); [k.box(.04, .17, .075, c, idl[1] + math.cos(a) * .14, idl[0] + math.sin(a) * .14, b=.012, rx=a) for a in [i * PI / 3 for i in range(6)]]
        k.cyl(.11, .26, s * 1.30, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.085, .28, s * 1.30, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], .345, .335, -PI / 2, -PI / 2 + .7, 4); ar(sp[0], sp[1], sp[2] + .03, -.80, PI / 2, 9)
        for i in range(1, 14): t = i / 14; P.append((sp[1] + sp[2] + .03 + (idl[1] + idl[2] - sp[1] - sp[2]) * t - math.sin(t * PI) * .04 - .014 * math.sin(t * PI * 4) ** 2, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .6, 9); ar(WZ[-1], .345, .335, -PI / 2 - .55, -PI / 2, 3); P.append(P[0])
        k.belt(s * 1.30, P)
        # lamps on the shoulders of the nose, tow hooks, lifting eyes, the cable along the edge of the roof
        k.lamp(s * 1.06, nose(2.72) + .13, 2.72, .095); k.box(.10, .14, .14, s * .62, .86, 2.92, b=.02); k.rod([(s * .62, .80, 2.98), (s * .62, .76, 3.10), (s * .62, .90, 3.12)], .026, 'dark')
        [k.box(.06, .10, .13, s * 1.15, 1.70, z, b=.025, taper=(.6, .6)) for z in (1.30, -2.98)]; k.box(.10, .10, .05, s * 1.25, 1.46, -3.24, 'red', .015)
    k.hose((-1.13, 1.69, .95), (-1.13, 1.70, -2.90), .0, .022, 'dark', 8)
    # the folded wave board lies flush on the wedge, with three flat ribs, the seam and bolts of the cover over the gearbox
    m = k.at(0, 1.435, 2.45, SL); k.box(2.34, .030, .78, 0, .010, .50, b=.012); [k.box(1.96, .035, .075, 0, .030, .28 + i * .22, b=.014) for i in range(3)]
    k.box(1.14, .020, .83, -.58, .012, -.40, 'dark', .002); k.box(1.05, .045, .74, -.58, .032, -.40, b=.012); k.M = m
    # driver in front of the squad leader on the left, the louvres of the engine on the right
    m = k.at(.60, nose(1.92), 1.92, SL); k.hatch(0, 0, 0, .27, 3, -.75, .75); k.M = m; k.hatch(.62, 1.645, 1.12, .25, 3, -.75, .75)
    for w, d, x, z in ((.74, .58, -.62, 1.12), (.20, .58, -.10, 1.12)):
        k.box(w - .04, .02, d - .04, x, 1.645, z, 'dark', .002); [k.box(w, .08, .05, x, 1.675, z + q * (d / 2 - .025), b=.012) for q in (-1, 1)]; [k.box(.05, .08, d, x + q * (w / 2 - .025), 1.675, z, b=.012) for q in (-1, 1)]; n = round((d - .12) / .15); [k.box(w - .09, .05, .07, x, 1.685, z - (n - 1) * .075 + i * .15, b=.004, rx=.4) for i in range(n)]
    k.box(.16, .13, .34, -1.10, 1.68, .55, 'dark', .03); k.cyl(.15, .12, .98, 1.71, .60, n=22, b=.03); k.cyl(.18, .035, .98, 1.78, .60, n=22, b=.012)
    # two long lids over the men, hinged outwards
    for s in (-1, 1):
        k.box(.93, .020, 1.15, s * .49, 1.690, -2.36, 'dark', .002); k.box(.84, .05, 1.06, s * .49, 1.70, -2.36, b=.02); [k.box(.10, .06, .13, s * .93, 1.70, z, b=.015) for z in (-2.70, -2.02)];
    k.cyl(.15, .12, -.86, 1.73, -1.52, n=22, b=.035); k.cyl(.11, .10, .86, 1.72, -1.55, n=18, b=.03)
    # the beam for boggy ground across the stern, on two brackets
    k.cyl(.105, 2.55, 0, 1.68, -3.30, 'x', 'log', 14, b=.02); [k.cyl(.112, .05, x, 1.68, -3.30, 'x', 'dark', 14, b=0) for x in (-.85, .85)]; [k.box(.08, .16, .22, x, 1.58, -3.24, b=.015) for x in (-.85, .85)]
def turret(k):  # a low cone of flat plates: 1.8 m across at the foot, 1.3 m at the roof, .36 m high
    k.part = 'tur'; m = k.at(0, 0, TZ); n = 12; A = [PI / n + i / n * 2 * PI for i in range(n)]; T = 2.09
    V = [(math.sin(a) * r, y, math.cos(a) * r) for r, y in ((.92, 1.735), (.90, 1.79), (.66, T)) for a in A]
    k.add(V, [tuple(range(n)), tuple(range(2 * n, 3 * n))] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in (0, 1) for i in range(n)], 'paint', .016, smooth=False)
    k.rod([(math.sin(a) * .66, T, math.cos(a) * .66) for a in A + A[:1]], .018, 'paint', 6)
    # gun in its canvas-covered shield, machine gun beside it
    k.box(.46, .26, .30, 0, 1.94, .70, b=.05, taper=(.8, .7)); k.box(.34, .20, .20, 0, 1.96, .86, 'canvas', .05); k.cyl(.080, .48, 0, 1.97, 1.14, 'z', 'dark', 16, b=.01); k.cyl(.058, 1.20, 0, 1.97, 1.92, 'z', 'dark', 14, b=0); k.cyl(.084, .24, 0, 1.97, 2.55, 'z', 'dark', 14, b=.012); k.cyl(.036, .34, -.16, 1.94, 1.06, 'z', 'dark', 10)
    # flat round lids, the commander's on a raised ring; sight of the gunner, lamp beside the gun, lamp of the commander
    k.cyl(.28, .05, .34, T + .02, -.22, n=30, b=.016); k.cyl(.33, .08, -.34, T + .03, -.24, n=30, b=.02); k.cyl(.27, .05, -.34, T + .09, -.24, n=30, b=.016); [k.box(.05, .045, .18, x, y, -.24, 'dark', .012) for x, y in ((.44, T + .065), (-.24, T + .135))]
    k.box(.16, .09, .10, -.34, T + .10, .09, b=.018); k.box(.12, .05, .014, -.34, T + .11, .147, 'glass', .002)
    k.box(.22, .17, .26, .30, T + .07, .26, b=.025); k.box(.16, .11, .014, .30, T + .08, .396, 'glass', .002)
    for x, y, z, r in ((-.34, T + .30, .04, .12), (.40, 2.00, .78, .11)): k.cyl(r, .14, x, y, z, 'z', n=20, b=.03); k.cyl(r * .84, .016, x, y, z + .073, 'z', 'glass', 20, b=0); k.cyl(.028, .18, x, y - r - .05, z, mt='dark', n=8)
    # missile tube on its post between the two lids
    k.cyl(.06, .18, .0, T + .07, -.34, n=14, b=.012); k.box(.13, .17, .22, 0, T + .22, -.34, b=.02); m2 = k.at(0, T + .37, -.28, -.07); k.cyl(.090, 1.24, 0, 0, 0, 'z', 'round', 20, b=.008); [k.cyl(.102, .06, 0, 0, z, 'z', 'dark', 20, b=.008) for z in (-.60, 0, .60)]; k.box(.10, .10, .24, .12, -.06, -.12, 'dark', .015); k.M = m2
    # three thick smoke tubes on the rear half of each flank, side by side and leaning forward
    for s in (-1, 1):
        for i in range(3): z = .06 - i * .21; q = k.at(s * (math.sqrt(.80 ** 2 - z * z) + .05), 1.94, z, .80, s * .22); k.cyl(.064, .36, 0, .05, 0, 'y', n=14, b=.008); k.cyl(.050, .02, 0, .235, 0, 'y', 'dark', 14, b=0); k.box(.10, .06, .12, 0, -.10, -.02, 'dark', .01); k.M = q
    k.box(.50, .20, .20, 0, 1.90, -.80, b=.03); k.M = m; k.part = 'hull'  # the housing at the back; no roll behind it
save('bmp2', lambda k: (hull(k), turret(k)), OUT)
