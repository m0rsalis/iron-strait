# The hull of the Gepard, which is that of the Leopard 1, after photographs from the front, the side and the back. Its turret stays the scan, guns and radars are in src/render/gepard.js.
# usage: Blender -b --factory-startup -noaudio -P gepard.py -- <outDir>    writes gepard.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
WZ = [2.33, 1.63, .93, .22, -.48, -1.18, -1.88]; WY = .40; WR = .335; TX = 1.36  # seven road wheels, middle of the track
DECK = [(3.62, .98), (2.36, 1.48), (1.72, 1.66), (-.90, 1.68), (-1.90, 1.77), (-3.66, 1.80)]
top = lambda z: next(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(DECK, DECK[1:]) if a[0] >= z >= b[0]); lean = lambda z: math.atan2(top(z - .1) - top(z + .1), .2)
def plate(k, x, z, w, d, rib=0, h=.045):  # a cover on the deck with a dark joint all round
    m = k.at(x, top(z), z, lean(z)); k.box(w + .07, .016, d + .07, 0, .004, 0, 'dark', .002); k.box(w, h, d, 0, h / 2, 0, b=.014); [k.box(w - .12, .03, .05, 0, h + .008, (i - (rib - 1) / 2) * d / (rib + 1), b=.008) for i in range(rib)]; k.M = m
def grate(k, x, z, w, d, n):  # broad bars with a broad gap: finer ones break into dashes at the size of the game
    m = k.at(x, top(z), z, lean(z)); k.box(w, .02, d, 0, .006, 0, 'dark', .002); [k.box(w, .07, .06, 0, .03, q * (d / 2 - .03), b=.01) for q in (-1, 1)]; [k.box(.06, .07, d, q * (w / 2 - .03), .03, 0, b=.01) for q in (-1, 1)]; [k.box(w - .08, .05, .09, 0, .035, (i - (n - 1) / 2) * (d - .06) / n, b=.008, rx=.25) for i in range(n)]; k.M = m
