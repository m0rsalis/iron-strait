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
    # bumper: thick, with the bar of the winch before it
    k.box(2.30, .10, .14, 0, .98, 3.16, b=.03); [k.box(.10, .16, .16, s * .62, .86, 3.30, 'dark', .03) for s in (-1, 1)]; k.box(.14, .14, .30, 0, .84, 3.37, 'dark', .03)
    # bed: floor on cross beams, four boards a side with gaps between them, posts outside, tailgate of the same boards
    z0, z1 = -3.44, .30; L = z1 - z0; zm = (z0 + z1) / 2; w = 1.14
    k.box(w * 2, .12, L, 0, 1.285, zm, b=.014); [k.box(2.0, .14, .09, 0, 1.16, z0 + .30 + i * .62, 'dark', .01) for i in range(6)]
    for s in (-1, 1):
        k.box(.08, .16, L, s * (w + .01), 1.33, zm, b=.016); [k.box(.05, .125, L - .06, s * w, 1.50 + i * .18, zm, b=.012) for i in range(4)]
        for i in range(5): k.box(.07, .86, .10, s * (w + .035), 1.68, z0 + .12 + i * (L - .24) / 4, b=.012); k.box(.04, .07, .14, s * (w + .06), 1.33, z0 + .12 + i * (L - .24) / 4, 'dark', .012)
        k.box(.48, .34, .03, s * 1.02, .84, -3.04, 'dark', .006)
    [k.box(w * 2, .125, .05, 0, 1.50 + i * .18, z0 - .01, b=.012) for i in range(3)]; [k.box(.09, .56, .06, x, 1.62, z0 - .04, b=.012) for x in (-.95, -.32, .32, .95)]; [k.box(.05, .07, .05, s * 1.12, 1.84, z0 - .03, 'dark', .01) for s in (-1, 1)]
    [k.box(w * 2, .125, .05, 0, 1.50 + i * .18, z1, b=.012) for i in range(5)]; [k.box(.08, 1.0, .06, x, 1.80, z1 + .04, b=.012) for x in (-.95, -.32, .32, .95)]
    # carrier of the spare wheel, tank and box below, hook
    k.box(.70, .07, .22, .50, 1.14, .48, 'dark', .015); [k.box(.05, 1.0, .05, .50 + q * .33, 1.66, .40, 'dark', .012) for q in (-1, 1)]
    k.locker(.34, .36, .62, -1.0, .90, -.16, -1, 2); k.box(.18, .16, .16, 0, .88, -3.44, 'dark', .03)
if __name__ == '__main__': save('zil131', hull, OUT)
