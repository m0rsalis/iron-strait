# The hull of the ZSU-23-4 Shilka after photographs from the front, the side and the back. Its turret stays the scan, guns and radar are in src/render/shilka.js.
# usage: Blender -b --factory-startup -noaudio -P shilka.py -- <outDir>    writes shilka.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
TZ, DECK = -.20, 1.59
WZ = [1.78, 1.07, .35, -.37, -1.10, -1.84]; X = 1.33  # road wheels, middle of the track
FS = math.atan2(DECK - .90, 3.02 - 1.86); front = lambda z: DECK - (z - 1.86) * math.tan(FS)  # the plate of the nose
TS = math.atan2(DECK - 1.16, 3.06 - 2.12); tail = lambda z: DECK + (z + 2.12) * math.tan(TS)  # the deck falls away to the stern
def hull(k):
    k.prism([(.42, -2.55), (.86, -3.02), (1.16, -3.06), (DECK, -2.12), (DECK, 1.86), (.90, 3.02), (.70, 3.05), (.42, 2.50)], -1.04, 1.04, b=.02)
    k.cyl(1.36, .07, 0, DECK + .015, TZ, n=48, b=.02)
    for s in (-1, 1):
        # boxes over the tracks; in front each ends in a niche with its lamp, behind it falls away with the deck
        k.prism([(1.03, -2.98), (1.17, -3.05), (DECK, -2.12), (DECK, 1.16), (1.67, 1.26), (1.67, 2.30), (1.03, 2.30)], s * 1.02, s * 1.55, b=.02)
        k.prism([(1.12, 2.28), (1.67, 2.28), (1.67, 2.50), (1.20, 2.66), (1.12, 2.66)], s * 1.50, s * 1.55, b=.01); k.box(.56, .04, .26, s * 1.28, 1.655, 2.40, b=.012); k.box(.05, .5, .22, s * 1.04, 1.40, 2.38, b=.01)
        k.cyl(.125, .14, s * 1.27, 1.38, 2.38, 'z', n=22, b=.02); k.cyl(.10, .02, s * 1.27, 1.38, 2.455, 'z', 'glass', 20, b=0); [k.rod([(s * 1.27 + q, 1.24, 2.50), (s * 1.27 + q, 1.53, 2.50)], .018, 'paint', 6) for q in (-.07, .07)]
        k.box(.56, .05, 5.60, s * 1.34, 1.035, -.20, b=.012); k.prism([(1.10, 2.28), (1.13, 2.98), (1.02, 3.08), (.78, 3.10), (.78, 3.06), (1.0, 3.03), (1.07, 2.96), (1.05, 2.28)], s * 1.04, s * 1.60, b=.01); k.prism([(1.06, -2.90), (.98, -3.14), (.74, -3.18), (.74, -3.14), (.95, -3.10), (1.02, -2.90)], s * 1.04, s * 1.60, b=.01)
        # doors in the side: thick plates with rounded corners, four dogs and a handle each
        for z, w in ((1.76, .56), (.76, .52), (-.24, .44), (-1.50, .58)):
            k.box(.05, .36, w, s * 1.565, 1.33, z, b=.022); k.box(.03, .26, w - .12, s * 1.59, 1.33, z, b=.014); [k.box(.05, .075, .075, s * 1.595, 1.33 + a * .15, z + b_ * (w / 2 - .03), 'dark', .014) for a in (-1, 1) for b_ in (-1, 1)]
        k.rod([(s * 1.575, 1.13, 1.38), (s * 1.575, 1.13, -1.10), (s * 1.575, 1.22, -1.16)], .026, 'dark', 8); k.box(.05, .20, .30, s * 1.565, 1.32, -.72, 'dark', .012); [k.box(.04, .03, .30, s * 1.59, 1.25 + i * .07, -.72, b=.006) for i in range(3)]
        # running gear: six wheels with pressed ribs, idler in front, sprocket behind
        for z in WZ:
            k.ring([(.318, -.13), (.318, .13), (.262, .14), (.262, -.14)], s * X, .345, z, 'rubber', 30); k.ring([(.262, -.11), (.262, .11), (.20, .03), (.09, .06), (.09, -.06), (.20, -.03)], s * X, .345, z, n=30)
            k.cyl(.085, .13, s * (X + .08), .345, z, 'x', n=14, b=.02); [k.box(.035, .14, .035, s * (X + .07), .345 + math.cos(a) * .165, z + math.sin(a) * .165, b=.006, rx=a) for a in [i * PI / 5 for i in range(10)]]; k.box(.09, .11, .46, s * 1.10, .45, z - .18, 'dark', .02, rx=-.45)
        idl = (2.48, .66, .25); sp = (-2.58, .64, .265)
        for q in (-1, 1):
            c = s * X + q * .11; k.ring([(sp[2] - .03, -.02), (sp[2] - .03, .02), (.10, .03), (.10, -.03)], c, sp[1], sp[0]); [k.box(.035, .07, .055, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI / 6 for i in range(12)]]
            k.ring([(idl[2], -.035), (idl[2], .035), (idl[2] - .055, .04), (idl[2] - .055, -.04)], c, idl[1], idl[0]); [k.box(.04, .16, .075, c, idl[1] + math.cos(a) * .13, idl[0] + math.sin(a) * .13, b=.012, rx=a) for a in [i * PI / 3 for i in range(6)]]
        k.cyl(.11, .28, s * X, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.085, .30, s * X, idl[1], idl[0], 'x', n=14, b=.02)
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], .345, .335, -PI / 2, -PI / 2 + .7, 4); ar(idl[0], idl[1], idl[2] + .03, -.80, PI / 2, 9)
        for i in range(1, 14): t = i / 14; P.append((idl[1] + idl[2] + .03 + (sp[1] + sp[2] - idl[1] - idl[2]) * t - .07 * math.sin(t * PI) - .012 * math.sin(t * PI * 4) ** 2, idl[0] + (sp[0] - idl[0]) * t))
        ar(sp[0], sp[1], sp[2] + .03, PI / 2, PI * 1.5 - .6, 9); ar(WZ[-1], .345, .335, -PI / 2 - .55, -PI / 2, 3); P.append(P[0]); k.belt(s * X, P, w=.36)
        [k.box(.10, .14, .14, s * x, .80, 3.05, b=.02) for x in (.66,)]; k.rod([(s * .66, .74, 3.10), (s * .66, .70, 3.22), (s * .66, .86, 3.24)], .030, 'dark'); [k.cyl(.055, .06, s * x, .86, 3.06, 'z', n=14, b=.015) for x in (.22, .44, .88)]
        k.box(.12, .09, .06, s * 1.44, 1.26, -2.99, 'red', .015)
    # nose: the driver's place on the left stands up in a block with a crossed lid, on the right a smooth cover with its bolts (the star goes there), board against the water
    m = k.at(.60, front(2.28), 2.28, FS); k.box(.86, .16, .96, 0, .06, 0, b=.03); k.box(.70, .06, .68, 0, .16, -.06, b=.02); q = math.hypot(.58, .56); [k.box(.07, .045, q, 0, .195, -.06, b=.012, ry=a) for a in (math.atan2(.58, .56), -math.atan2(.58, .56))]; [k.box(.12, .08, .08, x, .16, -.42, 'dark', .016) for x in (-.24, .24)]; k.box(.44, .11, .09, 0, .17, .38, b=.02); k.box(.36, .06, .02, 0, .18, .43, 'glass', .003); k.M = m
    m = k.at(-.50, front(2.34), 2.34, FS); k.box(.92, .035, .96, 0, .012, 0, b=.014); k.bolts([(x, .035, z) for x in (-.41, .41) for z in (-.40, -.2, 0, .2, .40)], .026, .03); [k.box(.10, .06, .07, x, .035, -.47, 'dark', .014) for x in (-.26, .26)]; k.M = m
    m = k.at(0, front(2.90), 2.90, FS); k.box(1.98, .10, .05, 0, .05, 0, b=.014); k.M = m
    # deck before the turret: lids and lifting eyes. Behind it the louvres of the turbine and the cooler
    [k.box(.50, .05, .34, x, DECK + .02, 1.50, b=.016) for x in (-.56, .56)]; k.cyl(.16, .05, 0, DECK + .02, 1.52, n=24, b=.016); [k.box(.07, .11, .15, s * .95, DECK + .04, z, b=.025, taper=(.6, .6)) for s in (-1, 1) for z in (1.62, -2.02)]
    for x, w in ((-.74, .84), (.74, .84), (0, .50)):
        k.box(w, .05, .50, x, DECK + .015, -1.80, b=.014); k.box(w - .10, .03, .40, x, DECK + .035, -1.80, 'dark', .003)
        if w > .6: [k.box(w - .10, .05, .05, x, DECK + .05, -1.80 - .15 + i * .10, b=.006, rx=-.4) for i in range(4)]
        else: k.cyl(.17, .05, x, DECK + .05, -1.80, n=24, b=.014); k.cyl(.07, .04, x, DECK + .08, -1.80, mt='dark', n=12)
    # stern: three covers with rounded corners, dogs and hinges on the slope; lid of the turbine on the upright plate; beam and cable
    m = k.at(0, tail(-2.60), -2.60, -TS)
    for x, w in ((-.98, .78), (0, .84), (.98, .78)): k.box(w, .05, .62, x, .015, .02, b=.022); k.box(w - .16, .03, .46, x, .045, .02, b=.014); [k.box(.09, .06, .07, x + a * (w / 2 - .06), .045, .02 + b_ * .28, 'dark', .014) for a in (-1, 1) for b_ in (-1, 1)]; k.rod([(x - .09, .06, -.10), (x - .09, .10, -.10), (x + .09, .10, -.10), (x + .09, .06, -.10)], .018, 'dark', 6)
    k.M = m
    k.box(1.30, .26, .05, 0, .98, -3.07, b=.016); k.cyl(.10, 2.50, 0, 1.06, -3.20, 'x', 'log', 14, b=.02); [k.cyl(.108, .06, x, 1.06, -3.20, 'x', 'dark', 14, b=0) for x in (-.8, .8)]; [k.box(.08, .10, .16, x, 1.0, -3.14, b=.014) for x in (-.8, .8)]
save('shilka', lambda k: hull(k), OUT)
