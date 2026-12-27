# The vehicles only one army has, built from measurements: the DANA howitzer, the launcher of the TOS-1 and the upper works of the Bergepanzer 2.
# Also the two guns of the howitzer pit and four civilian cars.
# The last two sit on tank hulls that are already in the game (tank1, heavy0), so they are drawn at the true height above the ground of those hulls.
# usage: Blender -b --factory-startup -noaudio -P special.py -- <hiDir> [name...]    writes what hero.py reads; low.mjs may be skipped
import bpy, sys, math, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *; import more; from more import *
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]
KIND = dict(paint=0, track=1, rubber=2, glass=3, steel=4, canvas=5); import random; rnd = random.Random(7)

def mg(k, x, y, z, s=1.0, box=1):  # 12.7 mm gun with its cradle
    m = k.at(x, y, z); k.box(.10, .14, .60 * s, 0, 0, 0, 'dark', .015); k.box(.06, .04, .34, 0, .085, -.05, 'dark', .01); k.cyl(.036, .30, 0, .01, .44 * s, 'z', 'dark', 12); [k.cyl(.043, .018, 0, .01, .33 + i * .05, 'z', 'dark', 12, b=0) for i in range(6)]; k.cyl(.022, .80 * s, 0, .01, .98 * s, 'z', 'dark', 10); k.cyl(.036, .13, 0, .01, 1.40 * s, 'z', 'dark', 10); [k.rod([(q * .05, 0, -.28), (q * .07, -.02, -.44)], .016, 'dark', 6) for q in (-1, 1)]; k.box(.10, .14, .22, 0, -.13, .02, b=.02)
    if box: k.box(.17, .26, .30, .17, -.03, .06, 'round', .02); k.box(.10, .03, .12, .10, .09, .05, 'brass', .006)
    k.M = m

