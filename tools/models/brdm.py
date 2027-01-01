# The BRDM-2 with five anti-tank missiles, built from photographs taken all round and from above. Its wheels come from src/render/tyres.js: they roll and steer.
# usage: Blender -b --factory-startup -noaudio -P brdm.py -- <outDir>    writes brdm.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
AX, R = (1.37, -1.565), .535  # axles and radius as in tyres.js
DK = math.atan2(2.04 - 1.82, 2.14)  # the engine deck falls away to the back
deck = lambda z: 2.04 + (z + .60) * math.tan(DK)
NS = math.atan2(1.545 - 1.33, 2.84 - 2.0); nose = lambda z: 1.545 - (z - 2.0) * math.tan(NS)
def hull(k):
    k.prism([(.62, -2.20), (.86, -2.84), (1.54, -2.86), (1.54, 2.05), (1.25, 2.60), (.62, 2.10)], -.55, .55, b=.02)
    # sides with the arches over the wheels
    arch = lambda c, a0, a1: [(R + .02 + math.sin(a0 + (a1 - a0) * i / 12) * .655, c + math.cos(a0 + (a1 - a0) * i / 12) * .655) for i in range(13)]
    for s in (-1, 1):
        k.prism([(1.545, -2.86), (.86, -2.85), (.72, -2.22)] + arch(AX[1], PI - .25, .10) + [(.60, -.80), (.60, .60)] + arch(AX[0], PI - .10, .55) + [(1.16, 2.06), (1.545, 2.06)], s * .54, s * 1.155, b=.012)
        [k.box(.05, .05, 1.26, s * 1.16, y, -.10, b=.015) for y in (.80, .95)]; k.cyl(.075, .03, s * 1.16, .87, .70, 'x', 'dark', 16, b=.006); k.cyl(.075, .03, s * 1.16, .87, -.86, 'x', 'dark', 16, b=.006)
        k.rod([(s * 1.16, 1.545, 1.95), (s * 1.165, 1.545, 0), (s * 1.16, 1.545, -2.80)], .020, 'paint', 6)
    k.loft([(1.33, 2.84, .76), (1.24, 2.87, .76), (.62, 2.14, .86), (.62, 1.98, .90), (1.52, 1.98, 1.155), (1.545, 2.06, 1.12)], b=.018)
    for s in (-1, 1): [k.wheel(s * .85, R, z, R, .34, s) for z in AX]  # only to stand on: the game puts its own in their place
    m = k.at(0, .95, 2.525, -.704); k.box(1.50, .05, .46, 0, -.05, 0, b=.02); [k.box(1.40, .05, .04, 0, -.08, q, b=.012) for q in (-.14, 0, .14)]; k.M = m  # wave board under the nose
    # crew: chamfered at the corners, four windows behind steel flaps
    k.loft([(1.53, 2.04, .80), (2.00, 1.76, .56), (2.035, 1.24, .74), (1.53, 1.24, 1.13)], b=.016); k.loft([(1.53, 1.26, 1.13), (2.035, 1.26, .74), (2.04, -.62, .76), (1.53, -.62, 1.13)], b=.016)
    k.loft([(1.53, -.60, 1.13), (2.04, -.60, .76), (1.82, -2.74, .64), (1.53, -2.85, 1.12)], b=.016)
    for s in (-1, 1):
        for x, y, z, ry in ((s * .30, 1.795, 1.895, 0), (s * .905, 1.80, 1.57, s * 1.10)):
            m = k.at(x, y, z, -.55, ry); k.box(.44, .27, .05, 0, 0, 0, b=.014); k.box(.30, .085, .03, 0, .01, .022, 'dark', .004); k.box(.25, .05, .02, 0, .01, .034, 'glass', .002); k.box(.46, .035, .14, 0, .135, .05, b=.01, rx=.25); [k.box(.05, .07, .05, q, .125, .02, b=.01) for q in (-.15, .15)]; k.M = m
        # pairs of lamps in their cages, lids in the nose, tow hooks
        k.lamp(s * .86, nose(2.22) + .14, 2.22, .085); k.lamp(s * .66, nose(2.26) + .13, 2.26, .07)
        m = k.at(s * .27, nose(2.50), 2.50, NS); k.box(.42, .035, .38, 0, .012, 0, b=.014); k.cyl(.03, .03, 0, .04, .10, mt='dark', n=10, b=.005); [k.box(.08, .05, .05, q, .02, -.20, 'dark', .01) for q in (-.12, .12)]; k.M = m
        k.rod([(s * .55, 1.16, 2.78), (s * .55, 1.10, 2.90), (s * .55, 1.24, 2.90)], .024, 'dark')
        # side of the crew's box: firing port, grip, the pipe along the edge of the roof
        t = math.atan2(.37, .505); X = lambda y: s * (1.13 - (y - 1.53) * .7327 + .015); k.cyl(.11, .05, X(1.80), 1.80, .35, 'x', n=18, b=.015, rz=s * t); k.cyl(.05, .07, X(1.80), 1.81, .35, 'x', 'dark', 12, b=.01, rz=s * t); k.box(.06, .05, .22, X(1.88), 1.88, -.25, b=.014, rz=s * t)
        k.rod([(s * .80, 2.02, 1.15), (s * .82, 2.02, -.30), (s * .84, 1.95, -.52), (s * 1.02, 1.72, -.72)], .022, 'steel', 7)
    # big round lids side by side over driver and commander, a sight in armour on the right, periscopes round them
    for s in (-1, 1):
        k.cyl(.345, .05, s * .365, 2.04, 1.10, n=40, b=.016); k.cyl(.315, .05, s * .365, 2.075, 1.10, n=40, b=.022); k.box(.12, .06, .12, s * .365, 2.085, .76, b=.018); k.box(.05, .045, .15, s * .20, 2.11, 1.10, 'dark', .012); k.cyl(.05, .05, s * .60, 2.05, .66, n=14, b=.015)
        [k.box(.15, .09, .10, s * .365 + math.sin(a) * .41, 2.05, 1.10 + math.cos(a) * .41, b=.018, ry=a) or k.box(.11, .05, .014, s * .365 + math.sin(a) * .465, 2.06, 1.10 + math.cos(a) * .465, 'glass', .002, ry=a) for a in (-.42, .42)]
    k.box(.30, .28, .36, -.50, 2.23, 1.16, b=.03, taper=(.9, .92)); k.box(.20, .17, .02, -.50, 2.25, 1.345, 'glass', .003); k.box(.32, .03, .42, -.50, 2.375, 1.17, b=.01)
    k.cyl(.47, .05, 0, 2.055, 0, n=44, b=.016)
    # the long lid that the launcher sinks under, folded back, with its hinges
    k.box(1.22, .12, .40, 0, 2.09, -.68, b=.05); k.cyl(.10, 1.22, 0, 2.10, -.88, 'x', n=18, b=.03); [k.box(.10, .09, .16, x, 2.11, -.50, b=.02) for x in (-.40, .40)]; [k.cyl(.13, .13, s * .64, 2.07, -.84, n=18, b=.03) for s in (-1, 1)]
    # padded covers over the engine, four rows of two
    for i, z in enumerate((-1.16, -1.50, -1.84, -2.18)):
        m = k.at(0, deck(z), z, -DK); [k.box(.34, .085, .23, s * .315, .025, 0, b=.035) or [k.cyl(.115, .085, s * .315 + q * .17, .025, 0, n=18, b=.035) for q in (-1, 1)] or [k.cyl(.02, .03, s * .315 + q * .12, .072, 0, mt='dark', n=8, b=0) for q in (-1, 1)] for s in (-1, 1)]; k.box(1.34, .03, .03, 0, .01, -.17, b=.008); k.M = m
    m = k.at(0, deck(-2.50), -2.50, -DK); [k.box(.52, .045, .30, s * .30, .015, 0, b=.016) for s in (-1, 1)]; k.M = m
    # silencer on the right shoulder with its pipe, spare fuel and a coil of tow rope on the left
    k.cyl(.125, .95, -.97, 1.70, -2.02, 'z', 'rust', 20, b=.03); [k.cyl(.131, .035, -.97, 1.70, z, 'z', 'dark', 20, b=0) for z in (-2.36, -2.02, -1.68)]; k.hose((-.97, 1.72, -1.54), (-.82, 1.98, -1.02), -.02, .045, 'rust', 5); k.cyl(.045, .20, -.97, 1.70, -2.58, 'z', 'rubber', 12, b=0)
    k.jerry(1.0, 1.55, -1.25); k.jerry(1.0, 1.55, -1.64); k.box(.20, .05, .80, 1.0, 1.80, -1.445, 'dark', .01); [k.ring([(.155, -.02), (.155, .02), (.115, .02), (.115, -.02)], .97 + i * .045, 1.68, -2.25, 'dark', 22) for i in range(3)]
    k.cyl(.07, .16, .98, 1.72, .92, n=14, b=.02); k.cyl(.04, .10, .98, 1.84, .92, mt='dark', n=10)
    # stern: cover of the water jet, lamps
    k.cyl(.23, .05, 0, 1.18, -2.875, 'z', n=26, b=.015); k.box(.30, .05, .04, 0, 1.18, -2.90, b=.01); [k.cyl(.06, .05, s * .92, 1.36, -2.88, 'z', 'red', 14, b=.01) for s in (-1, 1)]; [k.box(.10, .12, .10, s * .45, .98, -2.90, b=.02) for s in (-1, 1)]
