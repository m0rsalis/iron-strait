# The HMMWV M1025 with its ring for a gun on the roof, measured off photographs from the side, the front and the back. Its wheels come from src/render/tyres.js, gun and gunner from models.js.
# front() is shared with the ambulance on the same chassis (more.py).
# usage: Blender -b --factory-startup -noaudio -P hmmwv.py -- <outDir>    writes hmmwv.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *
AX, R = (1.925, -1.64), .47  # axles and radius as in tyres.js
BELT, ROOF, LEAN = 1.33, 1.955, .24 / .63  # the cab draws in towards the roof
HS = math.atan2(1.37 - 1.19, 2.42 - .98); hood = lambda z: 1.37 - (z - .98) * math.tan(HS)  # the bonnet falls away to the front
BS = math.atan2(ROOF - BELT, 2.44 - 1.03); back = lambda z: ROOF + (z + 1.03) * math.tan(BS)  # and the back from the roof to the tail
half = lambda y: 1.10 - (y - BELT) * LEAN
LN = math.atan(LEAN)
def door(k, s, z, w=.84):  # crossed swages of the armoured panel, window in its frame, handle, hinges
    k.box(.035, .72, w, s * 1.117, .955, z, b=.014); q = math.atan2(.56, w - .16); L = math.hypot(.56, w - .16)
    [k.box(.05, .085, L, s * 1.140, .955, z, b=.014, rx=q * j) for j in (-1, 1)]; k.box(.03, .045, .15, s * 1.145, 1.245, z - w / 2 + .15, 'dark', .01); [k.box(.05, .09, .05, s * 1.135, y, z + w / 2 - .01, 'dark', .012) for y in (.72, 1.18)]
    m = k.at(s * (half(1.625) + .006), 1.625, z, 0, 0, s * LN); k.box(.035, .50, w - .06, 0, 0, 0, b=.014); k.box(.02, .36, w - .20, s * .014, .01, 0, 'glass', .004); k.box(.02, .37, .03, s * .018, .01, 0, b=.004); k.M = m
def front(k):  # wings, bonnet, face, windscreen and mirrors: all that lies before the doors
    arch = lambda c, a0, a1: [(R + math.sin(a0 + (a1 - a0) * i / 12) * .60, c + math.cos(a0 + (a1 - a0) * i / 12) * .60) for i in range(13)]
    for s in (-1, 1):
        k.prism([(hood(.98) - .05, .98), (.58, .98)] + arch(AX[0], PI - .18, .62) + [(.94, 2.43), (hood(2.42) - .05, 2.42)], s * .60, s * 1.09, b=.03)  # front wing
        k.rod([(s * 1.08, 1.40, .93), (s * 1.34, 1.44, 1.00), (s * 1.34, 1.70, 1.00)], .018, 'dark', 7); k.box(.19, .29, .055, s * 1.35, 1.60, 1.00, 'dark', .016); k.box(.15, .24, .01, s * 1.35, 1.60, .968, 'steel', .002)  # mirrors
    # bonnet in one piece, rounded, with the black louvre of the cooler, latches, lifting eyes
    k.loft([(hood(2.43), 2.43, .99), (hood(2.43) - .19, 2.45, .99), (.96, .97, 1.09), (hood(.97), .97, 1.09)], b=.045)
    m = k.at(0, hood(1.93), 1.93, HS); k.box(.86, .05, .56, 0, .010, 0, b=.018); k.box(.74, .03, .46, 0, .034, 0, 'dark', .004); [k.box(.75, .05, .052, 0, .050, -.171 + i * .114, b=.008, rx=.35) for i in range(4)]; k.M = m
    for s in (-1, 1):
        m = k.at(s * .74, hood(1.72), 1.72, HS); k.box(.06, .05, 1.36, 0, .012, 0, b=.018); k.M = m  # raised edge along the bonnet
        k.box(.05, .09, .10, s * 1.085, hood(1.14) - .05, 1.14, 'dark', .012); k.cyl(.03, .05, s * .90, hood(2.20) + .02, 2.20, mt='dark', n=10)
        k.box(.12, .05, .10, s * .55, hood(1.07) + .02, 1.07, 'dark', .014)
    # face: seven slots, round lamps in their wells, turn lights, bumper, guard of tubes, shackles
    k.box(.98, .22, .03, 0, 1.075, 2.452, b=.012); [k.box(.065, .165, .02, (i - 3) * .125, 1.075, 2.468, 'dark', .004) for i in range(7)]
    for s in (-1, 1):
        k.cyl(.115, .03, s * .76, 1.085, 2.455, 'z', 'dark', 22, b=.006); k.cyl(.088, .03, s * .76, 1.085, 2.472, 'z', 'steel', 20, b=.008); k.box(.13, .07, .03, s * .78, .945, 2.45, 'orange', .01); k.cyl(.045, .03, s * .93, 1.09, 2.45, 'z', 'dark', 12)
        k.rod([(s * .88, .80, 2.55), (s * .88, 1.16, 2.60), (s * .84, 1.23, 2.60), (0, 1.23, 2.60)], .027, 'dark', 8); k.rod([(s * .42, .80, 2.55), (s * .42, 1.23, 2.60)], .024, 'dark', 8); k.ring([(.075, -.018), (.075, .018), (.045, .018), (.045, -.018)], s * .62, .66, 2.59, 'dark', 16)
    k.box(2.02, .19, .09, 0, .745, 2.53, b=.02); k.box(1.30, .05, .05, 0, .99, 2.585, 'dark', .012)
    # windscreen in two panes behind a frame, wipers
    m = k.at(0, 1.605, .937, -.198); k.box(1.76, .55, .06, 0, 0, 0, b=.016); [k.box(.77, .43, .02, s * .425, .0, .026, 'glass', .004) for s in (-1, 1)]; k.box(1.80, .05, .08, 0, .275, .02, b=.016); [k.rod([(s * .62, -.20, .035), (s * .22, -.02, .035)], .012, 'dark', 6) for s in (-1, 1)]; k.M = m