# ---------------------------------------------------------------- DANA: Tatra 8x8, low cab in front, turret in two halves, engine behind
def dana(k):
    Z = (2.98, 1.36, -1.66, -3.10); R = .66
    for s in (-1, 1): [k.wheel(s * 1.215, R - .01, z, R, .44, s) for z in Z]
    k.cyl(.17, 7.2, 0, .72, -.05, 'z', 'dark', 16); [k.cyl(.10, 2.1, 0, .70, z, 'x', 'dark', 12) for z in Z]; [k.cyl(.26, .34, 0, .72, z, 'z', 'dark', 18, b=.03) for z in Z]; k.box(1.5, .42, 7.9, 0, 1.12, -.05, 'dark', .03)
    # cab: the whole width, nose leaning forward, front glass leaning back
    k.loft([(.74, 3.72, 1.16), (.98, 4.18, 1.22), (1.30, 4.32, 1.36), (1.48, 4.26, 1.38), (2.08, 3.66, 1.24), (2.17, 3.36, 1.22), (2.19, 2.06, 1.22), (1.50, 1.96, 1.38), (1.36, 1.98, 1.38), (1.36, 3.62, 1.38), (1.20, 3.74, 1.36)], b=.028)
    m = k.at(0, 1.78, 3.96, PI / 4)  # x along the glass, y out of it, z up the slope
    k.box(2.36, .03, .74, 0, .012, 0, b=.01); [k.box(.98, .025, .50, x, .034, .0, 'glass', .02) for x in (-.56, .56)]
    for x in (-.56, .56):
        k.box(1.08, .05, .05, x, .045, .275, b=.012); k.box(1.08, .05, .05, x, .045, -.275, b=.012); [k.box(.05, .05, .60, x + q * .53, .045, 0, b=.012) for q in (-1, 1)]; k.rod([(x + .25, .06, .24), (x - .05, .065, -.10)], .012, 'dark', 5); k.rod([(x - .22, .065, -.06), (x + .10, .065, -.16)], .014, 'dark', 5)
    k.M = m
    for x in (-.56, .56):  # armour shutters swung up over the glass
        m = k.at(x, 2.20, 3.44, -.12); k.box(1.04, .035, .52, 0, .06, -.04, b=.012); [k.box(.04, .05, .44, q, .085, -.04, b=.01) for q in (-.35, 0, .35)]; [k.box(.10, .07, .07, q, .03, .22, 'dark', .014) for q in (-.36, .36)]; k.box(.34, .012, .05, 0, .085, .10, 'glass', .003); k.M = m
    for x in (-.62, .62): k.hatch(x, 2.18, 2.58, .30, 3, -1.0, 1.0)
    k.box(.44, .10, .34, 0, 2.22, 2.40, b=.03); [k.box(.38, .02, .03, 0, 2.275, 2.29 + i * .055, 'dark', .003) for i in range(5)]
    # front: bumper, tow hooks, lamps, plate, grab rails
    k.box(2.66, .20, .16, 0, .98, 4.24, b=.035); k.box(2.5, .05, .06, 0, 1.30, 4.345, 'dark', .012)
    for s in (-1, 1):
        k.lamp(s * .98, 1.20, 4.34, .10); k.lamp(s * .70, 1.20, 4.34, .075); k.box(.13, .07, .05, s * 1.22, 1.18, 4.34, 'orange', .012); k.box(.11, .18, .16, s * .42, .90, 4.32, b=.025); k.rod([(s * .42, .84, 4.36), (s * .42, .80, 4.50), (s * .42, .94, 4.53), (s * .42, .98, 4.44)], .034, 'dark', 8)
        # doors with glass, steps, mirrors on their arms
        k.box(.03, .72, .90, s * 1.33, 1.72, 2.92, b=.012, rz=s * .20); k.box(.03, .32, .62, s * 1.302, 1.90, 2.95, 'glass', .02, rz=s * .20); [k.box(.05, .05, .13, s * 1.36, y, 2.48, 'dark', .012) for y in (1.55, 1.88)]; k.box(.05, .04, .18, s * 1.385, 1.58, 3.22, 'steel', .012)
        k.rod([(s * 1.30, 1.72, 3.90), (s * 1.60, 1.86, 4.02), (s * 1.60, 2.10, 4.02), (s * 1.24, 2.10, 3.66)], .018, 'dark', 6); k.box(.20, .36, .06, s * 1.62, 1.96, 4.02, 'dark', .02); k.box(.16, .30, .012, s * 1.62, 1.96, 3.985, 'glass', .004); [k.rod([(s * 1.42, y, 3.84), (s * 1.52, y - .02, 3.84), (s * 1.52, y - .02, 4.10), (s * 1.42, y, 4.10)], .017, 'steel', 6) for y in (.92,)]
        k.rod([(s * 1.16, 2.19, 2.2), (s * 1.16, 2.31, 2.24), (s * 1.16, 2.31, 3.0), (s * 1.16, 2.19, 3.04)], .016, 'paint', 6)
        # mudguards: bent plates over each pair of wheels, with rubber flaps
        for za, zb in ((Z[0], Z[1]), (Z[2], Z[3])):
            P = [(1.02, za + .84), (1.30, za + .56), (1.44, za + .24), (1.44, zb - .24), (1.30, zb - .56), (1.02, zb - .84)]
            for p, q in zip(P, P[1:]): L = math.dist(p, q); an = math.atan2(p[0] - q[0], p[1] - q[1]); k.box(.52, .035, L + .02, s * 1.235, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, b=.008, rx=-an); k.box(.035, .09, L + .01, s * 1.49, (p[0] + q[0]) / 2 - .025, (p[1] + q[1]) / 2, b=.008, rx=-an)
            k.box(.46, .34, .025, s * 1.23, .88, zb - .85, 'rubber', .006)
        # between the axles: fuel tank, locker, the side jack with its foot folded up
        k.cyl(.25, .86, s * 1.18, .92, -.10, 'z', n=22, b=.05); [k.cyl(.26, .05, s * 1.18, .92, -.10 + q, 'z', 'dark', 22, b=0) for q in (-.25, .25)]; k.cyl(.06, .06, s * 1.30, 1.14, .16, mt='dark', n=10); k.locker(.36, .44, .52, s * 1.22, 1.12, .52, s, 1)
        k.box(.26, .52, .26, s * 1.30, 1.14, -.72, b=.035); k.cyl(.075, .62, s * 1.30, .74, -.72, mt='steel', n=14); k.cyl(.22, .07, s * 1.30, .44, -.72, n=20, b=.02); k.ram((s * 1.02, 1.30, -.62), (s * 1.30, .80, -.70), .05)
        k.box(.05, .06, .95, s * 1.42, 1.52, .05, 'wood', .014); k.box(.04, .20, .26, s * 1.42, 1.52, -.50, 'dark', .02)
        # lights and spade at the back
        k.box(.24, .12, .08, s * 1.16, 1.10, -4.30, 'dark', .02); [k.cyl(.045, .03, s * 1.16 + q, 1.10, -4.35, 'z', c, 12, b=0) for q, c in ((-.06, 'red'), (.06, 'orange'))]; k.box(.10, .16, .12, s * .62, .92, -4.26, b=.025); k.rod([(s * .62, .86, -4.28), (s * .62, .80, -4.42), (s * .62, .94, -4.45)], .032, 'dark', 8)
    k.loft([(1.30, 1.96, 1.36), (1.60, 1.90, 1.36), (1.60, -1.60, 1.36), (1.30, -1.62, 1.36)], b=.02)  # deck under the turret
    k.ring([(1.30, 0), (1.30, .10), (1.12, .14), (1.12, 0)], 0, 1.60, -.10, 'paint', 48, 'y'); [k.cyl(.022, .03, math.sin(i * PI / 14) * 1.24, 1.72, -.10 + math.cos(i * PI / 14) * 1.24, mt='steel', n=6, b=0) for i in range(28)]
    # engine house: sloped shoulders, cooling louvres, fan, exhaust with its silencer, filters
    k.loft([(1.34, -1.62, 1.38), (2.06, -1.70, 1.24), (2.28, -1.92, 1.10), (2.28, -3.90, 1.10), (2.10, -4.18, 1.18), (1.34, -4.28, 1.36)], b=.035)
    for x in (-.55, .55):
        k.box(.90, .05, 1.02, x, 2.295, -2.52, b=.014); k.box(.80, .02, .92, x, 2.318, -2.52, 'dark', .003); [k.box(.80, .055, .028, x, 2.33, -2.93 + i * .091, b=.006, rx=.55) for i in range(10)]; [k.box(.10, .06, .07, x + q, 2.31, -1.98, 'dark', .014) for q in (-.3, .3)]
    k.ring([(.40, 0), (.40, .09), (.34, .09), (.34, 0)], -.52, 2.28, -3.50, 'paint', 30, 'y'); k.cyl(.33, .02, -.52, 2.30, -3.50, mt='dark', n=26, b=0); [k.box(.30, .02, .10, -.52 + math.cos(a) * .17, 2.335, -3.50 + math.sin(a) * .17, 'steel', .004, rx=.0, ry=-a, rz=.0) for a in [i * PI / 4 for i in range(8)]]; k.cyl(.08, .06, -.52, 2.34, -3.50, mt='steel', n=14); [k.ring([(q, 0), (q, .014), (q - .018, .014), (q - .018, 0)], -.52, 2.372, -3.50, 'paint', 24, 'y') for q in (.13, .22, .31)]; [k.box(.72, .014, .018, -.52, 2.38, -3.50, b=.003, ry=a) for a in (0, PI / 2)]
    k.cyl(.17, .78, .60, 2.46, -3.52, 'x', 'rust', 18, b=.04); [k.cyl(.175, .03, .60 + q, 2.46, -3.52, 'x', 'dark', 18, b=0) for q in (-.24, .24)]; k.rod([(.92, 2.46, -3.52), (1.06, 2.46, -3.52), (1.08, 2.78, -3.55), (1.08, 2.92, -3.66)], .065, 'rust', 12); k.box(.40, .06, .30, .60, 2.31, -3.52, 'dark', .02)
    for s in (-1, 1):
        [k.box(.03, .035, .74, s * 1.285, 1.52 + i * .085, -2.55, b=.008, rz=s * .19) for i in range(6)]; k.box(.03, .60, .84, s * 1.31, 1.72, -2.55, 'dark', .01, rz=s * .19); k.box(.04, .50, .70, s * 1.315, 1.70, -3.52, b=.014, rz=s * .19); [k.box(.05, .05, .10, s * 1.34, y, -3.20, 'dark', .012) for y in (1.55, 1.86)]
    # back: folded spade, spare wheel, ladder, tarpaulin
    k.box(2.2, .56, .06, 0, .74, -4.32, b=.02, rx=.22); [k.box(.07, .52, .14, x, .74, -4.36, b=.015, rx=.22) for x in (-.9, -.3, .3, .9)]; k.box(2.24, .09, .10, 0, .48, -4.38, 'steel', .02); [k.ram((s * .50, 1.42, -4.24), (s * .50, .82, -4.40), .055) for s in (-1, 1)]
    k.tarp(1.9, .13, 0, 2.02, -4.28); [k.jerry(x, 1.42, -4.36, PI / 2) for x in (-.40, -.0, .40)]; k.box(1.4, .04, .24, 0, 1.40, -4.36, b=.01)
    # travel rest for the barrel on the cab roof
    k.rod([(-.34, 2.18, 1.98), (-.10, 2.40, 2.02), (.10, 2.40, 2.02), (.34, 2.18, 1.98)], .035, 'paint', 10); k.box(.30, .06, .10, 0, 2.42, 2.02, 'rubber', .02)
    # ---- turret
    k.part = 'tur'; y0 = 1.72; zt = -.10; k.cyl(1.16, .16, 0, 1.76, zt, mt='dark', n=44, b=.02); k.box(.56, .30, 2.9, 0, 1.94, zt - .08, 'dark', .03)
    for s in (-1, 1):
        k.loft([(1.78, 1.58, 1.02), (2.02, 1.66, 1.14), (2.42, 1.46, 1.20), (2.92, .72, 1.10), (3.02, .36, 1.06), (3.02, -1.36, 1.06), (2.80, -1.86, 1.16), (1.96, -1.98, 1.28), (1.78, -1.74, 1.16)], (.27, s), b=.035)
        k.loft([(1.90, 1.30, 1.28), (2.38, 1.12, 1.36), (2.70, .40, 1.30), (2.70, -1.30, 1.30), (2.30, -1.60, 1.38), (1.90, -1.50, 1.32)], (1.0, s), b=.03)  # outer shoulder with the crew door in it
        k.box(.03, .56, .78, s * 1.355, 2.26, -.10, b=.014, rz=s * .10); k.box(.05, .06, .20, s * 1.375, 2.28, .16, 'steel', .012); [k.box(.06, .12, .07, s * 1.375, y, -.50, 'dark', .014) for y in (2.08, 2.44)]; k.cyl(.07, .03, s * 1.375, 2.36, -.10, 'x', 'dark', 12)
        k.rod([(s * 1.33, 2.62, .30), (s * 1.41, 2.64, .30), (s * 1.41, 2.64, -.50), (s * 1.33, 2.62, -.50)], .017, 'paint', 6)
        [k.rod([(s * x, 3.02, z - .07), (s * x, 3.11, z - .04), (s * x, 3.11, z + .04), (s * x, 3.02, z + .07)], .02, 'paint', 7) for x, z in ((.40, .22), (.40, -1.22), (.96, -1.22))]  # lifting eyes
        [k.box(.02, .03, 1.60, s * x, 3.03, -.50, b=.006) for x in (.33,)]; k.bolts([(s * .36, 2.99 - i * .115, .52 + i * .17) for i in range(6)], .022, .02, 'y', 'steel')
        # back of the half turret: ammunition door, basket with kit
        k.box(.62, .56, .04, s * .72, 2.36, -1.955, b=.014, rx=.15); [k.box(.10, .06, .05, s * .72 + q, 2.60, -1.93, 'dark', .012) for q in (-.2, .2)]; k.box(.16, .05, .05, s * .72, 2.18, -2.0, 'steel', .012)
        k.rod([(s * .34, 2.80, -1.86), (s * .34, 2.74, -2.22), (s * 1.12, 2.74, -2.22), (s * 1.12, 2.80, -1.86)], .018, 'paint', 6); k.rod([(s * .34, 2.52, -1.94), (s * .34, 2.52, -2.22), (s * 1.12, 2.52, -2.22), (s * 1.12, 2.52, -1.94)], .018, 'paint', 6); [k.rod([(s * x, 2.74, -2.22), (s * x, 2.52, -2.22)], .014, 'paint', 5) for x in (.34, .60, .86, 1.12)]
        k.tarp(.72, .12, s * .73, 2.68, -2.07, n=2) if s > 0 else k.box(.66, .26, .24, s * .73, 2.65, -2.06, 'canvas', .06)
    # left half: gunner's sight and hatch. right half: loader's hatch with the big machine gun
    k.box(.34, .30, .34, .82, 3.10, .30, b=.035); k.box(.24, .15, .02, .82, 3.13, .475, 'glass', .004); k.box(.38, .03, .42, .82, 3.27, .32, b=.012); k.box(.16, .16, .20, .48, 3.08, .24, b=.025); k.box(.11, .08, .015, .48, 3.10, .345, 'glass', .003); k.hatch(.74, 3.02, -.34, .30, 5, -1.9, .76); k.box(.46, .035, .34, .72, 3.035, -1.0, b=.012); [k.box(.38, .025, .025, .72, 3.055, -1.13 + i * .062, 'dark', .003) for i in range(5)]
    k.hatch(-.72, 3.02, -.20, .32, 5, -1.9, .76); k.ring([(.43, 0), (.43, .05), (.37, .05), (.37, 0)], -.72, 3.12, -.20, 'dark', 30, 'y'); k.box(.10, .24, .12, -.72, 3.24, .20, b=.02); mg(k, -.72, 3.44, .30, 1.1); [k.box(.30, .34, .02, -.72 + q * .24, 3.42, .52, b=.008, ry=q * .3) for q in (-1, 1)]; k.cyl(.12, .10, -.74, 3.06, -.98, n=18, b=.035); k.cyl(.16, .025, -.74, 3.12, -.98, n=18, b=.01)
    k.cyl(.05, .14, 1.0, 3.08, -1.30, mt='dark', n=10); k.rod([(1.0, 3.14, -1.30), (1.02, 4.5, -1.42)], .012, 'dark', 5)
    # ---- the gun between the two halves
    g = k.at(0, 2.66, .30, -.085); k.box(.42, .40, 1.9, 0, -.04, -.35, b=.03); k.box(.46, .46, .42, 0, -.02, -1.10, 'steel', .04); k.cyl(.13, .10, 0, .02, -1.33, 'z', 'dark', 18); k.cyl(.17, .62, 0, 0, .0, 'x', n=20, b=.02)
    k.cyl(.20, .90, 0, .02, .98, 'z', n=26, r2=.17, b=.02); k.cyl(.155, 1.3, 0, .02, 1.95, 'z', n=26, r2=.14, b=.01); k.cyl(.135, 2.9, 0, .02, 4.0, 'z', n=26, r2=.112, b=.01); [k.cyl(r, .07, 0, .02, z, 'z', n=26, b=.012) for r, z in ((.185, 1.42), (.165, 2.60), (.150, 3.70))]
    k.ring([(.115, 0), (.20, .06), (.20, .22), (.13, .25), (.13, .38), (.20, .41), (.20, .60), (.15, .66), (.085, .66), (.085, 0)], 0, .02, 5.36, 'paint', 26, 'z'); k.cyl(.083, .02, 0, .02, 5.72, 'z', 'dark', 20, b=0); [k.box(.06, .22, .14, q * .155, .02, 5.675, 'dark', .008) for q in (-1, 1)]
    [k.cyl(.065, 1.9, q * .125, .235, .85, 'z', n=16, b=.02) for q in (-1, 1)]; [k.cyl(.045, .5, q * .125, .235, 2.0, 'z', 'steel', 12) for q in (-1, 1)]; k.box(.40, .10, .10, 0, .19, 1.62, b=.02); k.box(.36, .12, .16, 0, .17, .40, b=.02)
    k.box(.16, .16, 1.0, 0, .36, -.72, 'steel', .02); k.box(.06, .22, 1.1, .20, .28, -.75, b=.015); k.box(.06, .22, 1.1, -.20, .28, -.75, b=.015)  # loading tray
    [k.hose((q * .20, -.10, .50), (q * .24, -.30, -.5), .06, .022) for q in (-1, 1)]; k.M = g; k.part = 'hull'