def launcher(k):  # five rails with their missiles on a drum; turns with the gunner's sight
    k.part = 'tur'; k.cyl(.38, .08, 0, 2.11, 0, n=36, b=.02); k.cyl(.33, .30, 0, 2.28, -.04, n=32, b=.03, r2=.25); [k.box(.07, .26, .34, s * .26, 2.44, -.05, b=.02) for s in (-1, 1)]; k.cyl(.07, .62, 0, 2.52, -.06, 'x', 'dark', 16, b=.012)
    m = k.at(0, 2.60, -.04, -.10); k.box(1.28, .05, .46, 0, .0, -.10, b=.016); k.box(1.34, .17, .12, 0, .03, -.40, b=.03); k.box(1.28, .09, .05, 0, .03, .15, b=.014)
    for i in range(5):
        x = (i - 2) * .262; k.box(.075, .055, 1.22, x, .055, .03, b=.012); k.cyl(.078, 1.16, x, .150, .06, 'z', 'pack', 18, b=.006); k.cyl(.087, .05, x, .150, .64, 'z', 'dark', 18, b=.006); k.cyl(.087, .09, x, .150, -.50, 'z', 'dark', 18, b=.006); k.cyl(.083, .035, x, .150, .22, 'z', 'dark', 18, b=0); k.box(.05, .05, .20, x + .06, .225, -.20, 'dark', .012)
    k.M = m; k.part = 'hull'
save('brdm', lambda k: (hull(k), launcher(k)), OUT)