def hull(k):
    front(k)
    # frame, belly, axles
    k.box(1.20, .34, 4.70, 0, .74, -.02, 'dark', .03); [k.cyl(.07, 1.70, 0, R + .04, z, 'x', 'dark', 12) or k.cyl(.15, .26, 0, R + .06, z, 'z', 'dark', 16, b=.03) for z in AX]
    for s in (-1, 1): [k.wheel(s * .955, R, z, R, .32, s) for z in AX]  # only to stand on: the game puts its own in their place
    arch = lambda c, a0, a1: [(R + math.sin(a0 + (a1 - a0) * i / 12) * .60, c + math.cos(a0 + (a1 - a0) * i / 12) * .60) for i in range(13)]
    for s in (-1, 1):
        k.prism([(BELT, -.82), (.58, -.82)] + arch(AX[1], .18, PI - .50) + [(.84, -2.45), (BELT - .02, -2.47)], s * .60, s * 1.155, b=.03)  # back wing
        k.box(.10, .05, 1.62, s * 1.10, .575, .08, 'dark', .014)  # sill
    # cab, and the back that slants from the roof to the tail, in one closed body
    k.loft([(BELT - .04, .985, half(BELT - .04)), (ROOF - .05, .865, half(ROOF - .05)), (ROOF, .80, half(ROOF)), (ROOF, -1.03, half(ROOF)), (BELT + .02, -2.44, half(BELT + .02)), (BELT - .05, -2.46, half(BELT - .05))], b=.028)
    k.box(2.20, .76, 1.84, 0, .955, .07, b=.02)
    for s in (-1, 1):
        for z in (.515, -.375): door(k, s, z)
        k.box(.03, .05, 1.78, s * (half(ROOF) + .005), ROOF - .005, -.10, b=.01)  # gutter
        # air inlet behind the door, lid of the filler, towing eyes at the back
        m = k.at(s * (half(1.52) + .008), 1.52, -1.22, 0, 0, s * LN); k.box(.03, .24, .34, 0, 0, 0, b=.01); [k.box(.02, .022, .28, s * .014, (i - 2) * .045, 0, 'dark', .003) for i in range(5)]; k.M = m
        k.box(.04, .12, .12, s * 1.15, .98, -2.475, 'red', .012); k.box(.13, .09, .04, s * .98, 1.12, -2.48, 'red', .01); k.ring([(.075, -.018), (.075, .018), (.045, .018), (.045, -.018)], s * .55, .70, -2.56, 'dark', 16)
    # roof: long swages, the ring with its rollers round the open hatch, its lid laid back
    for x in (-.70, -.56, .56, .70): k.box(.055, .035, 1.62, x, ROOF + .008, -.12, b=.014)
    k.ring([(.52, -.03), (.52, .05), (.47, .075), (.40, .075), (.40, -.03)], 0, ROOF + .02, -.20, n=40, ax='y'); k.cyl(.40, .02, 0, ROOF + .006, -.20, mt='dark', n=34, b=0); [k.box(.07, .06, .06, math.sin(a) * .49, ROOF + .085, -.20 + math.cos(a) * .49, 'dark', .012, ry=a) for a in [i * PI / 4 + .4 for i in range(8)]]
    m = k.at(0, ROOF + .035, -.86); k.box(.86, .045, .27, 0, 0, 0, b=.02); [k.box(.05, .03, .22, x, .03, 0, b=.01) for x in (-.24, .24)]; [k.box(.10, .06, .06, x, .02, .15, 'dark', .014) for x in (-.28, .28)]; k.M = m
    # lid over the slanting back with swages, hinges, struts; a rolled net and two packs strapped on
    m = k.at(0, back(-1.72), -1.72, -BS); k.box(1.56, .045, 1.30, 0, .012, 0, b=.02); [k.box(.06, .035, 1.14, x, .045, 0, b=.014) for x in (-.66, .66)]; [k.box(.14, .05, .08, x, .035, .62, 'dark', .014) for x in (-.5, 0, .5)]; [k.box(.10, .06, .05, x, .04, -.62, 'dark', .012) for x in (-.4, .4)]
    k.tarp(1.24, .105, 0, .13, -.52, n=4, mt='pack'); k.M = m
    # tail: gate with two swages, bumpers, hook, can, lamps
    k.box(1.52, .42, .05, 0, 1.07, -2.475, b=.016); [k.box(1.34, .04, .03, 0, y, -2.505, b=.01) for y in (.97, 1.17)]; [k.box(.34, .15, .12, s * .80, .76, -2.53, 'dark', .02) for s in (-1, 1)]; k.box(.22, .16, .14, 0, .74, -2.53, 'dark', .02); k.cyl(.05, .16, 0, .74, -2.63, 'z', 'dark', 12)
    k.jerry(-.46, .90, -2.63, PI / 2); k.box(.40, .36, .20, .36, 1.14, -2.60, 'roll', .06); k.box(.28, .18, .10, .36, 1.07, -2.73, 'roll', .04); [k.box(.03, .37, .21, .36 + q, 1.14, -2.605, 'dark', .006) for q in (-.1, .1)]
    k.rod([(-1.02, .56, -.60), (-1.06, .50, -.92)], .045, 'rust', 10)
if __name__ == '__main__': OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True); save('hmmwv', lambda k: hull(k), OUT)