# ---------------------------------------------------------------- TOS-1: thirty tubes on the hull of a battle tank
def tos(k):
    y = 1.43
    k.ring([(1.34, 0), (1.34, .10), (1.18, .15), (1.0, .15), (1.0, 0)], 0, y, -.30, 'paint', 48, 'y'); [k.cyl(.024, .03, math.sin(i * PI / 15) * 1.27, y + .125, -.30 + math.cos(i * PI / 15) * 1.27, mt='steel', n=6, b=0) for i in range(30)]
    for s in (-1, 1):  # lockers, drums and tools along the track covers
        k.locker(.46, .34, 1.05, s * 1.46, y + .18, 1.70, s, 2); k.locker(.46, .40, .92, s * 1.46, y + .21, .56, s, 2); k.locker(.46, .36, 1.25, s * 1.46, y + .19, -.70, s, 3); k.locker(.44, .30, .70, s * 1.46, y + .16, -1.82, s, 1); [k.box(.40, .035, .035, s * 1.46, y + .02, z, 'dark', .006) for z in (1.10, .02, -1.40)]
        k.cyl(.26, .86, s * .74, 1.62, -3.42, 'x', n=24, b=.05); [k.cyl(.268, .045, s * .74 + q, 1.62, -3.42, 'x', 'dark', 24, b=0) for q in (-.24, .24)]; k.box(.10, .34, .46, s * .74, 1.38, -3.30, b=.02)  # fuel drums
        k.box(.20, .20, .62, s * 1.22, 1.20, -3.26, b=.03); k.cyl(.10, .60, s * 1.22, 1.22, -3.50, n=18, b=.02); k.cyl(.062, .16, s * 1.22, .90, -3.50, mt='steel', n=14); k.cyl(.20, .07, s * 1.22, .82, -3.50, n=22, b=.02)  # the legs it stands on when it fires
        k.rod([(s * 1.05, 1.36, 2.55), (s * 1.0, 1.44, 1.9), (s * 1.02, 1.47, 1.1)], .03, 'dark', 8); k.lamp(s * .98, 1.34, 2.72, .085)
    k.cyl(.13, 2.5, 0, 1.24, -3.36, 'x', 'wood', 12); k.links(4, -.55, 1.27, 2.42, .0, .165, .42); k.links(4, .55, 1.27, 2.42, .0, .165, .42)
    [k.box(.62, .03, .80, x, 1.60, -2.05, b=.01) for x in (-.42, .42)]; [k.box(.54, .035, .04, x, 1.62, -2.36 + i * .078, 'dark', .005, rx=.4) for x in (-.42, .42) for i in range(9)]; k.tarp(1.7, .13, 0, 1.72, -2.78); k.hatch(0, 1.40, 1.72, .27, 3, -.6, .6)
    # ---- turntable
    k.part = 'tur'; z0 = -.30; k.cyl(1.12, .14, 0, y + .20, z0, n=46, b=.03); k.loft([(1.68, 1.18, .62), (1.98, .98, .70), (2.02, .30, 1.06), (2.02, -1.10, 1.06), (1.90, -1.46, .96), (1.68, -1.50, .92)], b=.035)
    k.hatch(-.72, 2.0, .42, .27, 4, -.9, .62); k.box(.30, .10, .42, .04, 2.02, .72, b=.025); k.box(.22, .06, .015, .04, 2.04, .935, 'glass', .004); [k.box(.05, .04, .22, x, 1.86, 1.08, 'dark', .01, rx=-.6) for x in (-.4, .4)]
    # the sight: an armoured box on its own mount, both doors open
    k.box(.46, .30, .40, 1.02, 2.02, .60, b=.03); k.box(.52, .50, .62, 1.10, 2.40, .66, b=.04); k.box(.36, .32, .02, 1.10, 2.42, .975, 'dark', .004); k.cyl(.12, .03, 1.02, 2.44, .985, 'z', 'glass', 20, b=0); k.cyl(.065, .03, 1.21, 2.36, .985, 'z', 'glass', 16, b=0); [k.box(.035, .40, .26, 1.10 + q * .30, 2.42, 1.10, b=.01, ry=q * .5) for q in (-1, 1)]; k.box(.56, .04, .70, 1.10, 2.67, .69, b=.012)
    k.locker(.40, .44, .70, 1.20, 2.10, -.40, 1, 1); k.locker(.40, .44, .70, -1.20, 2.10, -.40, -1, 1)
    for s in (-1, 1):  # brackets that carry the launcher, and the rams that lift it
        k.loft([(1.98, -.20, 1.02), (2.22, -.62, 1.02), (2.40, -.86, 1.02), (2.40, -1.14, 1.02), (2.24, -1.36, 1.02), (1.98, -1.48, 1.02)], (.86, s), b=.02); k.cyl(.17, .24, s * .96, 2.27, -1.0, 'x', n=24, b=.03); k.bolts([(s * 1.09, 2.27 + math.cos(a) * .11, -1.0 + math.sin(a) * .11) for a in [i * PI / 4 for i in range(8)]], .018, .03, 'x', 'steel'); k.ram((s * .42, 2.02, .62), (s * .42, 2.34, 1.18), .075, .5)
    # ---- launcher: three rows of eight and one of six in a ribbed armoured box
    g = k.at(0, 2.27, -1.0, -.13); L0, L1 = -1.42, 2.62; W = 1.46; P = [(-W, .02), (-W, 1.00), (-1.10, 1.37), (1.10, 1.37), (W, 1.00), (W, .02), (W - .08, -.06), (-W + .08, -.06)]; big = lambda e: [(x + math.copysign(e, x), yy + (e if yy > .5 else -e if yy < 0 else 0)) for x, yy in P]
    k.along(P, L0 + .10, L1 - .14, b=.025); [k.along(big(.035), z, z + .10, b=.014) for z in (L0 + .08, -.62, .24, 1.10, 1.92)]; [k.along(big(.055), z, z + .07, b=.016) for z in (L0 + .02, L1 - .20)]
    k.along([(x * .97, .02 + yy * .96) for x, yy in P], L1 - .15, L1 - .125, 'dark', .002); k.along([(x * .97, .02 + yy * .96) for x, yy in P], L0 + .06, L0 + .09, 'dark', .002)
    rows = [(8, .13), (8, .455), (8, .78), (6, 1.115)]
    for n, yy in rows:
        for i in range(n):
            x = (i - (n - 1) / 2) * .345; sh = .9 + rnd.random() * .2
            k.ring([(.158, -.10), (.158, .12), (.128, .12), (.128, -.10)], x, yy, L1 - .02, 'paint', 20, 'z'); k.cyl(.126, .02, x, yy, L1 - .09, 'z', 'dark', 16, b=0); k.cyl(.10, .11, x, yy, L1 - .03, 'z', 'nose', 14, r2=.045, b=.012)
            k.ring([(.158, -.08), (.158, .08), (.125, .08), (.125, -.08)], x, yy, L0 + .02, 'paint', 20, 'z'); k.cyl(.125, .03, x, yy, L0 - .02, 'z', 'round', 16, b=.006); k.cyl(.045, .05, x, yy, L0 - .045, 'z', 'dark', 10, b=0)
    for s in (-1, 1):
        for z, d in ((-.92, .50), (-.10, .58), (.76, .58), (1.60, .52)):  # panels in the side, each with hinges and a handle
            k.box(.03, .56, d, s * (W + .006), .55, z, b=.012); [k.box(.05, .05, .10, s * (W + .02), .80, z + q, 'dark', .01) for q in (-d * .3, d * .3)]; k.box(.05, .035, .16, s * (W + .035), .36, z, 'steel', .01)
        k.rod([(s * (W + .05), .10, -1.2), (s * (W + .07), .10, 2.2)], .028, 'dark', 8); [k.box(.07, .06, .06, s * (W + .05), .10, z, b=.012) for z in (-1.0, -.1, .8, 1.7)]
        for z in (-.95, 2.05): k.rod([(s * 1.02, 1.37, z - .09), (s * 1.02, 1.50, z - .05), (s * 1.02, 1.50, z + .05), (s * 1.02, 1.37, z + .09)], .026, 'paint', 7)
        [k.box(.42, .03, .035, s * 1.28, 1.20, z, b=.006, rz=-s * .80) for z in (-.3, .0, .55, .85, 1.4, 1.65)]
    for z, d in ((-.92, .52), (-.14, .64), (.72, .64), (1.55, .54)):
        [k.box(.88, .03, d, x, 1.385, z, b=.01) for x in (-.50, .50)]; [k.box(.05, .04, d * .8, x, 1.405, z, b=.01) for x in (-.80, -.50, -.20, .20, .50, .80)]; k.bolts([(sx * .91, 1.395, z + q) for sx in (-1, 1) for q in (-d * .4, 0, d * .4)], .020, .02, 'y', 'steel')
    k.box(.16, .12, .30, 0, 1.44, -1.10, b=.025); k.hose((.05, 1.42, -1.30), (.30, .10, -1.62), .05, .03); k.hose((-.05, 1.42, -1.30), (-.30, .10, -1.62), .05, .03)
    k.M = g; [k.hose((q, 2.02, -1.36), (q * 1.1, 2.46, -2.20), .12, .035) for q in (-.30, .30)]; k.part = 'hull'