def hull(k):
    k.prism([(.44, -2.70), (.74, -3.50), (1.30, -3.64), (1.30, 2.60), (.98, 3.62), (.86, 3.64), (.44, 2.80)], -1.06, 1.06, b=.02)
    k.prism([(1.20, 1.80), (1.655, 1.74), (1.66, 1.50), (1.68, -.90), (1.77, -1.90), (1.80, -3.64), (1.20, -3.64)], -1.06, 1.06, b=.014)  # the deck
    k.loft([(.98, 3.62, 1.06), (1.48, 2.36, 1.06), (1.66, 1.72, 1.06), (1.66, 1.50, 1.06), (.98, 1.50, 1.06)], b=.014)
    for s in (-1, 1):
        # the flanks above the tracks lean inwards, which is what one sees of a Leopard 1 first
        k.prism([(1.24, 2.58), (1.44, 2.44), (1.62, 1.76), (1.67, 1.50), (1.68, -.90), (1.77, -1.90), (1.77, -2.06), (1.24, -2.06)], s * 1.0, s * 1.30, b=.012)
        m = k.at(s * 1.445, 1.46, .22, 0, 0, s * .62); k.box(.045, .50, 4.40, 0, 0, 0, b=.012)
        for z, d in ((1.66, .92), (.62, .92), (-.42, .92), (-1.42, .88)): k.box(.03, .36, d + .05, s * .018, .01, z - .22, 'dark', .003); k.box(.05, .32, d, s * .026, .01, z - .22, b=.016); [k.box(.05, .06, .11, s * .05, .15, z - .22 + q * d * .3, 'dark', .012) for q in (-1, 1)]
        k.M = m
        k.box(.62, .05, 4.96, s * 1.345, 1.235, .10, b=.012); k.box(.03, .10, 4.96, s * 1.650, 1.215, .10, b=.008)  # shelf over the track with its edge bent down
        # round mudguard in front, in one piece with a flap that falls away to the nose
        k.prism([(1.25, 2.56), (1.47, 2.50), (1.47, 2.86), (1.41, 3.18), (1.28, 3.46), (1.10, 3.64), (.94, 3.70), (.94, 3.66), (1.08, 3.59), (1.25, 3.41), (1.37, 3.14), (1.42, 2.84)], s * 1.04, s * 1.66, b=.014); k.prism([(1.25, 2.56), (1.45, 2.52), (1.45, 2.86), (1.39, 3.17), (1.27, 3.44), (1.16, 3.38), (1.10, 3.0)], s * 1.625, s * 1.66, b=.01); [k.box(.56, .022, .05, s * 1.35, y, z, b=.006, rx=a) for y, z, a in ((1.475, 2.72, .02), (1.40, 3.20, .32))]
        # the radiator blows out through slanted packs of slats on both sides of the stern
        m = k.at(s * 1.46, 1.49, -2.86, 0, 0, s * .36); k.box(.20, .58, 1.52, s * -.10, 0, 0, 'dark', .01); [k.box(.10, .055, 1.50, s * .01, -.22 + i * .112, 0, b=.01, rz=s * -.35) for i in range(5)]; [k.box(.12, .58, .06, s * 0, 0, z, b=.012) for z in (-.75, 0, .75)]; k.M = m
        k.box(.58, .05, 1.60, s * 1.34, 1.215, -2.86, b=.012); k.box(.34, .045, 1.54, s * 1.16, 1.775, -2.86, b=.014)
        k.prism([(1.22, -3.60), (1.72, -3.60), (1.66, -3.70), (1.22, -3.72)], s * 1.02, s * 1.58, b=.014); k.box(.58, .44, .035, s * 1.35, 1.00, -3.66, 'dark', .01); k.box(.17, .11, .05, s * 1.36, 1.42, -3.72, 'red', .015); k.cyl(.085, .22, s * .90, 1.44, -3.70, 'z', 'dark', 18, b=.02)
        # running gear
        for z in WZ:
            k.ring([(WR, -.23), (WR, -.04), (WR - .07, -.03), (WR - .07, .03), (WR, .04), (WR, .23), (WR - .05, .24), (WR - .05, -.24)], s * TX, WY, z, 'rubber', 30); k.ring([(WR - .05, -.21), (WR - .05, .21), (.22, .12), (.12, .18), (.12, -.18), (.22, -.12)], s * TX, WY, z, n=30)
            k.cyl(.10, .13, s * (TX + .18), WY, z, 'x', n=14, b=.03); [k.cyl(.022, .03, s * (TX + .15), WY + math.cos(a) * .17, z + math.sin(a) * .17, 'x', 'dark', 6, b=0) for a in [i * PI / 4 for i in range(8)]]; k.box(.10, .12, .46, s * 1.09, .52, z + .18, 'dark', .02, rx=.40)
        sp = (-2.66, .76, .30); idl = (2.99, .75, .29)
        for q in (-1, 1):
            c = s * TX + q * .18; k.ring([(sp[2] - .03, -.025), (sp[2] - .03, .025), (.12, .035), (.12, -.035)], c, sp[1], sp[0]); [k.box(.04, .085, .07, c, sp[1] + math.cos(a) * (sp[2] - .01), sp[0] + math.sin(a) * (sp[2] - .01), 'paint', .01, rx=a) for a in [i * PI * 2 / 12 for i in range(12)]]
            k.ring([(idl[2], -.07), (idl[2], .07), (idl[2] - .05, .075), (.10, .05), (.10, -.05), (idl[2] - .05, -.075)], c, idl[1], idl[0])
        k.cyl(.15, .42, s * TX, sp[1], sp[0], 'x', n=16, b=.02); k.cyl(.10, .42, s * TX, idl[1], idl[0], 'x', n=14, b=.02); [k.cyl(.075, .16, s * 1.30, .93, z, 'x', 'dark', 14, b=.01) for z in (1.28, -.13, -1.53)]
        P = []; ar = lambda cz, cy, r, a0, a1, n: [P.append((cy + math.sin(a0 + (a1 - a0) * i / n) * r, cz + math.cos(a0 + (a1 - a0) * i / n) * r)) for i in range(n + 1)]
        ar(WZ[0], WY, WR + .03, -PI / 2, -PI / 2 + .55, 3); ar(idl[0], idl[1], idl[2] + .03, -.95, PI / 2, 9)
        for i in range(1, 18): t = i / 18; P.append((idl[1] + idl[2] + .03 + (sp[1] + sp[2] - idl[1] - idl[2]) * t - math.sin(t * PI) * .04, idl[0] + (sp[0] - idl[0]) * t))
        ar(sp[0], sp[1], sp[2] + .03, PI / 2, PI * 1.5 - .50, 9); ar(WZ[-1], WY, WR + .03, -PI / 2 - .50, -PI / 2, 3); P.append(P[0]); k.belt(s * TX, P, .55, .17)
        # lamps in their hoops, mirror, tow lugs
        z = 2.70; k.box(.34, .05, .20, s * .80, top(z) + .05, z, b=.014, rx=lean(z)); [k.lamp(s * x, top(z) + .15, z, r) for x, r in ((.70, .085), (.90, .065))]; k.rod([(s * .56, top(z), z + .05), (s * .56, top(z) + .28, z + .08), (s * 1.02, top(z) + .28, z + .08), (s * 1.02, top(z), z + .05)], .022, 'dark')
        k.box(.13, .20, .14, s * .62, .82, 3.62, b=.025); k.rod([(s * .62, .76, 3.66), (s * .62, .72, 3.73)], .03, 'dark'); k.box(.13, .20, .12, s * .66, .92, -3.62, b=.025)
        [k.rod([(s * 1.02, top(z) - .02, z - .08), (s * 1.02, top(z) + .09, z - .06), (s * 1.02, top(z) + .09, z + .06), (s * 1.02, top(z) - .02, z + .08)], .022, 'dark') for z in (1.60, -3.56)]
    k.cyl(1.28, .07, 0, 1.70, 0, n=48, b=.02)
    # nose: two rows of spare links between the lamps, splash board above them
    z = 2.68; m = k.at(0, top(z), z, lean(z)); [k.box(.21, .08, .15, x, .04, q, 'dark', .02) for x in (-.36, -.12, .12, .36) for q in (-.10, .10)]; k.box(1.02, .03, .05, 0, .07, 0, b=.008); k.M = m
    z = 2.44; m = k.at(0, top(z), z, lean(z)); k.box(1.96, .10, .05, 0, .05, 0, b=.014); k.M = m
    # driver on the right with lid and blocks; on the left the motor that feeds the radars when the tank stands still, under its own cover, its exhaust beside it
    z = 2.04; m = k.at(-.66, top(z), z, lean(z)); k.cyl(.36, .02, 0, .004, 0, mt='dark', n=34, b=0); k.cyl(.32, .07, 0, .035, 0, n=34, b=.02); k.box(.05, .05, .20, .15, .09, -.04, 'dark', .012); [k.box(.18, .09, .11, math.sin(a) * .36, .05, math.cos(a) * .36, b=.018, ry=a) or k.box(.13, .05, .014, math.sin(a) * .418, .06, math.cos(a) * .418, 'glass', .002, ry=a) for a in (-.6, 0, .6)]; k.M = m
    plate(k, .66, 2.06, .66, .50, 0); grate(k, .66, 2.06, .46, .36, 2)
    # deck behind the turret: two gratings where the motor breathes in, covers with their ribs, filler caps
    [grate(k, x, -2.34, .84, .56, 3) for x in (-.47, .47)]; [plate(k, x, -3.10, .84, .74, 2) for x in (-.47, .47)]; [plate(k, x, -1.62, .60, .46, 0) for x in (-.66, .66)]; k.cyl(.11, .05, 0, top(-1.66) + .03, -1.66, n=18, b=.012)
    # stern: heavy door of the gearbox, towing jaw, cable across it
    k.box(1.46, .36, .05, 0, 1.47, -3.66, b=.016); [k.box(.10, .08, .06, x, 1.66, -3.67, 'dark', .014) for x in (-.5, .5)]; k.box(.22, .20, .16, 0, .96, -3.62, 'dark', .03); k.rod([(-.60, 1.16, -3.70), (-.2, 1.10, -3.72), (.2, 1.10, -3.72), (.60, 1.16, -3.70)], .030, 'dark', 8)
save('gepard', lambda k: hull(k), OUT)
