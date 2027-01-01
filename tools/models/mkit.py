# Shape kit for vehicles written as code (m113.py, special.py). Game axes: x left, y up, z forward.
import bpy, math
from mathutils import Matrix, Vector
PI = math.pi
COL = dict(paint=(.16,.18,.10), track=(.07,.065,.06), rubber=(.02,.02,.022), glass=(.02,.03,.035), dark=(.035,.035,.035), canvas=(.20,.18,.11), pack=(.075,.085,.045), roll=(.12,.115,.07), wood=(.24,.15,.07), log=(.085,.058,.036), white=(.55,.55,.5), red=(.35,.03,.02), brass=(.35,.24,.07), steel=(.30,.29,.27), engine=(.21,.24,.22), orange=(.62,.20,.02), bottle=(.10,.15,.24), rust=(.22,.10,.05), round=(.17,.19,.10), nose=(.40,.36,.26), cover=(.25,.27,.20), coverf=(.46,.48,.38), blade=(.21,.22,.12))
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
    # ---- further shapes for special.py
    def loft(s, P, sgn=0, mt='paint', b=.02):  # side view with its own half width at every corner: P = [(y, z, w)...]; sgn 0 is a closed body, else (inner x, side)
        n = len(P)
        V = [(-w, y, z) for y, z, w in P] + [(w, y, z) for y, z, w in P] if not sgn else [(sgn[0] * sgn[1], y, z) for y, z, w in P] + [(w * sgn[1], y, z) for y, z, w in P]
        s.add(V, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mt, b)
    def along(s, P, z0, z1, mt='paint', b=.015): n = len(P); s.add([(x, y, z) for z in (z0, z1) for x, y in P], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mt, b)  # the same outline from z0 to z1
    def locker(s, w, h, d, x, y, z, side=0, n=2):  # box with a lid, a seam, latches and hinges; side: which way the latches look
        s.box(w, h, d, x, y, z, b=.022); s.box(w + .03, .05, d + .03, x, y + h / 2 - .01, z, b=.012); s.box(w + .012, .014, d + .012, x, y + h / 2 - .055, z, 'dark', .002)
        for i in range(n): q = (i + .5) / n * d - d / 2; s.box(.035, .10, .06, x + side * (w / 2 + .012), y + h / 2 - .07, z + q, 'steel', .008)
    def hatch(s, x, y, z, r=.30, vis=5, a0=.5, seg=1.25):  # hatch on a ring with vision blocks
        s.cyl(r + .05, .07, x, y + .03, z, n=30, b=.02); s.cyl(r, .06, x, y + .085, z, n=30, b=.025); s.cyl(r * .55, .02, x, y + .12, z, n=24, b=.008); s.box(.05, .05, .20, x + r * .3, y + .135, z, 'dark', .014); s.box(r * .9, .06, .10, x, y + .08, z - r - .03, b=.02)
        for i in range(vis): a = a0 + i * seg; s.box(.17, .10, .10, x + math.sin(a) * (r + .10), y + .05, z + math.cos(a) * (r + .10), b=.018, ry=a); s.box(.13, .055, .014, x + math.sin(a) * (r + .158), y + .06, z + math.cos(a) * (r + .158), 'glass', .002, ry=a)
    def lamp(s, x, y, z, r=.085):  # headlight behind a guard
        s.cyl(r, .13, x, y, z, 'z', n=18, b=.02); s.cyl(r * .84, .02, x, y, z + .068, 'z', 'glass', 18, b=0); q = r + .055; s.rod([(x - q, y - q, z - .02), (x - q, y - q, z + .13), (x - q, y + q, z + .13), (x + q, y + q, z + .13), (x + q, y - q, z + .13), (x + q, y - q, z - .02)], .014, 'paint', 6); s.rod([(x - q, y + q, z + .13), (x - q, y + q, z - .10)], .014, 'paint', 6); s.rod([(x + q, y + q, z + .13), (x + q, y + q, z - .10)], .014, 'paint', 6)
    def jerry(s, x, y, z, ry=0, mt='round'): m = s.at(x, y, z, 0, ry); s.box(.17, .44, .33, 0, .22, 0, mt, .035); s.box(.18, .30, .03, 0, .20, .0, mt, .01); [s.box(.02, .03, .24, q, .47, 0, mt, .008) for q in (-.045, 0, .045)]; s.cyl(.03, .05, 0, .46, .13, mt='dark', n=8); s.M = m
    def tarp(s, L, r, x, y, z, ax='x', n=3, mt='canvas'):  # rolled canvas with straps
        s.cyl(r, L, x, y, z, ax, mt, 14, b=.05)
        for i in range(n): q = ((i + .5) / n - .5) * L; s.cyl(r * 1.06, .045, x + (q if ax == 'x' else 0), y, z + (q if ax == 'z' else 0), ax, 'dark', 14, b=0)
    def hose(s, a, b, sag=.1, r=.03, mt='rubber', n=6): a, b = Vector(a), Vector(b); s.rod([tuple(a.lerp(b, i / n) - Vector((0, math.sin(i / n * PI) * sag, 0))) for i in range(n + 1)], r, mt, 7)
    def ram(s, a, b, r=.07, t=.55):  # hydraulic cylinder with a bright rod
        a, b = Vector(a), Vector(b); m = a.lerp(b, t); s.rod([a, m], r, 'paint', 14); s.rod([m, b], r * .55, 'steel', 10)
        for p in (a, b): s.cyl(r * 1.15, r * 2.4, *p, 'x', n=14, b=.012)
    def links(s, n, x, y, z, dx=0, dz=0, rx=0):  # spare track links
        for i in range(n): m = s.at(x + dx * i, y, z + dz * i, rx); s.box(.48, .06, .15, 0, 0, 0, 'track', .012); s.box(.10, .07, .08, 0, .05, 0, 'track', .012); [s.box(.15, .04, .10, q, .035, 0, 'track', .01) for q in (-.14, .14)]; s.M = m
    def wheel(s, x, y, z, r, w, side):  # big lorry tyre with blocks, dished rim, hub drive and nuts
        R = r - .02; s.ring([(R * .60, -w * .42), (R * .86, -w * .5), (R * .97, -w * .42), (R, -w * .28), (R, w * .28), (R * .97, w * .42), (R * .86, w * .5), (R * .60, w * .42)], x, y, z, 'rubber', 40)
        for i in range(26):
            a = i / 26 * 2 * PI
            for q in (-1, 1): m = s.at(x + q * w * .22, y + math.cos(a + q * .06) * R, z + math.sin(a + q * .06) * R, a + q * .06); s.box(w * .46, .05, .085, 0, 0, 0, 'rubber', .01, ry=q * .35); s.M = m
        o = x + side * w * .18; s.ring([(R * .60, -.12), (R * .60, .14), (R * .54, .14), (R * .50, .02), (R * .30, -.02), (R * .26, -.02), (R * .26, -.12)], o, y, z, 'paint', 30) if side > 0 else s.ring([(R * .60, .12), (R * .60, -.14), (R * .54, -.14), (R * .50, -.02), (R * .30, .02), (R * .26, .02), (R * .26, .12)], o, y, z, 'paint', 30)
        s.cyl(R * .27, .14, o + side * .03, y, z, 'x', n=20, b=.03); s.cyl(R * .15, .10, o + side * .13, y, z, 'x', n=14, b=.03); [s.cyl(.022, .05, o + side * .02, y + math.cos(a) * R * .40, z + math.sin(a) * R * .40, 'x', 'steel', 6, b=0) for a in [i * PI / 5 for i in range(10)]]
    def belt(s, x, P, w=.32, pitch=.139, bar=1):  # a track: single links with teeth and pins laid along the closed line P = [(y, z)...]
        L = [0]; [L.append(L[-1] + math.dist(a, b)) for a, b in zip(P, P[1:])]; n = round(L[-1] / pitch); j = 0
        for i in range(n):
            d = L[-1] * i / n
            while L[j + 1] < d: j += 1
            t = (d - L[j]) / (L[j + 1] - L[j] or 1); a, b = P[j], P[j + 1]; m = s.at(x, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, math.atan2(-(b[0] - a[0]), b[1] - a[1]))
            s.box(w, .034, pitch * .705, 0, 0, 0, 'track', .008); s.box(w * .875, .030 * bar, .030, 0, -.024 * bar, 0, 'track', .006); s.box(.03, .075, .05, 0, .05, 0, 'track', .008, taper=(.6, .5)); [s.cyl(.018, w - .02, 0, 0, q * pitch * .432, 'x', 'track', 7, b=0) for q in (-1, 1)]; s.M = m
def save(name, build, out):  # one mesh for every part and material
    bpy.ops.wm.read_factory_settings(use_empty=True); k = Kit(); build(k); by = {}
    for o in k.o: by.setdefault((o.name.split('.')[0], o.data.materials[0].name), []).append(o)
    for (p, m), l in by.items():
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); l[0].name = f'{p}_{m}'; l[0].data.name = l[0].name
    for o in bpy.data.objects: o.data.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    print(name, sum(len(o.data.polygons) for o in bpy.data.objects), 'faces'); bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_format='GLB', export_apply=True)