# ---------------------------------------------------------------- Bergepanzer 2: crew house left, crane right, dozer blade in front, spare engine on the back
def arv(k):
    # crew house: +x is the left side of the vehicle
    V = [(1.45, 2.42), (1.70, 2.46), (2.36, 1.90), (2.47, 1.66), (2.47, -.94), (2.32, -1.16), (1.45, -1.20)]; w = [1.66, 1.66, 1.50, 1.48, 1.48, 1.52, 1.66]; n = len(V)
    k.add([(-.44, yy, z) for yy, z in V] + [(q, yy, z) for (yy, z), q in zip(V, w)], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], 'paint', .035)
    a = math.atan2(.66, .56)  # the sloped front plate with the driver's blocks
    for x in (.02, .50, .98): k.box(.40, .20, .16, x, 2.17, 2.12, b=.03, rx=-.12); k.box(.31, .11, .02, x, 2.19, 2.215, 'glass', .004, rx=-.12); k.box(.44, .03, .22, x, 2.29, 2.13, b=.01, rx=.08)
    k.links(3, .10, 1.90, 2.31, .52, 0, a); k.box(1.7, .05, .06, .55, 1.74, 2.47, 'steel', .012)
    k.hatch(1.02, 2.46, .22, .36, 7, .2, .82); k.hatch(.10, 2.46, .98, .31, 4, -.9, .6); k.hatch(1.02, 2.46, 1.22, .29, 3, -.6, .6); k.cyl(.13, .10, -.16, 2.51, .30, n=18, b=.035); k.cyl(.17, .025, -.16, 2.57, .30, n=18, b=.01)
    k.box(.62, .035, .46, .12, 2.475, -.66, b=.012); [k.box(.54, .03, .03, .12, 2.50, -.84 + i * .072, 'dark', .004, rx=.4) for i in range(6)]; [k.rod([(x, 2.46, z - .08), (x, 2.56, z - .04), (x, 2.56, z + .04), (x, 2.46, z + .08)], .022, 'paint', 7) for x, z in ((-.34, 1.55), (1.40, 1.55), (-.34, -.80), (1.40, -.80))]
    k.cyl(.07, .10, -.24, 2.52, -.18, n=14, b=.01); k.cyl(.062, .13, -.24, 2.62, -.18, mt='orange', n=14, b=.03)  # warning lamp
    for i in range(3): [k.cyl(.052, .24, 1.62 + q * .02, 2.12 + q * .15, 1.40 - i * .16, 'y', 'dark', 12, rx=.75, rz=-.25) for q in (0, 1)]
    # left wall: door, tow bars, tools, bottles of gas
    k.box(.03, .60, .74, 1.60, 1.98, .40, b=.014, rz=.18); [k.box(.05, .10, .06, 1.62, yy, .74, 'dark', .012) for yy in (1.80, 2.16)]; k.box(.06, .05, .18, 1.64, 1.98, .12, 'steel', .012)
    k.rod([(1.72, 1.62, 1.9), (1.72, 1.66, -.9)], .045, 'orange', 10); k.rod([(1.72, 1.74, 1.9), (1.72, 1.70, -.9)], .045, 'orange', 10); k.box(.12, .22, .20, 1.72, 1.68, -.98, 'dark', .03); [k.box(.10, .05, .08, 1.70, 1.60, z, 'dark', .012) for z in (-.4, .6, 1.5)]
    k.locker(.42, .34, 1.10, 1.50, 1.80, -1.90, 1, 2); k.locker(.42, .34, .90, 1.50, 1.82, -2.98, 1, 2)
    [k.cyl(.115, 1.15, .45, 1.72 + .24 * i, -1.36, 'x', c, 18, b=.05) for i, c in enumerate(('bottle', 'rust'))]; [k.box(.05, .54, .28, x, 1.84, -1.37, 'dark', .012) for x in (.10, .80)]; [k.cyl(.045, .10, 1.06, 1.72 + .24 * i, -1.36, 'x', 'brass', 10) for i in range(2)]
    # ---- crane: turning base on the right, boom resting over the back
    X = -1.04; k.cyl(.50, .16, X, 1.60, 1.42, n=36, b=.03); k.bolts([(X + math.sin(q) * .44, 1.69, 1.42 + math.cos(q) * .44) for q in [i * PI / 8 for i in range(16)]], .022, .03, 'y', 'steel'); k.cyl(.40, .34, X, 1.84, 1.42, n=32, b=.03, r2=.36)
    for s in (-1, 1): k.prism([(1.94, 1.84), (2.40, 1.86), (2.66, 1.68), (2.66, 1.42), (2.22, .98), (1.94, 1.02)], X + s * .27, X + s * .33, b=.012); k.cyl(.12, .10, X + s * .35, 2.50, 1.56, 'x', n=20, b=.02)
    k.cyl(.17, .46, X, 2.10, 1.56, 'x', 'dark', 24); [k.cyl(.23, .03, X + q, 2.10, 1.56, 'x', n=24, b=.008) for q in (-.22, .22)]; k.cyl(.19, .36, X, 2.10, 1.56, 'x', 'steel', 20)  # winch drum
    bm = k.at(X, 2.50, 1.56, .035); zE = -5.0; k.box(.42, .46, 3.5, 0, 0, -1.72, b=.03); k.box(.32, .34, 1.7, 0, 0, -4.15, b=.025); [k.box(.46, .50, .08, 0, 0, z, b=.014) for z in (-.20, -1.10, -2.00, -2.90, -3.44)]
    for s in (-1, 1): [k.box(.025, .05, .96, s * .218, 0, z, b=.006, rx=(.42 if i % 2 else -.42)) for i, z in enumerate((-.65, -1.55, -2.45))]; k.box(.03, .30, .5, s * .17, .0, -4.98, b=.01); k.rod([(s * .10, .27, -.05), (s * .10, .31, -2.4), (s * .09, .25, -4.9)], .017, 'steel', 6)
    k.cyl(.17, .20, 0, .04, -5.08, 'x', 'steel', 22, b=.02); [k.cyl(.20, .02, q, .04, -5.08, 'x', n=22, b=.006) for q in (-.11, .11)]; k.box(.34, .10, .34, 0, .26, -4.70, b=.02); k.cyl(.09, .28, 0, .29, -2.4, 'x', 'steel', 16); [k.box(.44, .012, .26, 0, .234, z, 'paint', .003) for z in (-1.55,)]
    k.ram((0, -.42, -.25), (0, -.26, -1.75), .095, .6); k.M = bm
    k.rod([(X, 2.32, -3.50), (X, 2.02, -3.52)], .022, 'steel', 6); k.box(.20, .26, .24, X, 1.94, -3.50, 'orange', .04); k.cyl(.10, .24, X, 1.96, -3.50, 'x', 'steel', 16); k.rod([(X, 1.82, -3.5), (X, 1.70, -3.44), (X, 1.66, -3.54), (X, 1.74, -3.62)], .04, 'dark', 8)  # hook in the hazard colour
    k.rod([(X - .30, 1.62, -2.55), (X, 2.24, -2.60), (X + .30, 1.62, -2.55)], .05, 'paint', 10); k.box(.54, .08, .14, X, 2.24, -2.60, 'rubber', .02)  # rest
    [k.rod([(X - .52, 1.64 + i * .05, .5), (X - .55, 1.66 + i * .05, -.6), (X - .52, 1.64 + i * .05, -1.9)], .024, 'steel', 7) for i in range(3)]; k.locker(.40, .30, .90, -1.50, 1.74, .30, -1, 2); k.locker(.40, .30, 1.0, -1.50, 1.76, -.98, -1, 2)
    # ---- dozer blade: curved plate, cutting edge, ribs, arms and rams
    b = k.at(0, 1.04, 4.02, -.16); pr = [(-.52 + i * .13, .10 * math.cos((i / 8 - .45) * PI) * -1 + .10) for i in range(9)]; k.prism([(yy, z) for yy, z in pr] + [(yy, z - .05) for yy, z in reversed(pr)], -1.78, 1.78, 'blade', b=.01)
    k.box(3.60, .15, .06, 0, -.55, .16, 'steel', .012); k.bolts([(-1.65 + i * .30, -.50, .20) for i in range(12)], .026, .03, 'z', 'steel'); k.box(3.60, .09, .12, 0, .56, .04, 'blade', b=.02); [k.box(.05, 1.05, .26, x, 0, .02, 'blade', b=.015) for x in (-1.79, 1.79)]; [k.box(.05, .98, .16, x, 0, -.10, 'blade', b=.012) for x in (-1.35, -.9, -.45, 0, .45, .9, 1.35)]; k.box(3.4, .12, .12, 0, -.18, -.12, 'blade', b=.02)
    [k.box(.26, .11, .022, x, .44 - i * .11, .115, 'red' if i % 2 else 'white', .003) for i in range(4) for x in (-1.63, 1.63)]; k.M = b
    for s in (-1, 1): k.box(.20, .28, 1.45, s * .98, .80, 3.32, b=.03, rx=-.20); k.cyl(.13, .28, s * .98, .70, 2.70, 'x', n=20, b=.02); k.ram((s * .62, 1.20, 2.98), (s * .62, 1.12, 3.84), .075, .55); k.lamp(s * 1.42, 1.44, 3.18, .085); k.box(.10, .18, .14, s * .36, 1.02, 3.44, b=.02); k.rod([(s * .36, .96, 3.46), (s * .36, .90, 3.60), (s * .36, 1.04, 3.62)], .034, 'dark', 8)
    k.box(.64, .36, .22, 0, 1.20, 3.28, b=.03); [k.cyl(.05, .46, 0, yy, 3.42, 'x', 'steel', 12) for yy in (1.12, 1.28)]; [k.cyl(.05, .22, x, 1.20, 3.41, mt='steel', n=12) for x in (-.2, .2)]  # rollers of the main winch
    # ---- spare engine in its cradle on the back
    ex, ez, ey = .28, -2.62, 1.70; k.box(1.7, .06, .08, ex, ey, ez + .82, b=.012); k.box(1.7, .06, .08, ex, ey, ez - .82, b=.012); [k.box(.08, .08, 1.75, ex + q, ey + .02, ez, b=.012) for q in (-.60, .60)]
    k.box(.62, .44, 1.20, ex, ey + .28, ez + .12, 'engine', .05); k.box(.36, .12, 1.10, ex, ey + .56, ez + .12, 'engine', .03)
    for s in (-1, 1):
        for i in range(5): m = k.at(ex + s * .36, ey + .50, ez + .56 - i * .225, 0, 0, -s * .62); k.box(.24, .24, .19, 0, 0, 0, 'engine', .025); k.box(.20, .05, .16, 0, .13, 0, 'steel', .018); k.cyl(.022, .04, 0, .165, 0, mt='dark', n=8); k.M = m; k.rod([(ex + s * .44, ey + .38, ez + .56 - i * .225), (ex + s * .58, ey + .26, ez + .56 - i * .225)], .038, 'rust', 8)
        k.cyl(.065, 1.20, ex + s * .60, ey + .24, ez + .11, 'z', 'rust', 14); k.cyl(.17, .46, ex + s * .52, ey + .52, ez - .74, 'x', 'engine', 22, b=.03)
        c = ex + s * .40; k.ring([(.37, 0), (.37, .14), (.31, .14), (.31, 0)], c, ey + .72, ez - .62, 'engine', 30, 'y'); k.cyl(.30, .02, c, ey + .74, ez - .62, mt='dark', n=26, b=0); [k.box(.25, .025, .10, c + math.cos(q) * .16, ey + .80, ez - .62 + math.sin(q) * .16, 'steel', .005, ry=-q) for q in [i * PI / 5 for i in range(10)]]; k.cyl(.08, .10, c, ey + .81, ez - .62, mt='engine', n=16, b=.02)
    k.box(1.50, .52, .56, ex, ey + .42, ez - .62, 'engine', .04); [k.cyl(.075, .9, ex + q, ey + .68, ez + .12, 'z', 'steel', 14, b=.02) for q in (-.09, .09)]; [k.rod([(ex, ey + .70, ez + .52 - i * .225), (ex + s * .30, ey + .62, ez + .52 - i * .225)], .024, 'steel', 7) for i in range(5) for s in (-1, 1)]; k.hose((ex - .3, ey + .66, ez + .66), (ex + .34, ey + .60, ez + .70), -.10, .04); k.cyl(.10, .30, ex, ey + .34, ez + .82, 'z', 'steel', 16)
    [k.rod([(ex + s * .84, 1.68, ez + z), (ex + s * .30, ey + .60, ez + z * .7)], .014, 'steel', 5) for s in (-1, 1) for z in (-.8, .8)]
    [k.jerry(1.10 - i * .20, 1.70, -3.52, 0) for i in range(4)]; k.tarp(1.2, .12, -.10, 1.80, -3.60, n=2)
    # the gunner's weapon turns by itself
    k.part = 'tur'; m = k.at(1.02, 2.62, .22); k.ring([(.36, 0), (.36, .05), (.30, .05), (.30, 0)], 0, 0, 0, 'dark', 30, 'y'); k.box(.10, .20, .12, 0, .12, .34, b=.02); mg(k, 0, .32, .42, .9); [k.box(.26, .30, .02, q * .21, .30, .58, b=.008, ry=q * .3) for q in (-1, 1)]; k.M = m; k.part = 'hull'

