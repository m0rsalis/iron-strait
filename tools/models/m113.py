# The M113 carrier and the M901 with its raised launcher, built from measurements because no free model of either is any good.
# usage: Blender -b --factory-startup -noaudio -P m113.py -- <outDir>    writes m113.glb and m901.glb; recipes.mjs treats them like any other source
import bpy, sys, math, os
from mathutils import Matrix, Vector
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True); PI = math.pi
COL = dict(paint=(.16,.18,.10), track=(.07,.065,.06), rubber=(.02,.02,.022), glass=(.02,.03,.035), dark=(.035,.035,.035), canvas=(.20,.18,.11), wood=(.24,.15,.07), white=(.55,.55,.5), red=(.35,.03,.02), brass=(.35,.24,.07))
class Kit:  # game axes: x left, y up, z forward; Blender gets (x, -z, y)
    def __init__(s): s.o = []; s.M = Matrix(); s.part = 'hull'; s.mats = {}
    def mat(s, n):
        if n not in s.mats: m = s.mats[n] = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*COL[n], 1); b.inputs['Roughness'].default_value = .75
        return s.mats[n]
    def add(s, V, F, mt='paint', bev=0, seg=2, smooth=True, cap=.6):
        me = bpy.data.meshes.new('m'); me.from_pydata([s.M @ Vector(v) for v in V], [], F); me.update(); me.materials.append(s.mat(mt)); o = bpy.data.objects.new(s.part, me); bpy.context.scene.collection.objects.link(o); s.o.append(o)
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces)
        if bev: bmesh.ops.bevel(b, geom=[e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > cap], offset=bev, segments=seg, affect='EDGES', profile=.6, clamp_overlap=True)
        b.to_mesh(me); b.free()
        if smooth: me.shade_smooth_by_angle(angle=.65) if hasattr(me, 'shade_smooth_by_angle') else None
        return o
    def at(s, x, y, z, rx=0, ry=0, rz=0): m = s.M.copy(); s.M = m @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z'); return m
    def box(s, w, h, d, x=0, y=0, z=0, mt='paint', b=.012, rx=0, ry=0, rz=0, taper=(1, 1)):
        m = s.at(x, y, z, rx, ry, rz); a, c = taper; V = [(sx * w / 2 * (a if sy > 0 else 1), sy * h / 2, sz * d / 2 * (c if sy > 0 else 1)) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        s.add(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mt, min(b, min(w, h, d) * .3)); s.M = m
    def cyl(s, r, l, x=0, y=0, z=0, ax='y', mt='paint', n=20, r2=None, b=.006, rx=0, ry=0, rz=0):
        m = s.at(x, y, z, rx, ry, rz); r2 = r if r2 is None else r2; f = {'y': lambda a, b_, c: (a, b_, c), 'x': lambda a, b_, c: (b_, a, c), 'z': lambda a, b_, c: (a, c, b_)}[ax]
        V = [f(math.cos(i / n * 2 * PI) * q, h, math.sin(i / n * 2 * PI) * q) for q, h in ((r, -l / 2), (r2, l / 2)) for i in range(n)]; F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))]
        s.add(V, F, mt, min(b, l * .3, max(min(r, r2), .004) * .4), cap=.9); s.M = m
    def ring(s, prof, x=0, y=0, z=0, mt='paint', n=28, ax='x'):  # turned part: prof = [(radius, along)...]
        m = s.at(x, y, z); f = {'x': lambda a, h, c: (h, a, c), 'y': lambda a, h, c: (a, h, c), 'z': lambda a, h, c: (a, c, h)}[ax]; k = len(prof); V = [f(math.cos(i / n * 2 * PI) * r, h, math.sin(i / n * 2 * PI) * r) for i in range(n) for r, h in prof]; F = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)]; s.add(V, F, mt); s.M = m
    def prism(s, P, x0, x1, mt='paint', b=.015): n = len(P); s.add([(x, y, z) for x in (x0, x1) for y, z in P], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mt, b)
    def rod(s, pts, r, mt='dark', n=8):
        for a, b in zip(pts, pts[1:]): a, b = Vector(a), Vector(b); d = b - a; m = s.M.copy(); s.M = m @ Matrix.Translation((a + b) / 2) @ d.to_track_quat('Y', 'X').to_matrix().to_4x4(); s.cyl(r, d.length + r, 0, 0, 0, 'y', mt, n, b=0); s.M = m
    def bolts(s, pts, r=.016, h=.012, ax='y', mt='paint'): [s.cyl(r, h, *p, ax, mt, 6, b=0) for p in pts]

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
    # trim vane folded on the glacis
    a = math.atan2(1.83 - 1.12, 2.40 - 1.50); m = k.at(0, 1.40, 2.12, a); k.box(1.50, .035, .86, 0, .055, -.05, b=.012); [k.box(.05, .035, .82, x, .085, -.05, b=.01) for x in (-.66, -.22, .22, .66)]; [k.box(1.46, .035, .05, 0, .083, z, b=.01) for z in (-.44, .34)]; [k.cyl(.02, .16, x, .06, .40, 'x', 'dark', 8) for x in (-.6, .6)]; k.box(.36, .012, .17, .42, .11, -.12, 'white', .002); k.M = m
    # roof: engine grilles right front, driver's hatch left front, ventilator, large rear hatch
    k.box(.80, .035, .56, -.52, 1.845, 1.16, b=.012); [k.box(.70, .03, .018, -.52, 1.872, .93 + i * .036, 'dark', .003) for i in range(13)]; k.box(.62, .035, .40, -.55, 1.845, .62, b=.012); [k.box(.018, .03, .34, -.80 + i * .042, 1.872, .62, 'dark', .003) for i in range(13)]; k.box(.14, .12, .22, -1.10, 1.88, .80, 'dark', .03)
    k.cyl(.30, .05, .70, 1.85, 1.02, n=30, b=.015); k.cyl(.27, .05, .70, 1.89, 1.02, n=30, b=.02); k.box(.10, .06, .12, .70, 1.88, .70, b=.015); [k.box(.15, .085, .09, .70 + math.sin(q) * .36, 1.875, 1.02 + math.cos(q) * .36, 'paint', .015, ry=q) or k.box(.12, .045, .012, .70 + math.sin(q) * .408, 1.88, 1.02 + math.cos(q) * .408, 'glass', .002, ry=q) for q in (-1.05, -.35, .35, 1.05)]; k.box(.05, .04, .16, .70, 1.93, 1.10, 'dark', .012)
    k.box(1.36, .035, 1.16, 0, 1.85, -1.48, b=.012); k.box(1.26, .035, 1.06, 0, 1.88, -1.48, b=.02); [k.box(.05, .02, .98, x, 1.905, -1.48, b=.006) for x in (-.4, 0, .4)]; [k.box(.12, .06, .12, x, 1.88, -.86, b=.015) for x in (-.45, .45)]; k.cyl(.17, .10, .86, 1.88, -.42, n=22, b=.03); k.cyl(.20, .03, .86, 1.94, -.42, n=22, b=.012)
    [k.cyl(.035, .10, x, 1.86, -2.20, n=10) or k.cyl(.012, 1.7, x, 2.75, -2.20, mt='dark', n=6, r2=.004, b=0) for x in (1.08,)]
    # back: ramp with a door in it, fuel tanks of the A3, lights
    k.box(1.72, 1.24, .05, 0, 1.12, -2.43, b=.02, rx=-.03); k.box(.62, 1.0, .04, .34, 1.14, -2.465, b=.02, rx=-.03); k.box(.05, .16, .05, .10, 1.2, -2.50, 'dark', .012); [k.box(.10, .07, .05, .66, y, -2.49, b=.012) for y in (.80, 1.48)]; [k.box(.12, .09, .10, x, .50, -2.45, b=.02) for x in (-.7, .7)]
    for s in (-1, 1): k.box(.36, .74, .40, s * 1.08, 1.38, -2.62, b=.05); k.cyl(.05, .03, s * 1.08, 1.765, -2.62, n=12, mt='dark'); [k.box(.375, .03, .415, s * 1.08, y, -2.62, 'dark', .006) for y in (1.18, 1.58)]; k.box(.12, .07, .05, s * 1.10, .97, -2.46, 'red', .015); k.rod([(s * .55, .58, -2.42), (s * .55, .52, -2.52), (s * .55, .62, -2.55)], .024, 'dark')
