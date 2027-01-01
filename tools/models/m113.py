# The M113 carrier and the M901 with its raised launcher, built from measurements because no free model of either is any good.
# usage: Blender -b --factory-startup -noaudio -P m113.py -- <outDir>    writes m113.glb and m901.glb; recipes.mjs treats them like any other source
import bpy, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)

def hull(k):
    # upper hull over the tracks, lower hull between them
    k.prism([(.98, -2.43), (1.83, -2.38), (1.83, 1.50), (1.12, 2.40), (.98, 2.43)], -1.27, 1.27, b=.02); k.prism([(.42, -2.36), (1.0, -2.43), (1.0, 2.43), (.88, 2.43), (.42, 1.95)], -.86, .86, b=.02)
    for s in (-1, 1):  # track covers with the swept front corner
        k.prism([(.90, -2.30), (1.02, -2.34), (1.02, 2.38), (.93, 2.36)], s * 1.20, s * 1.345, b=.01); k.box(.02, .30, 4.35, s * 1.335, .80, -.02, 'rubber', .006); [k.box(.03, .30, .05, s * 1.337, .80, -2.0 + i * .8, 'paint', .005) for i in range(6)]
        k.bolts([(s * 1.352, .93, -2.1 + i * .28) for i in range(16)], .014, .02, 'x')
        # running gear: five double wheels, toothed sprocket in front, idler behind, a loop of single links
        zs = [-1.42 + i * .665 for i in range(5)]; W = [(z, .43, .305) for z in zs]
        for z, y, r in W:
            for q in (-1, 1): c = s * 1.055 + q * .105; k.ring([(r, -.055), (r, .055), (r - .05, .06), (r - .05, -.06)], c, y, z, 'rubber'); k.ring([(r - .05, -.05), (r - .05, .05), (.15, .03), (.10, .055), (.10, -.055), (.15, -.03)], c, y, z)
            k.cyl(.085, .10, s * 1.24, y, z, 'x', n=16, b=.02); k.bolts([(s * 1.225, y + math.cos(a) * .13, z + math.sin(a) * .13) for a in [i * PI / 4 for i in range(8)]], .015, .03, 'x'); k.box(.08, .10, .42, s * .93, .50, z + .18, 'dark', .02, rx=.35)
        sp = (2.02, .62, .255); idl = (-2.02, .50, .235)
        for q in (-1, 1):
            c = s * 1.055 + q * .12; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.10, .03), (.10, -.03)], c, sp[1], sp[0]); [k.box(.035, .07, .055, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI / 5 for i in range(10)]]
            k.ring([(idl[2], -.045), (idl[2], .045), (idl[2] - .05, .05), (.09, .02), (.09, -.02), (idl[2] - .05, -.05)], c, idl[1], idl[0])
        k.cyl(.12, .16, s * 1.17, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.08, .16, s * 1.17, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(zs[4], .43, .335, -PI / 2, -PI / 2 + .55, 3); ar(sp[0], sp[1], sp[2] + .03, -.75, PI / 2, 9)
        for i in range(1, 12): t = i / 12; P.append((sp[1] + sp[2] + .03 + (idl[1] + idl[2] + .03 - sp[1] - sp[2] - .03) * t - math.sin(t * PI) * .045 - .012 * math.sin(t * PI * 5) ** 2, sp[0] + (idl[0] - sp[0]) * t))
        ar(idl[0], idl[1], idl[2] + .03, PI / 2, PI * 1.5 - .75, 9); ar(zs[0], .43, .335, -PI / 2 - .5, -PI / 2, 3); P.append(P[0])
        L = [0]; [L.append(L[-1] + math.dist(a, b)) for a, b in zip(P, P[1:])]; n = round(L[-1] / .152); j = 0
        for i in range(n):
            d = L[-1] * i / n
            while L[j + 1] < d: j += 1
            t = (d - L[j]) / (L[j + 1] - L[j] or 1); a, b = P[j], P[j + 1]; y, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; an = math.atan2(-(b[0] - a[0]), b[1] - a[1]); m = k.at(s * 1.055, y, z, an)
            k.box(.38, .034, .108, 0, 0, 0, 'track', .008); k.box(.15, .022, .085, -.1, -.026, 0, 'rubber', .006); k.box(.15, .022, .085, .1, -.026, 0, 'rubber', .006); k.box(.03, .075, .05, 0, .05, 0, 'track', .008, taper=(.6, .5)); [k.cyl(.02, .36, 0, 0, q * .066, 'x', 'track', 7, b=0) for q in (-1, 1)]; k.M = m
        # side of the hull: tie-downs, tools, cable, marker light, lifting eyes
        [k.rod([(s * 1.275, 1.70, z - .05), (s * 1.315, 1.66, z - .05), (s * 1.315, 1.66, z + .05), (s * 1.275, 1.70, z + .05)], .009) for z in (-1.9, -1.2, -.5, .2, .9)]
        k.box(.03, .05, 1.1, s * 1.285, 1.52, -.35, 'wood', .012); k.box(.03, .16, .24, s * 1.285, 1.52, -1.02, 'dark', .02); [k.box(.05, .08, .04, s * 1.29, 1.52, z, 'dark', .008) for z in (-.75, .1)]
        k.rod([(s * 1.29, 1.18, 1.75), (s * 1.30, 1.24, .9), (s * 1.30, 1.20, 0), (s * 1.30, 1.25, -.9), (s * 1.29, 1.20, -1.85)], .016, 'dark'); k.box(.04, .07, .10, s * 1.285, 1.62, 1.34, 'dark', .015); k.rod([(s * 1.05, 1.83, 1.34), (s * 1.05, 1.92, 1.40), (s * 1.05, 1.83, 1.46)], .018, 'paint'); k.rod([(s * 1.05, 1.83, -2.16), (s * 1.05, 1.92, -2.22), (s * 1.05, 1.82, -2.28)], .018, 'paint')
        # headlights in their guards, mirrors, tow hooks
        m = k.at(s * .93, 1.38, 2.10, .0); k.box(.34, .04, .22, 0, -.09, .02, b=.01); [k.cyl(.062, .09, q, 0, .06, 'z', n=16, b=.015) or k.cyl(.052, .012, q, 0, .108, 'z', 'glass', 16, b=0) for q in (-.075, .075)]; k.box(.06, .05, .05, 0, .09, .05, 'red', .01); k.rod([(-.18, -.09, .13), (-.18, .13, .13), (.18, .13, .13), (.18, -.09, .13)], .011, 'paint'); k.rod([(-.18, .13, .13), (-.18, .13, -.08)], .011, 'paint'); k.rod([(.18, .13, .13), (.18, .13, -.08)], .011, 'paint'); k.M = m
        k.box(.09, .13, .12, s * .55, .72, 2.36, 'paint', .02); k.rod([(s * .55, .66, 2.40), (s * .55, .62, 2.50), (s * .55, .72, 2.52)], .024, 'dark')
        # four smoke dischargers on the front corner, as on the A2
        m = k.at(s * 1.08, 1.70, 1.80, -.5, s * .30); k.box(.24, .05, .20, 0, -.06, 0, b=.01); [k.cyl(.042, .17, x, .04, z, 'y', 'dark', 12, b=.006) for x in (-.055, .055) for z in (-.05, .05)]; k.M = m
    # trim vane folded on the glacis
    a = math.atan2(1.83 - 1.12, 2.40 - 1.50); m = k.at(0, 1.40, 2.12, a); k.box(1.50, .035, .86, 0, .055, -.05, b=.012); [k.box(.05, .06, .82, x, .095, -.05, b=.01) for x in (-.70, -.22, .22, .70)]; [k.box(1.46, .06, .05, 0, .093, z, b=.01) for z in (-.44, .34)]; [k.cyl(.02, .16, x, .06, .40, 'x', 'dark', 8) for x in (-.6, .6)]; k.M = m
    # roof: engine grilles right front, driver's hatch left front, ventilator, large rear hatch
    # slats stand 5 cm deep: whatever is flatter than 3.5 cm is ironed out when the model is packed, and its picture is torn
    for w, d, z in ((.80, .56, 1.17), (.62, .38, .64)):
        k.box(w - .04, .02, d - .04, -.53, 1.835, z, 'dark', .002); [k.box(w, .07, .05, -.53, 1.855, z + q * (d / 2 - .025), b=.012) for q in (-1, 1)]; [k.box(.05, .07, d, -.53 + q * (w / 2 - .025), 1.855, z, b=.012) for q in (-1, 1)]
        n = round((d - .12) / .075); [k.box(w - .09, .055, .022, -.53, 1.866, z - (n - 1) * .0375 + i * .075, b=.004, rx=.5) for i in range(n)]
    k.box(.14, .12, .22, -1.10, 1.88, .80, 'dark', .03)
    k.cyl(.30, .05, .70, 1.85, 1.02, n=30, b=.015); k.cyl(.27, .05, .70, 1.89, 1.02, n=30, b=.02); k.box(.10, .06, .12, .70, 1.88, .70, b=.015); [k.box(.15, .085, .09, .70 + math.sin(q) * .36, 1.875, 1.02 + math.cos(q) * .36, 'paint', .015, ry=q) or k.box(.12, .045, .012, .70 + math.sin(q) * .408, 1.88, 1.02 + math.cos(q) * .408, 'glass', .002, ry=q) for q in (-1.05, -.35, .35, 1.05)]; k.box(.05, .04, .16, .70, 1.93, 1.10, 'dark', .012)
    k.box(1.36, .035, 1.16, 0, 1.85, -1.48, b=.012); k.box(1.26, .035, 1.06, 0, 1.88, -1.48, b=.02); [k.box(.05, .02, .98, x, 1.905, -1.48, b=.006) for x in (-.4, 0, .4)]; [k.box(.12, .06, .12, x, 1.88, -.86, b=.015) for x in (-.45, .45)]; k.cyl(.17, .10, .86, 1.88, -.42, n=22, b=.03); k.cyl(.20, .03, .86, 1.94, -.42, n=22, b=.012)
    [k.cyl(.035, .10, x, 1.86, -2.20, n=10) or k.cyl(.012, 1.7, x, 2.75, -2.20, mt='dark', n=6, r2=.004, b=0) for x in (1.08,)]
    # back: ramp with a door in it, lights. No fuel tanks outside: those came with the A3 in 1987
    k.box(1.72, 1.24, .05, 0, 1.12, -2.43, b=.02, rx=-.03); k.box(.62, 1.0, .10, .34, 1.14, -2.475, b=.02, rx=-.03); k.box(.05, .16, .05, .10, 1.2, -2.50, 'dark', .012); [k.box(.10, .07, .05, .66, y, -2.49, b=.012) for y in (.80, 1.48)]; [k.box(.12, .09, .10, x, .50, -2.45, b=.02) for x in (-.7, .7)]
    for s in (-1, 1):  # rear corners: lifting eye, lamp behind its bent guard, step, pioneer box; the blocks of the ramp's hinge
        k.box(.16, .05, .18, s * 1.12, 1.85, -2.26, b=.012); k.box(.05, .15, .13, s * 1.12, 1.92, -2.26, b=.03, taper=(1, .6)); k.cyl(.07, .09, s * 1.10, 1.50, -2.46, 'z', 'dark', 16, b=.012); k.cyl(.055, .012, s * 1.10, 1.50, -2.51, 'z', 'red', 16, b=0)
        k.box(.26, .03, .12, s * 1.10, 1.63, -2.47, b=.006); k.rod([(s * 1.0, 1.62, -2.50), (s * 1.0, 1.40, -2.52), (s * 1.20, 1.40, -2.52), (s * 1.20, 1.62, -2.50)], .014, 'paint', 6); k.box(.12, .10, .06, s * .99, 1.28, -2.45, 'dark', .012)
        k.box(.20, .05, .16, s * 1.06, .74, -2.48, b=.012); k.cyl(.05, .30, s * .72, .52, -2.42, 'x', n=14, b=.012)
def m2(k, x, y, z):  # heavy machine gun
    m = k.at(x, y, z); k.box(.085, .11, .52, 0, 0, 0, 'dark', .012); k.box(.05, .03, .30, 0, .065, -.05, 'dark', .008); k.cyl(.032, .46, 0, .01, .48, 'z', 'dark', 12); [k.cyl(.036, .012, 0, .01, .32 + i * .055, 'z', 'dark', 12, b=0) for i in range(7)]; k.cyl(.018, .72, 0, .01, 1.02, 'z', 'dark', 10); k.cyl(.026, .10, 0, .01, 1.36, 'z', 'dark', 10); [k.box(.02, .10, .03, q * .04, -.01, -.33, 'dark', .006) for q in (-1, 1)]; k.box(.13, .17, .26, .14, -.03, .06, 'paint', .015); k.box(.05, .02, .10, .06, .05, .05, 'brass', .004); k.box(.06, .16, .10, 0, -.12, .06, 'dark', .015); k.M = m
def cupola(k):  # turns with the gunner: ring, vision blocks, hatch, shield, gun
    k.part = 'tur'; k.cyl(.42, .10, 0, 1.88, 0, n=36, b=.02); k.cyl(.37, .13, 0, 1.95, 0, n=36, b=.03, r2=.34); [k.box(.16, .07, .06, math.sin(a) * .37, 1.95, math.cos(a) * .37, b=.012, ry=a) or k.box(.12, .04, .012, math.sin(a) * .405, 1.953, math.cos(a) * .405, 'glass', .002, ry=a) for a in [i * 2 * PI / 5 + .6 for i in range(5)]]
    k.box(.50, .045, .50, 0, 2.18, -.42, b=.05, rx=1.25); k.box(.10, .16, .14, 0, 2.08, .36, b=.02); k.cyl(.03, .14, 0, 2.16, .36, mt='dark', n=10); m2(k, 0, 2.30, .38)
    [k.box(.40, .44, .022, s * .29, 2.30, .56, b=.008, ry=s * .28, taper=(.86, 1)) for s in (-1, 1)]; [k.box(.022, .36, .46, s * .50, 2.24, .30, b=.008, ry=s * -.10, taper=(1, .8)) for s in (-1, 1)]; k.part = 'hull'
def ruck(k, s, z, t=0):  # a soldier's pack hung on the side by its straps: flap, three pockets, a rolled mat under it
    m = k.at(s * 1.39, 1.40, z, 0, 0, s * (.05 + t * .5)); k.box(.20, .36, .36, 0, 0, 0, 'pack', .06, taper=(.85, .88)); k.box(.23, .11, .34, s * .008, .15, 0, 'pack', .04); [k.box(.09, .16, .10, s * .125, -.06, q, 'pack', .03) for q in (-.115, 0, .115)]; [k.box(.245, .30, .022, s * .004, .04, q, 'dark', .005) for q in (-.06, .07)]
    k.cyl(.075, .50, s * .02, -.25, .01, 'z', 'roll', 12, b=.03); [k.cyl(.079, .025, s * .02, -.25, q, 'z', 'dark', 12, b=0) for q in (-.13, .15)]; k.rod([(-s * .04, .17, -.08), (-s * .09, .34, -.05)], .014, 'dark', 6); k.M = m
def stow(k):  # what every crew hangs on the outside
    ruck(k, -1, -1.42, .1); ruck(k, -1, -.94, -.12); ruck(k, 1, -1.20, .08); ruck(k, 1, -.72, -.05)
    k.cyl(.11, 1.10, 0, 1.99, -2.0, 'x', 'canvas', 16, b=.03); [k.cyl(.115, .03, x, 1.99, -2.0, 'x', 'dark', 16, b=0) for x in (-.35, .35)]; [k.box(.30, .19, .16, -.85 + i * .34, 2.0, -.55 - (i % 2) * .05, 'paint', .015) for i in range(2)]
def hammer(k):  # the head of the M901: an armoured face with cut corners in front of two long tube boxes that stand apart, on one heavy and one light arm over the gunner's hatch. From photographs of the real one, up to 3.4 m
    k.part = 'tur'; k.cyl(.56, .10, 0, 1.88, 0, n=40, b=.02); k.cyl(.50, .17, 0, 1.99, 0, n=8, b=.03, r2=.45, ry=PI / 8)
    [k.box(.24, .09, .05, math.sin(a) * .465, 2.0, math.cos(a) * .465, b=.014, ry=a) or k.box(.19, .055, .012, math.sin(a) * .492, 2.0, math.cos(a) * .492, 'glass', .002, ry=a) for a in [i * PI / 4 for i in range(8)]]
    k.cyl(.33, .06, 0, 2.10, 0, n=30, b=.02); k.cyl(.30, .07, 0, 2.15, 0, n=30, b=.03, r2=.17); k.box(.07, .05, .16, 0, 2.20, -.12, 'dark', .012)
    # the heavy arm with its round joints, the light one with the ram and the bellows that lifts the head
    k.box(.22, .34, .46, .56, 2.10, -.22, b=.04); k.box(.15, .30, .92, .57, 2.52, -.20, b=.05, rx=-1.28); k.cyl(.20, .20, .58, 2.20, -.32, 'x', n=26, b=.03); k.cyl(.20, .22, .58, 2.84, -.10, 'x', n=26, b=.03)
    [k.cyl(.12, .03, .695, y, z, 'x', 'dark', 20, b=.006) or k.bolts([(.70, y + math.cos(q) * .16, z + math.sin(q) * .16) for q in [i * PI / 4 for i in range(8)]], .014, .02, 'x') for y, z in ((2.20, -.32), (2.84, -.10))]
    k.box(.16, .28, .40, -.56, 2.08, -.20, b=.03); k.box(.09, .16, .84, -.58, 2.50, -.20, b=.03, rx=-1.28); k.cyl(.13, .16, -.57, 2.20, -.30, 'x', n=20, b=.02); k.cyl(.13, .16, -.57, 2.84, -.10, 'x', n=20, b=.02)
    k.ram((-.40, 2.12, .08), (-.40, 2.80, .02), .055); [k.cyl(.085, .035, .40, 2.24 + i * .055, .10, 'y', 'dark', 16, b=.01) for i in range(6)]; k.cyl(.035, .74, .40, 2.44, .10, 'y', 'dark', 12); k.hose((.30, 2.1, -.25), (.24, 2.80, -.3), .06, .025); k.cyl(.045, 1.0, 0, 2.80, -.10, 'x', n=12)
    # two boxes for the tubes, open at the back, with a gap between them
    for s in (-1, 1):
        x = s * .40; k.box(.44, .43, 1.42, x, 3.09, -.22, b=.035); k.box(.36, .07, .44, x, 3.325, -.55, b=.012); k.box(.36, .07, .40, x, 3.325, .02, b=.012)
        k.box(.34, .33, .03, x, 3.09, -.925, 'dark', .004); k.ring([(.145, -.10), (.145, .04), (.115, .04), (.115, -.10)], x, 3.09, -.95, 'steel', 24, 'z'); k.cyl(.112, .02, x, 3.09, -.96, 'z', 'dark', 20, b=0)
        k.box(.06, .14, .07, x + s * .19, 3.34, -.86, b=.015, taper=(1, .5)); [k.box(.03, .07, .05, s * .632, 3.16, z, 'dark', .006) for z in (-.7, -.1)]
    k.box(.36, .05, 1.0, 0, 2.90, -.22, b=.01); k.box(.22, .22, .62, 0, 3.02, .20, b=.03); k.cyl(.075, .30, 0, 3.05, -.28, 'z', 'dark', 14, b=.02); [k.box(.36, .05, .07, 0, 3.24, z, b=.012) for z in (-.66, .34)]
    # the face: a block with cut upper corners, a plate round each tube, the sight behind a slanting window
    F = [(-.74, 2.80), (.74, 2.80), (.74, 3.04), (.45, 3.36), (-.45, 3.36), (-.74, 3.04)]; k.along(F, .50, .98, b=.022); k.along([(x * 1.02, 3.08 + (y - 3.08) * 1.04) for x, y in F], .90, .95, b=.012)
    for s in (-1, 1):
        x = s * .42; k.box(.31, .31, .03, x, 3.02, .992, b=.01); k.ring([(.145, -.02), (.145, .035), (.115, .035), (.115, -.02)], x, 3.02, 1.0, 'dark', 26, 'z'); k.cyl(.115, .014, x, 3.02, 1.005, 'z', 'rubber', 24, b=0); k.bolts([(x + a * .125, 3.02 + b * .125, 1.012) for a in (-1, 1) for b in (-1, 1)], .017, .02, 'z')
    k.along([(-.20, 2.96), (-.10, 2.86), (.12, 2.86), (.20, 3.02), (.16, 3.28), (-.04, 3.28), (-.20, 3.08)], .975, .996, 'dark', .002); k.along([(-.17, 2.97), (-.09, 2.89), (.10, 2.89), (.17, 3.03), (.13, 3.25), (-.03, 3.25), (-.17, 3.07)], .99, 1.004, 'glass', .002)
    k.rod([(-.16, 3.35, .70), (-.13, 3.43, .70), (.03, 3.43, .70), (.06, 3.35, .70)], .022, 'paint', 8); k.box(.05, .10, .16, -.42, 3.37, .74, b=.02, taper=(1, .5)); k.part = 'hull'
def leader(k):  # the squad leader's own hatch behind the driver, with the machine gun on its post
    k.cyl(.33, .06, .74, 1.86, .18, n=28, b=.015); k.cyl(.28, .05, .74, 1.91, .18, n=28, b=.02); [k.box(.14, .07, .07, .74 + math.sin(q) * .32, 1.90, .18 + math.cos(q) * .32, b=.012, ry=q) or k.box(.11, .04, .012, .74 + math.sin(q) * .36, 1.90, .18 + math.cos(q) * .36, 'glass', .002, ry=q) for q in (-.9, -.2, .5, 1.2)]
    k.cyl(.03, .26, 1.08, 1.96, .30, mt='dark', n=10); m = k.at(1.08, 2.12, .38, -.06, .12); k.box(.07, .10, .42, 0, 0, -.08, 'dark', .01); k.cyl(.016, .50, 0, .01, .36, 'z', 'dark', 10); k.cyl(.026, .18, 0, .01, .22, 'z', 'dark', 10); k.box(.05, .09, .24, 0, -.02, -.38, 'dark', .012); k.box(.12, .12, .16, -.10, -.03, .02, 'paint', .012); k.M = m
def mk(name, top):
    bpy.ops.wm.read_factory_settings(use_empty=True); k = Kit(); hull(k); top(k); by = {}
    for o in k.o: by.setdefault((o.name.split('.')[0], o.data.materials[0].name), []).append(o)
    for (p, m), l in by.items():
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); l[0].name = f'{p}_{m}'; l[0].data.name = l[0].name
    for o in bpy.data.objects: o.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    print(name, sum(len(o.data.polygons) for o in bpy.data.objects), 'faces'); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_apply=True)
mk('m113', lambda k: (cupola(k), stow(k))); mk('m901', lambda k: (hammer(k), leader(k), ruck(k, 1, -1.2), ruck(k, -1, -1.3, .1), ruck(k, -1, -.82, -.1)))