# ---------------------------------------------------------------- the two guns of the howitzer pit, both made to turn all the way round: M102 and D-30
def tyre(k, x, y, z, r, w):
    k.ring([(r * .58, -w * .45), (r * .9, -w * .5), (r, -w * .3), (r, w * .3), (r * .9, w * .5), (r * .58, w * .45)], x, y, z, 'rubber', 30); k.ring([(r * .6, -w * .3), (r * .6, w * .3), (r * .45, w * .1), (r * .2, w * .2), (r * .2, -w * .2), (r * .45, -w * .1)], x, y, z, 'paint', 26); [k.cyl(.02, w * .5, x, y + math.cos(a) * r * .34, z + math.sin(a) * r * .34, 'x', 'steel', 6, b=0) for a in [i * PI / 3 for i in range(6)]]
def handwheel(k, x, y, z, r=.13): k.ring([(r, -.012), (r, .012), (r - .025, .012), (r - .025, -.012)], x, y, z, 'steel', 20); [k.box(.015, .018, r * 1.9, x, y, z, 'steel', .003, rx=a) for a in (0, PI / 2)]; k.rod([(x, y, z), (x - math.copysign(.16, x), y, z)], .02, 'dark', 8)
def pit0(k):
    k.cyl(.80, .07, 0, .20, 0, n=40, b=.02); k.cyl(.62, .08, 0, .27, 0, mt='dark', n=36); [k.box(.10, .06, .30, math.sin(a) * .88, .20, math.cos(a) * .88, b=.015, ry=a) for a in [i * PI / 4 for i in range(8)]]; [k.cyl(.035, .22, math.sin(a) * .98, .24, math.cos(a) * .98, mt='steel', n=10) for a in [i * PI / 4 for i in range(8)]]
    k.part = 'tur'; k.cyl(.50, .14, 0, .38, 0, n=36, b=.03)
    for s in (-1, 1):  # bowed box trail, wheels swung up beside it
        P = [(.42, .74, .34), (.62, .78, .36), (.92, .20, .36), (1.02, -.45, .34), (.90, -1.20, .30), (.56, -2.05, .24), (.34, -2.42, .20), (.24, -2.36, .20), (.42, -1.90, .24), (.68, -1.15, .30), (.76, -.45, .34), (.66, .15, .36)]; k.prism([(y, z) for y, z, w in P], s * .22, s * .37, b=.018)
        [k.box(.012, .05, .34, s * .378, y, z, b=.004, rx=a) for y, z, a in ((.83, .10, -.25), (.86, -.85, .16), (.66, -1.55, .42))]; k.rod([(s * .34, .55, .50), (s * .70, .84, .34)], .055, 'paint', 12); tyre(k, s * .86, .86, .30, .40, .24)
    k.box(.60, .06, .50, 0, .52, -2.02, b=.015, rx=.42); k.cyl(.22, .34, 0, .40, -2.50, 'x', 'rubber', 24, b=.05); k.cyl(.12, .40, 0, .40, -2.50, 'x', 'steel', 16); k.rod([(-.26, .46, -2.30), (-.30, .74, -2.62), (.30, .74, -2.62), (.26, .46, -2.30)], .025, 'paint', 8); k.box(.50, .05, .40, 0, .92, -1.0, b=.012, rx=.18)
    g = k.at(0, 1.16, -.10, -.20); k.box(.30, .16, 2.1, 0, -.16, .25, b=.025); [k.box(.05, .26, .36, s * .19, -.04, -.10, b=.015) for s in (-1, 1)]; k.cyl(.095, 1.9, 0, -.20, .55, 'z', n=18, b=.02); k.cyl(.07, .30, 0, -.20, 1.62, 'z', 'steel', 14)
    k.box(.34, .34, .40, 0, 0, -1.02, 'steel', .03); k.box(.20, .10, .20, .16, .06, -1.06, 'dark', .02); k.cyl(.155, .95, 0, 0, -.45, 'z', n=26, r2=.135, b=.015); k.cyl(.12, 2.6, 0, 0, 1.25, 'z', n=26, r2=.086, b=.01); [k.cyl(q, .06, 0, 0, z, 'z', n=26, b=.01) for q, z in ((.15, .30), (.13, 1.10))]; k.ring([(.086, 0), (.112, .04), (.112, .20), (.09, .22), (.062, .22), (.062, 0)], 0, 0, 2.48, 'paint', 24, 'z'); k.cyl(.06, .02, 0, 0, 2.60, 'z', 'dark', 16, b=0)
    k.box(.12, .22, .16, .36, .12, -.42, 'dark', .025); k.cyl(.04, .30, .36, .30, -.42, mt='dark', n=12); k.cyl(.035, .10, .36, .44, -.38, 'z', 'glass', 12); k.M = g; handwheel(k, .52, .98, -.62); handwheel(k, -.52, .98, -.62); [k.rod([(s * .26, .62, .56), (s * .24, 1.05, .62)], .045, 'steel', 10) for s in (-1, 1)]; [k.box(.26, .05, .26, s * .60, .70, -1.05, 'canvas', .02) for s in (-1, 1)]; [k.rod([(s * .60, .68, -1.05), (s * .32, .66, -.95)], .022, 'paint', 7) for s in (-1, 1)]; k.part = 'hull'