def m2(k, x, y, z):  # heavy machine gun
    m = k.at(x, y, z); k.box(.085, .11, .52, 0, 0, 0, 'dark', .012); k.box(.05, .03, .30, 0, .065, -.05, 'dark', .008); k.cyl(.032, .46, 0, .01, .48, 'z', 'dark', 12); [k.cyl(.036, .012, 0, .01, .32 + i * .055, 'z', 'dark', 12, b=0) for i in range(7)]; k.cyl(.018, .72, 0, .01, 1.02, 'z', 'dark', 10); k.cyl(.026, .10, 0, .01, 1.36, 'z', 'dark', 10); [k.box(.02, .10, .03, q * .04, -.01, -.33, 'dark', .006) for q in (-1, 1)]; k.box(.13, .17, .26, .14, -.03, .06, 'paint', .015); k.box(.05, .02, .10, .06, .05, .05, 'brass', .004); k.box(.06, .16, .10, 0, -.12, .06, 'dark', .015); k.M = m
def cupola(k):  # turns with the gunner: ring, vision blocks, hatch, shield, gun
    k.part = 'tur'; k.cyl(.42, .10, 0, 1.88, 0, n=36, b=.02); k.cyl(.37, .13, 0, 1.95, 0, n=36, b=.03, r2=.34); [k.box(.16, .07, .06, math.sin(a) * .37, 1.95, math.cos(a) * .37, b=.012, ry=a) or k.box(.12, .04, .012, math.sin(a) * .405, 1.953, math.cos(a) * .405, 'glass', .002, ry=a) for a in [i * 2 * PI / 5 + .6 for i in range(5)]]
    k.box(.50, .045, .50, 0, 2.18, -.42, b=.05, rx=1.25); k.box(.10, .16, .14, 0, 2.08, .36, b=.02); k.cyl(.03, .14, 0, 2.16, .36, mt='dark', n=10); m2(k, 0, 2.30, .38)
    [k.box(.40, .44, .022, s * .29, 2.30, .56, b=.008, ry=s * .28, taper=(.86, 1)) for s in (-1, 1)]; [k.box(.022, .36, .46, s * .50, 2.24, .30, b=.008, ry=s * -.10, taper=(1, .8)) for s in (-1, 1)]; k.part = 'hull'
