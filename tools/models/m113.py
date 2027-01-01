# The M113 carrier and the M901 with its raised launcher, built from measurements because no free model of either is any good.
# usage: Blender -b --factory-startup -noaudio -P m113.py -- <outDir>    writes m113.glb and m901.glb; recipes.mjs treats them like any other source
import bpy, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)

def hull(k):
    # upper hull over the tracks, lower hull between them
    k.prism([(.98, -2.43), (1.83, -2.38), (1.83, 1.50), (1.12, 2.40), (.98, 2.43)], -1.27, 1.27, b=.02); k.prism([(.42, -2.36), (1.0, -2.43), (1.0, 2.43), (.88, 2.43), (.42, 1.95)], -.86, .86, b=.02)
    for s in (-1, 1):  # track covers with the swept front corner
        k.prism([(.90, -2.30), (1.02, -2.34), (1.02, 2.38), (.93, 2.36)], s * 1.20, s * 1.345, b=.01); k.box(.03, .26, 4.35, s * 1.335, .82, -.02, 'dark', .010)
        k.bolts([(s * 1.352, .93, -2.1 + i * .28) for i in range(16)], .014, .02, 'x')
        # running gear: five double wheels, toothed sprocket in front, idler behind, a loop of single links
        zs = [-1.42 + i * .665 for i in range(5)]; W = [(z, .43, .305) for z in zs]
        for z, y, r in W:
            for q in (-1, 1): c = s * 1.055 + q * .105; k.ring([(r, -.055), (r, .055), (r - .05, .06), (r - .05, -.06)], c, y, z, 'rubber'); k.ring([(r - .05, -.05), (r - .05, .05), (.15, .03), (.10, .055), (.10, -.055), (.15, -.03)], c, y, z)
            k.cyl(r - .055, .05, s * 1.205, y, z, 'x', n=26, b=.014); k.cyl(.085, .10, s * 1.24, y, z, 'x', n=16, b=.02); k.bolts([(s * 1.235, y + math.cos(a) * .13, z + math.sin(a) * .13) for a in [i * PI / 4 for i in range(8)]], .015, .03, 'x'); k.box(.08, .10, .42, s * .93, .50, z + .18, 'dark', .02, rx=.35)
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
        m = k.at(s * 1.00, 1.70, 1.74); k.box(.44, .05, .26, 0, -.10, .0, b=.014); [k.cyl(.095, .13, q, 0, .07, 'z', n=18, b=.014) for q in (-.105, .105)]; k.cyl(.075, .02, s * .105, 0, .145, 'z', 'white', 18, b=0); k.cyl(.075, .02, -s * .105, 0, .145, 'z', 'dark', 18, b=0); k.rod([(-.23, -.10, .17), (-.23, .15, .10), (.23, .15, .10), (.23, -.10, .17)], .020, 'paint', 7); k.M = m
        k.box(.09, .13, .12, s * .55, .72, 2.36, 'paint', .02); k.rod([(s * .55, .66, 2.40), (s * .55, .62, 2.50), (s * .55, .72, 2.52)], .024, 'dark')
        # four smoke tubes in one block below the lamps, as on the A2
        m = k.at(s * 1.04, 1.40, 2.16, -.20, s * .20); k.box(.36, .26, .16, 0, 0, 0, b=.03); [k.cyl(.060, .10, x, y, .10, 'z', n=14, b=.01) for x in (-.085, .085) for y in (-.06, .065)]; [k.cyl(.045, .02, x, y, .152, 'z', 'dark', 14, b=0) for x in (-.085, .085) for y in (-.06, .065)]; k.M = m
    # the door over the engine fills most of the front plate, a little to the right, with round lower corners; its hinge bar along the top, a handle, and the plate it is bolted to
    a = math.atan2(1.83 - 1.12, 2.40 - 1.50); m = k.at(-.20, 1.475, 1.95, a - PI / 2); O = lambda e: [(-.64 - e, .47 + e), (-.64 - e, -.24), *[(-.42 - (.22 + e) * math.cos(q), -.24 - (.22 + e) * math.sin(q)) for q in (.4, .8, 1.2)], (-.42, -.46 - e), (.42, -.46 - e), *[(.42 + (.22 + e) * math.sin(q), -.24 - (.22 + e) * math.cos(q)) for q in (.4, .8, 1.2)], (.64 + e, -.24), (.64 + e, .47 + e)]
    k.along(O(.035), -.01, .020, 'dark', .004); k.along(O(-.012), .0, .055, b=.016); k.rod([(-.60, .44, .075), (.60, .44, .075)], .032, 'paint', 8); [k.box(.10, .12, .06, x, .42, .06, b=.014) for x in (-.5, 0, .5)]; k.rod([(.16, -.30, .05), (.20, -.20, .11), (.30, -.10, .11), (.34, 0, .05)], .024, 'paint', 7); k.M = m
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
RING, ARM, LONG = .08, (2.20, .66), .72  # M901: middle of the gunner's hatch; the joint the arms swing about, height and place; how long they are. real.js and entities.js have the same numbers
def hammer(k):  # the head of the M901, measured in photographs (Latrun and Camp Atterbury folded, REFORGER 1985 raised, up to 3.36 m high): one closed box with three bays at the back, before it a thin wide face that leans back, on two upright arms that stand ahead of the gunner's hatch. Three parts, so that it folds down for the road: what turns on the roof, the arms, and the head, which stays level
    Y, Z = ARM; C = RING; k.part = 'tur'; k.cyl(.56, .10, 0, 1.88, C, n=40, b=.02); k.cyl(.50, .17, 0, 1.99, C, n=8, b=.03, r2=.45, ry=PI / 8)
    [k.box(.24, .09, .05, math.sin(a) * .465, 2.0, C + math.cos(a) * .465, b=.014, ry=a) or k.box(.19, .055, .012, math.sin(a) * .492, 2.0, C + math.cos(a) * .492, 'glass', .002, ry=a) for a in [i * PI / 4 for i in range(8)]]
    k.cyl(.33, .06, 0, 2.10, C, n=30, b=.02); k.cyl(.30, .05, 0, 2.14, C, n=30, b=.02, r2=.20)
    for s in (-1, 1): k.prism([(1.97, Z - .38), (2.02, Z - .38), (Y + .15, Z - .12), (Y + .16, Z + .10), (1.97, Z + .18)], s * .61 - .09, s * .61 + .09, b=.025); k.cyl(.19, .24, s * .62, Y, Z, 'x', n=26, b=.03); k.cyl(.10, .28, s * .62, Y, Z, 'x', 'dark', 20, b=.006)
    k.box(1.10, .15, .20, 0, 2.06, Z - .02, b=.02)
    k.part = 'arms'; m = k.at(0, Y, Z); [k.box(.14, LONG + .10, .32, s * .62, LONG / 2, 0, b=.05) for s in (-1, 1)]; k.box(1.10, .46, .06, 0, LONG / 2 - .02, .11, b=.015); k.box(.50, .30, .05, 0, LONG / 2 - .02, .15, b=.012); k.M = m
    k.part = 'head'; U = Y + LONG; [k.cyl(.18, .20, s * .62, U, Z, 'x', n=26, b=.03) or k.cyl(.10, .24, s * .62, U, Z, 'x', 'dark', 20, b=.006) for s in (-1, 1)]; k.cyl(.06, 1.2, 0, U, Z, 'x', n=12)
    k.prism([(U - .15, Z - .70), (U + .34, Z - .70), (U + .36, Z + .30), (U - .15, Z + .30)], -.525, .525, b=.025); k.prism([(U - .15, Z + .26), (U + .27, Z + .26), (U + .29, Z + .66), (U - .15, Z + .74)], -.47, .47, b=.025); k.box(.24, .16, .26, 0, U + .37, Z + .08, b=.03)  # the front half is lower and narrower
    [k.box(.265, .32, .04, x, U + .085, Z - .70, 'dark', .004) for x in (-.335, 0, .335)]  # the three bays: tube, sight, tube
    [k.box(.05, .30, .46, s * .555, U + .20, Z - .64, b=.012) for s in (-1, 1)]  # plates beside the blast
    m = k.at(0, U - .16, Z + .86, -.26); F = [(-.75, 0), (.75, 0), (.75, .09), (.25, .56), (-.25, .56), (-.75, .09)]; k.along(F, -.15, 0, b=.018)
    for s in (-1, 1): k.box(.25, .25, .035, s * .34, .225, .012, b=.01); k.cyl(.095, .03, s * .34, .225, .026, 'z', 'dark', 26, b=0)
    k.along([(-.155, .16), (-.07, .05), (.08, .05), (.155, .18), (.155, .40), (.06, .50), (-.06, .50), (-.155, .38)], -.02, .022, 'dark', .002); k.along([(-.11, .19), (-.05, .10), (.06, .10), (.11, .20), (.11, .38), (.04, .45), (-.04, .45), (-.11, .36)], 0, .030, 'glass', .002); k.M = m
    k.part = 'hull'
    for s in (-1, 1): k.box(.07, .40, .09, s * .72, 2.03, -1.96, b=.012); k.box(.24, .24, .90, s * 1.12, 1.95, -.96, b=.012)  # two posts the folded face rests on, and the long low boxes at the edge of the roof