def pit1(k):
    k.cyl(.62, .08, 0, .20, 0, n=36, b=.025); k.cyl(.40, .22, 0, .34, 0, n=30, b=.03)
    for a in (PI / 3, PI, -PI / 3):  # three legs on the ground, staked down
        m = k.at(0, .40, 0, 0, a); k.prism([(-.12, .30), (.14, .34), (.10, 1.40), (-.04, 2.46), (-.18, 2.46), (-.12, 1.40)], -.115, .115, b=.02); [k.box(.25, .03, .06, 0, .13 - z * .035, z, 'dark', .006) for z in (.7, 1.2, 1.7)]; k.box(.52, .30, .05, 0, -.12, 2.44, 'steel', .015); k.box(.44, .05, .30, 0, -.20, 2.30, b=.015); [k.cyl(.035, .42, q, -.02, 2.34, mt='steel', n=10) for q in (-.17, .17)]; k.rod([(-.13, .04, 2.0), (-.19, .16, 2.0), (-.19, .16, 1.75), (-.13, .08, 1.75)], .018, 'paint', 7); k.M = m
    k.part = 'tur'; k.cyl(.46, .16, 0, .52, 0, n=34, b=.03)
    for s in (-1, 1): k.prism([(.56, .42), (1.05, .36), (1.34, .10), (1.34, -.22), (.86, -.52), (.56, -.44)], s * .24, s * .32, b=.02); tyre(k, s * .92, 1.02, -.06, .43, .26); k.rod([(s * .30, .72, .0), (s * .80, 1.02, -.06)], .06, 'paint', 12); k.box(.50, .74, .03, s * .56, 1.28, .52, b=.012, rx=-.22, ry=s * .16); k.box(.36, .05, .035, s * .54, 1.10, .57, b=.01, rx=-.22, ry=s * .16); k.bolts([(s * (.38 + i * .12), 1.52, .50) for i in range(4)], .016, .03, 'z', 'steel')
    g = k.at(0, 1.26, -.05, -.20); k.box(.32, .20, 2.0, 0, -.12, .05, b=.03); k.box(.38, .40, .44, 0, 0, -1.10, 'steel', .035); k.box(.10, .24, .14, .20, .10, -1.10, 'dark', .02); k.cyl(.165, 1.0, 0, 0, -.42, 'z', n=26, r2=.145, b=.015); k.cyl(.13, 2.7, 0, 0, 1.40, 'z', n=26, r2=.095, b=.01)
    for y, x, q in ((.29, -.10, .095), (.29, .10, .095)): k.cyl(q, 2.0, x, y, .30, 'z', n=18, b=.025); k.cyl(q * .6, .34, x, y, 1.44, 'z', 'steel', 14)
    k.box(.44, .10, .12, 0, .24, 1.18, b=.02); k.box(.44, .30, .10, 0, .16, -.62, b=.02); k.box(.44, .10, .12, 0, .24, .30, b=.02)
    k.cyl(.10, .16, 0, 0, 2.78, 'z', n=24, r2=.15, b=.01); [k.cyl(.155, .05, 0, 0, 2.90 + i * .105, 'z', n=24, b=.01) for i in range(5)]; k.cyl(.10, .50, 0, 0, 3.10, 'z', 'dark', 18); k.cyl(.165, .07, 0, 0, 3.42, 'z', n=24, b=.012); k.cyl(.065, .02, 0, 0, 3.462, 'z', 'dark', 16, b=0)
    k.box(.13, .24, .18, .40, .10, -.36, 'dark', .025); k.cyl(.04, .30, .40, .30, -.36, mt='dark', n=12); k.cyl(.035, .10, .40, .44, -.32, 'z', 'glass', 12); k.M = g; handwheel(k, .50, 1.05, -.42); handwheel(k, -.50, 1.05, -.42); k.box(.26, .05, .26, .58, .74, -.86, 'canvas', .02); k.rod([(.58, .72, -.86), (.30, .66, -.40)], .022, 'paint', 7); k.part = 'hull'