def stow(k):  # what every crew hangs on the outside
    for s, L in ((-1, [(-1.5, .55, 0), (-.85, .5, 1), (-.25, .42, 0)]), (1, [(-1.3, .6, 1), (-.6, .44, 0)])):
        for z, d, q in L: k.box(.22, .32, d, s * 1.38, 1.36, z, 'canvas', .07); k.box(.23, .03, .04, s * 1.385, 1.38, z - .1, 'dark', .005); k.box(.23, .03, .04, s * 1.385, 1.38, z + .12, 'dark', .005)
    k.cyl(.11, 1.10, 0, 1.99, -2.0, 'x', 'canvas', 16, b=.03); [k.cyl(.115, .03, x, 1.99, -2.0, 'x', 'dark', 16, b=0) for x in (-.35, .35)]; [k.box(.30, .19, .16, -.85 + i * .34, 2.0, -.55 - (i % 2) * .05, 'paint', .015) for i in range(2)]
def hammer(k):  # two launch tubes and a sight in an armoured head on raised arms
    k.part = 'tur'; k.cyl(.50, .12, 0, 1.89, 0, n=40, b=.02); k.cyl(.44, .20, 0, 2.02, 0, n=36, b=.04, r2=.40); [k.box(.16, .08, .06, math.sin(a) * .43, 2.02, math.cos(a) * .43, b=.012, ry=a) or k.box(.12, .045, .012, math.sin(a) * .465, 2.022, math.cos(a) * .465, 'glass', .002, ry=a) for a in [i * PI / 3 + .52 for i in range(6)]]; k.cyl(.30, .05, 0, 2.14, .02, n=28, b=.015)
    for s in (-1, 1): k.box(.10, .24, .30, s * .47, 2.10, -.12, b=.03); k.box(.09, .17, 1.02, s * .50, 2.50, -.05, b=.03, rx=-.93); k.cyl(.10, .14, s * .50, 2.12, -.32, 'x', n=20, b=.02); k.cyl(.10, .14, s * .50, 2.88, .24, 'x', n=20, b=.02); k.rod([(s * .42, 2.12, .10), (s * .42, 2.62, .12)], .03, 'dark')
    k.box(1.16, .46, 1.30, 0, 2.98, .28, b=.05, taper=(.92, .96)); k.box(1.20, .06, .90, 0, 2.80, .20, b=.02)
    for s in (-1, 1): k.box(.40, .40, .05, s * .36, 2.98, .945, b=.03); k.ring([(.155, -.05), (.155, .06), (.115, .06), (.115, -.05)], s * .36, 2.98, .97, 'dark', 28, 'z'); k.cyl(.12, .02, s * .36, 2.98, .93, 'z', 'dark', 24, b=0); k.cyl(.135, .10, s * .36, 2.98, -.42, 'z', 'dark', 24, b=.02)
    k.box(.22, .30, .07, 0, 2.99, .95, b=.03); k.box(.15, .19, .02, 0, 3.0, .99, 'glass', .01); [k.box(.03, .05, .30, x, 3.23, .3, b=.01) for x in (-.4, .4)]; k.box(.34, .03, .34, 0, 3.22, -.1, b=.01); k.part = 'hull'
def mk(name, top):
    bpy.ops.wm.read_factory_settings(use_empty=True); k = Kit(); hull(k); top(k); by = {}
    for o in k.o: by.setdefault((o.name.split('.')[0], o.data.materials[0].name), []).append(o)
    for (p, m), l in by.items():
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); l[0].name = f'{p}_{m}'; l[0].data.name = l[0].name
    for o in bpy.data.objects: o.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    print(name, sum(len(o.data.polygons) for o in bpy.data.objects), 'faces'); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_apply=True)
mk('m113', lambda k: (cupola(k), stow(k))); mk('m901', lambda k: (hammer(k), k.box(.23, .32, .6, 1.38, 1.36, -1.2, 'canvas', .07), k.box(.23, .32, .5, -1.38, 1.36, -1.1, 'canvas', .07)))