def leader(k):  # the squad leader's own hatch behind the driver, with the machine gun on its post
    k.cyl(.33, .06, .74, 1.86, .18, n=28, b=.015); k.cyl(.28, .05, .74, 1.91, .18, n=28, b=.02); [k.box(.14, .07, .07, .74 + math.sin(q) * .32, 1.90, .18 + math.cos(q) * .32, b=.012, ry=q) or k.box(.11, .04, .012, .74 + math.sin(q) * .36, 1.90, .18 + math.cos(q) * .36, 'glass', .002, ry=q) for q in (-.9, -.2, .5, 1.2)]
    k.cyl(.03, .26, 1.08, 1.96, .30, mt='dark', n=10); m = k.at(1.08, 2.12, .38, -.06, .12); k.box(.07, .10, .42, 0, 0, -.08, 'dark', .01); k.cyl(.016, .50, 0, .01, .36, 'z', 'dark', 10); k.cyl(.026, .18, 0, .01, .22, 'z', 'dark', 10); k.box(.05, .09, .24, 0, -.02, -.38, 'dark', .012); k.box(.12, .12, .16, -.10, -.03, .02, 'paint', .012); k.M = m
mk = lambda name, top: save(name, lambda k: (hull(k), top(k)), OUT)
mk('m113', lambda k: (cupola(k), stow(k))); mk('m901', lambda k: (hammer(k), leader(k)))