# ---------------------------------------------------------------- civilian cars of the late seventies. Their paint is given its colour in the game (src/render/dressing.js)
def car(k, L, W, wb, hood, cowl, roof, tail, deck, H, r=.34, wagon=False, van=False, belt=.90):
    # L length, W width, wb front and rear axle, hood height, cowl/roof/tail: where along z the glass starts and ends, deck height behind it, H height of the roof
    w = W / 2; F, B = L / 2, -L / 2; zf, zr = wb; arch = r + .075
    def arc(z): return [(r + math.sin(a) * arch, z + math.cos(a) * arch, w) for a in [PI * i / 10 for i in range(11)]]
    P = [(.24, F - .16, w - .08), (.42, F, w - .05), (hood - .10, F, w - .04), (hood, F - .10, w - .06), (belt, cowl + .02, w - .05), (belt + .02, tail, w - .05), (deck, tail - .10 if not (wagon or van) else B + .06, w - .06), (deck - .12, B, w - .05), (.44, B, w - .05), (.26, B + .14, w - .08)]
    P += [(.22, zr - arch, w - .02)] + arc(zr)[::-1] + [(.20, zr + arch + .02, w - .01), (.20, zf - arch - .02, w - .01)] + arc(zf)[::-1] + [(.22, zf + arch, w - .02)]
    k.loft(P, b=.022); k.box(W * .80, .10, L * .86, 0, .27, 0, 'dark', .02)
    for s in (-1, 1):
        for z in (zf, zr):
            tyre(k, s * (w - .13), r, z, r, .20); k.ring([(r * .60, -.02), (r * .60, .035), (r * .50, .05), (r * .22, .062), (r * .05, .066), (r * .05, -.02)], s * (w - .035) - (0 if s > 0 else .066), r, z, 'steel', 24) if s > 0 else k.ring([(r * .60, .02), (r * .60, -.035), (r * .50, -.05), (r * .22, -.062), (r * .05, -.066), (r * .05, .02)], s * (w - .035), r, z, 'steel', 24)
            k.rod([(s * (w + .002), r + math.sin(a) * (arch + .012), z + math.cos(a) * (arch + .012)) for a in [PI * i / 10 for i in range(11)]], .016, 'steel' if not van else 'paint', 6)
        k.box(.018, .03, zf - zr - 2 * arch - .10, s * (w - .012), .44, (zf + zr) / 2, 'steel', .005); k.box(.016, .045, zf - zr - 2 * arch - .06, s * (w - .022), .60, (zf + zr) / 2, 'dark', .005)
    # glass house: dark panes under a painted roof, held by pillars
    t = w * .80; zb = tail if not (wagon or van) else B + .10; rb = roof[1]; q = w - .10
    k.loft([(belt - .02, cowl, q), (H - .04, roof[0], t - .02), (H - .04, rb, t - .02), (belt - .02, zb, q)], mt='glass', b=.015)
    k.loft([(H - .055, roof[0] + .05, t - .005), (H - .005, roof[0] - .04, t - .04), (H + .012, (roof[0] + rb) / 2, t - .06), (H - .005, rb + .04, t - .04), (H - .055, rb - .05, t - .005)], b=.018)
    def pil(z0, z1, wd, mt='paint'):
        for s in (-1, 1): a, b_ = Vector((s * (q + .004), belt - .02, z0)), Vector((s * (t - .008), H - .045, z1)); d = b_ - a; m = k.M.copy(); k.M = m @ Matrix.Translation((a + b_) / 2) @ d.to_track_quat('Y', 'X').to_matrix().to_4x4(); k.box(.035, d.length, wd, mt=mt, b=.008); k.M = m
    pil(cowl - .02, roof[0], .06); pil(zb + (.13 if not (wagon or van) else .07), rb + (.10 if not (wagon or van) else .02), .20 if not (wagon or van) else .10); mid = (cowl + zb) / 2 - (.10 if not van else -.55); pil(mid, mid + .02, .07)
    if wagon and L > 5: pil(-1.42, -1.38, .10)
    for s in (-1, 1):  # door seams, handles, mirrors, bright strip under the windows
        for z in ([mid, cowl - .12] + ([zr + arch + .16] if not van else [])): k.box(.012, belt - .30, .016, s * (w - .034), (belt + .28) / 2, z, 'dark', .002)
        for z in ([mid + .16] + ([zr + arch + .32] if not van else [])): k.box(.03, .028, .14, s * (w - .028), belt - .13, z, 'steel', .008)
        k.box(.02, .022, cowl - zb, s * (q + .035), belt + .012, (cowl + zb) / 2, 'steel', .006); k.box(.15, .10, .07, s * (w + .03), belt + .07, cowl - .30, 'paint', .025); k.box(.11, .07, .012, s * (w + .03), belt + .07, cowl - .34, 'glass', .003)
    # front: grille, lamps, bumper with rubber, number plate, wipers, creases of the bonnet
    g = (hood + .40) / 2 + .03; k.box(W * .46, hood - .52, .03, 0, g, F + .004, 'dark', .006); [k.box(W * .46, .012, .02, 0, g - (hood - .56) / 2 + i * (hood - .56) / 4, F + .022, 'steel', .003) for i in range(5)]; [k.box(.014, hood - .52, .02, x * W * .23, g, F + .022, 'steel', .003) for x in (-1, -.33, .33, 1)]
    for s in (-1, 1): k.box(W * .20, .15, .03, s * (w - .24), g + .02, F + .006, 'steel', .01); [k.box(W * .083, .11, .02, s * (w - .24 + x * W * .048), g + .02, F + .022, 'white', .012) for x in (-1, 1)]; k.box(.05, .10, .06, s * (w - .075), g, F - .02, 'orange', .012)
    for z, e in ((F + .06, 1), (B - .06, -1)):
        k.box(W * .98, .13, .11, 0, .46, z, 'steel', .03); k.box(W * .96, .035, .03, 0, .46, z + e * .055, 'dark', .008); [k.box(.10, .13, .30, s * (w - .055), .46, z - e * .15, 'steel', .03) for s in (-1, 1)]; k.box(.32, .11, .012, 0, .44, z + e * .078, 'white', .004)
    [k.box(.016, .012, abs(F - cowl) * .82, s * w * .52, (hood + belt) / 2 + .012, (F + cowl) / 2, 'paint', .004, rx=math.atan2(belt - hood, F - .1 - cowl)) for s in (-1, 1)] if not van else None; k.box(W * .74, .02, .10, 0, belt + .004, cowl + .10, 'dark', .005); [k.rod([(x, belt + .03, cowl + .05), (x + .42, belt + .12, cowl - .06)], .010, 'dark', 5) for x in (-.50, .06)]
    # back: lamps, seam of the lid
    for s in (-1, 1): hb = wagon and L < 5; k.box(.30 if not (wagon or van) else .12, .13 if not (wagon or van) else .16 if hb else .26, .03, s * (w - (.24 if not (wagon or van) else .12)), deck - .20 if not (wagon or van) else .62 if hb else .70, B - .004, 'red', .01); k.box(.08, .10, .035, s * (w - (.44 if not (wagon or van) else .12)), deck - .20 if not (wagon or van) else .54, B - .005, 'white', .01) if not hb else None
    if not (wagon or van): k.box(W * .80, .008, .014, 0, deck + .012, tail - .16, 'dark', .002); [k.box(.014, .008, abs(tail - B) - .3, s * W * .40, (deck + belt) / 2 + .008, (tail + B) / 2, 'dark', .002, rx=math.atan2(deck - belt, -(tail - B)) * -1) for s in (-1, 1)]
    k.rod([(-w + .12, hood, F - .75), (-w + .10, hood + .85, F - .95)], .008, 'dark', 5); k.cyl(.03, .22, w * .5, .25, B - .02, 'z', 'rust', 10)
