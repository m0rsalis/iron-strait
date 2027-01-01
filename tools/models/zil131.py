# The ZIL-131 with its cargo bed, after photographs. Bonnet, wings and cab are those of the workshop lorry in more.py.
# usage: Blender -b --factory-startup -noaudio -P zil131.py -- <outDir>    writes zil131.glb
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mkit import *; from more import lorry
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
def hull(k):
    lorry(k, (2.35, -1.135, -2.345), .56, -3.40, 3.02, (.66, 1.60, 2.50), None)
    # cab: gutter round the roof, ribs pressed into it, door seams, step
    for s in (-1, 1): k.box(.03, .04, .76, s * .99, 2.33, 1.06, b=.01); k.box(.05, .025, .60, s * .52, 2.508, 1.02, b=.01); k.box(.02, .80, .025, s * 1.045, 1.42, .72, 'dark', .003); k.box(.02, .62, .025, s * 1.045, 1.50, 1.54, 'dark', .003)
    k.box(.60, .25, .02, 0, 2.12, .655, 'glass', .006)
    # bumper: a straight heavy beam, two hooks on it
    k.box(2.46, .24, .16, 0, .93, 3.14, 'dark', .03); [k.box(.10, .14, .14, s * .62, 1.08, 3.16, 'dark', .03) for s in (-1, 1)]
    # bed: floor on cross beams; each side a tall smooth board with upright ribs and a heavy edge, two open rails above it, the same at the back and before the load
    z0, z1 = -3.44, .30; L = z1 - z0; zm = (z0 + z1) / 2; w = 1.14
    k.box(w * 2, .12, L, 0, 1.285, zm, b=.014); [k.box(2.0, .14, .09, 0, 1.16, z0 + .30 + i * .62, 'dark', .01) for i in range(6)]
    for s in (-1, 1):
        k.box(.06, .50, L, s * w, 1.56, zm, b=.014); k.box(.11, .07, L + .02, s * (w + .01), 1.82, zm, b=.018); k.box(.10, .09, L, s * (w + .01), 1.30, zm, b=.016); [k.box(.05, .10, L - .04, s * w, y, zm, b=.014) for y in (2.17,)]
        for i in range(6): k.box(.075, .50, .10, s * (w + .045), 1.55, z0 + .10 + i * (L - .20) / 5, b=.016)
        for i in (0, 2, 3, 5): k.box(.045, .46, .09, s * (w - .04), 2.02, z0 + .10 + i * (L - .20) / 5, b=.012)
        k.box(.48, .34, .03, s * 1.02, .84, -3.04, 'dark', .006)
    k.box(w * 2, .50, .06, 0, 1.56, z0, b=.014); k.box(w * 2 + .02, .07, .11, 0, 1.82, z0 - .01, b=.018); [k.box(.10, .50, .075, x, 1.55, z0 - .045, b=.016) for x in (-.95, -.32, .32, .95)]; [k.box(.05, .09, .05, s * 1.12, 1.76, z0 - .06, 'dark', .01) for s in (-1, 1)]
    k.box(w * 2, .50, .06, 0, 1.56, z1, b=.014); [k.box(w * 2, .10, .05, 0, y, z1, b=.014) for y in (1.90, 2.17)]; [k.box(.09, .90, .06, x, 1.78, z1 + .045, b=.014) for x in (-.95, -.32, .32, .95)]
    # carrier of the spare wheel, tank and box below, hook
    k.box(.70, .07, .22, .50, 1.14, .48, 'dark', .015); [k.box(.05, 1.0, .05, .50 + q * .33, 1.66, .40, 'dark', .012) for q in (-1, 1)]
    k.locker(.34, .36, .62, -1.0, .90, -.16, -1, 2); k.box(.18, .16, .16, 0, .88, -3.44, 'dark', .03)
if __name__ == '__main__': save('zil131', hull, OUT)