def auto0(k): car(k, 5.25, 1.94, (1.62, -1.32), .80, .92, (.18, -.82), -1.38, .84, 1.40)
def auto1(k):
    car(k, 5.30, 1.94, (1.62, -1.36), .80, .92, (.18, -2.38), -2.55, .90, 1.44, wagon=True); [k.box(.03, .03, 1.75, s * .56, 1.51, -1.30, 'steel', .008) for s in (-1, 1)]; [k.box(1.12, .025, .04, 0, 1.51, z, 'steel', .008) for z in (-.50, -1.05, -1.60, -2.12)]
    k.box(.62, .20, .80, -.18, 1.62, -1.70, 'canvas', .05); k.box(.42, .16, .60, .32, 1.60, -1.10, 'wood', .02); [k.box(.012, .26, 2.6, s * .955, .72, .1, 'wood', .004) for s in (-1, 1)]
def auto2(k):
    car(k, 5.10, 2.02, (1.55, -1.45), 1.02, 1.72, (1.22, .25), .10, 1.10, 2.02, r=.37, van=True, belt=1.12)
    k.loft([(1.06, .32, .96), (1.90, .28, .90), (2.06, .20, .82), (2.06, -2.44, .82), (1.90, -2.53, .90), (1.06, -2.54, .96)], b=.03); [k.box(1.52, .02, .03, 0, 2.075, -.15 - i * .42, 'paint', .006) for i in range(6)]
    for s in (-1, 1): [k.box(.012, .86, .02, s * .945, 1.50, z, 'dark', .002, rz=s * .07) for z in (.12, -1.05)]; k.box(.02, .03, 2.2, s * .965, 1.16, -1.25, 'dark', .005); k.box(.52, .38, .02, s * .40, 1.62, -2.535, 'glass', .02)
    k.box(.014, 1.45, .02, 0, 1.25, -2.55, 'dark', .002); k.ring([(.20, 0), (.20, .10), (.14, .12), (.14, 0)], 0, 2.06, -1.40, 'steel', 20, 'y'); [k.box(.03, .03, 2.3, s * .70, 2.16, -1.15, 'dark', .006) for s in (-1, 1)]; [k.box(1.46, .03, .04, 0, 2.16, z, 'dark', .006) for z in (-.15, -1.15, -2.1)]; [k.box(.09, .03, 2.9, .30 + q, 2.20, -.95, 'wood', .008) for q in (-.12, 0, .12)]
def auto3(k): car(k, 3.95, 1.62, (1.22, -1.22), .76, .72, (.18, -.98), -1.72, .84, 1.41, r=.29, wagon=True)

def write(name, k, tris):  # one raw file per part and material, corners kept apart so that hard edges stay hard
    d = f'{OUT}/{name}'; os.makedirs(d, exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d)]; J = dict(name=name, tris=tris, res=1024, scan=False, groups=[]); by = {}
    for o in k.o: by.setdefault((o.name.split('.')[0], o.data.materials[0].name.split('.')[0]), []).append(o)
    for n, ((part, mt), l) in enumerate(sorted(by.items())):
        P, N, C = [], [], []
        for o in l:
            me = o.data; me.calc_loop_triangles(); lt = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', lt); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); no = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', no)
            P.append(co.reshape(-1, 3)[vi[lt]]); N.append(no.reshape(-1, 3)[lt]); C.append(np.repeat(np.array([COL[mt]], np.float32) * rnd.uniform(.88, 1.12), len(lt), 0))
        P, N, C = np.concatenate(P), np.concatenate(N), np.concatenate(C); f = f'g{n}'; P.tofile(f'{d}/{f}.p'); N.tofile(f'{d}/{f}.n'); np.zeros((len(P), 2), np.float32).tofile(f'{d}/{f}.u'); np.arange(len(P), dtype=np.uint32).tofile(f'{d}/{f}.i'); C.tofile(f'{d}/{f}.c')
        J['groups'].append(dict(f=f, part=part, kind=KIND.get(mt, 6), base=None, nor=None, mr=None, fac=[1, 1, 1, 1], ro=.8, sat=1, gain=1, hasN=True, vc=True, n=len(P) // 3, mat=mt))
    json.dump(J, open(f'{d}/hi.json', 'w')); print('SPECIAL', name, {f"{g['part']}/{g['mat']}": g['n'] for g in J['groups']}, sum(g['n'] for g in J['groups']), flush=True)
for name in A[1:] or ('dana', 'tos', 'arv', 'pit0', 'pit1', 'auto0', 'auto1', 'auto2', 'auto3', *more.ALL): bpy.ops.wm.read_factory_settings(use_empty=True); k = Kit(); globals()[name](k); write(name, k, 60000)
