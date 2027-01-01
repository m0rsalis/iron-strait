# The picture at the end of a match: the winner's armour in the mud at dusk under its flag, or what is left of it.
# usage: Blender -b --factory-startup -noaudio -P scene.py -- <dir with m/ and flagN.png> <army: 0 to 7, 8, 10, 12, 14> <win|loss> <out.png> [width] [samples]
import bpy, sys, os, json, math, random
import numpy as np
from mathutils import Matrix, Vector, noise
A = sys.argv[sys.argv.index('--') + 1:]; DIR, ARMY, WIN, OUT = A[0], int(A[1]), A[2] == 'win', A[3]; WIDE = int(A[4]) if len(A) > 4 else 1280; SPP = int(A[5]) if len(A) > 5 else 64
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public'); SIDE = ARMY & 1; THIRD = 2 if ARMY > 7 else SIDE  # which of the three sides, for seats
rnd = random.Random(5 + ARMY); sc = bpy.context.scene; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

# ---- materials
class N:  # a small hand for node trees
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s('OutputMaterial')
    def __call__(s, k, inp=None, **a):
        n = s.t.nodes.new('ShaderNode' + k); [setattr(n, q, v) for q, v in a.items()]
        for q, v in (inp or {}).items(): s.put(n.inputs[q], v)
        return n
    def put(s, i, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
        elif isinstance(v, bpy.types.Node): s.t.links.new(v.outputs[0], i)
        elif isinstance(v, (int, float)) and i.type in ('RGBA', 'VECTOR'): i.default_value = (v, v, v, 1)[:len(i.default_value)]
        else: i.default_value = v
    def math(s, op, *v, clamp=False): n = s('Math', operation=op, use_clamp=clamp); [s.put(n.inputs[i], q) for i, q in enumerate(v)]; return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'): n = s('MixRGB', blend_type=mode); s.put(n.inputs[0], f); s.put(n.inputs[1], a); s.put(n.inputs[2], b); return n.outputs[0]
    def noise(s, vec, scale, detail=4, rough=.55, off=0): n = s('TexNoise', {'Vector': s('VectorMath', {0: vec, 1: (off, off * 1.7, off * .6)}).outputs[0], 'Scale': scale, 'Detail': detail, 'Roughness': rough}); return n.outputs[0]
    def step(s, v, a, b): n = s('MapRange', {'Value': v, 'From Min': a, 'From Max': b}); n.interpolation_type = 'SMOOTHSTEP'; return n.outputs[0]
    def img(s, path, vec=None, data=False): i = bpy.data.images.load(path, check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; n = s('TexImage', {'Vector': vec} if vec else None); n.image = i; return n
rgb = lambda r, g, b: (r, g, b, 1)
MATS = {}
def grimy(n, b, rough, metal, P, z, fine, grime, dust, low=1.0, wet=True):  # rain streaks, mud that climbs up from the ground, places where water stands
    b = n.mix(n.math('MULTIPLY', n.step(grime, .42, .70), .5), b, n.mix(.5, b, rgb(.03, .025, .02)))
    mud = n.step(n.math('ADD', n.math('ADD', n.math('MULTIPLY', z, -.62 * low), n.math('MULTIPLY', grime, 1.3)), n.math('MULTIPLY', fine, .55)), .12, .46); b = n.mix(n.math('MULTIPLY', mud, .92), b, n.mix(dust, rgb(.055, .041, .028), rgb(.15, .115, .078))); metal = n.math('MULTIPLY', metal, n.math('SUBTRACT', 1.0, mud))
    if wet: sp = n.math('MULTIPLY', n.math('MULTIPLY', n.step(n.math('ADD', n.math('MULTIPLY', n.noise(P, 13, 3, off=31), .7), n.math('MULTIPLY', grime, .42)), .56, .61), n.step(z, 2.3, 1.0)), .85); b = n.mix(sp, b, n.mix(dust, rgb(.045, .033, .022), rgb(.13, .10, .068)))  # splashes thrown up by the tracks
    rough = n.math('ADD', rough, n.math('MULTIPLY', n.math('SUBTRACT', dust, .5), .4)); return b, (n.math('MULTIPLY', rough, n('MapRange', {'Value': n.noise(P, 2.6, 4, off=20), 'From Min': .38, 'From Max': .6, 'To Min': .5, 'To Max': 1.1}).outputs[0]) if wet else rough), metal
LISTS = json.load(open(f'{DIR}/m/lists.json')); SURF, SHADE, NORTH = LISTS['surf'], LISTS['shade'], LISTS['north']; skin = lambda k, l: f'{PUB}/models/skins/{k}{l}' if l < NORTH else f'{PUB}/models/skins/{k}n{l - NORTH}'
SIZE = [1.6, .9, 5, 3, 3, 2.2, 4, 3.2, 3.2, 2.6, 2.4, 6, 5]  # metres to a tile of the older surfaces, as lscale() in kit.js has them
def paint_mat(key, pal, burnt, man):  # what a face is made of: (skin sheet, kind), ('kit', surface, flag) or ('house', surface, kind, shade sheet)
    full = (key, burnt, man)
    if full in MATS: return MATS[full]
    n = N(f'm{full}'); uv = n('UVMap').outputs[0]; P = n('TexCoord').outputs['Object']; z = n('SeparateXYZ', {0: n('NewGeometry').outputs['Position']}).outputs[2]; at = lambda k: n('Attribute', attribute_name=k); col = at('col').outputs[0]; fine = n.noise(P, 9, 6); grime = n.noise(P, 1.7, 5, off=3); dust = n.noise(P, 38, 3); ao = 1.0; nrm = None; edge = 0.0; metal = 0.0; emit = None; relief = .25
    def paint(shade): w = n('VectorMath', {0: P, 1: n('VectorMath', {0: n('TexNoise', {'Vector': P, 'Scale': 1.4}).outputs[1], 1: (.35, .35, .35)}, operation='MULTIPLY').outputs[0]}).outputs[0]; q = 5.0 if man else 1.0; k = rgb(*pal[0]); k = n.mix(n.step(n.noise(w, .62 * q, 1, off=1), .50, .515), k, rgb(*pal[1])); k = n.mix(n.step(n.noise(w, .70 * q, 1, off=7), .57, .585), k, rgb(*pal[3])); k = n.mix(n.step(n.noise(w, .66 * q, 1, off=13), .56, .575), k, rgb(*pal[2])); return n.mix(1.0, k, n('CombineColor', {0: shade, 1: shade, 2: shade}).outputs[0], 'MULTIPLY')
    unpackn = lambda t, k: n('NormalMap', {'Color': n('CombineColor', {0: n('SeparateColor', {0: t}).outputs[0], 1: n.math('SUBTRACT', 1.0, n('SeparateColor', {0: t}).outputs[1]), 2: 1.0}).outputs[0], 'Strength': k}).outputs[0]
    chips = lambda b, e: n.mix(n.math('MULTIPLY', n.step(n.math('ADD', n.math('MULTIPLY', e, .5), n.math('MULTIPLY', fine, .6)), .56, .64), .8), n.mix(n.math('MULTIPLY', n.step(e, .15, .6), .5), b, n.mix(.5, b, rgb(.20, .19, .16))), rgb(.045, .030, .022))
    if key[0] == 'house':
        _, tex, kind, sheet = key; tuv = n('UVMap', uv_map='tile').outputs[0]
        if sheet >= 0: f = skin('b', sheet) + '.webp'; ao = n('SeparateColor', {0: n.img(f, uv, True)}).outputs[0]; edge = n.math('SUBTRACT', n.math('MULTIPLY', n('SeparateColor', {0: n.img(f, n('VectorMath', {0: uv, 1: (.5, 0, 0)}).outputs[0], True)}).outputs[0], 2.0), 1.0, clamp=True)
        rough = n.math('MULTIPLY', at('ro').outputs[2], 1.0)
        if kind in (3, 4): b = rgb(.012, .015, .018); rough = .08; relief = .02; emit = (rgb(1, .50, .20), n.math('MULTIPLY', n.step(n.noise(P, .31, 0, off=2), .56, .58), .55)) if kind == 4 and WIN and not burnt else None  # a few have come home
        else:
            b = col
            if tex >= 0: d = n.img(f'{PUB}/tex/{SURF[tex]}_diff.jpg', tuv); b = n.mix(1.0, col, d.outputs[0], 'MULTIPLY'); rough = n('SeparateColor', {0: n.img(f'{PUB}/tex/{SURF[tex]}_arm.jpg', tuv, True)}).outputs[1]; nrm = n('NormalMap', {'Color': n.img(f'{PUB}/tex/{SURF[tex]}_nor.jpg', tuv, True).outputs[0], 'Strength': 1.0, }).outputs[0]
            run = n.noise(n('VectorMath', {0: P, 1: (1.3, 1.3, .09)}, operation='MULTIPLY').outputs[0], 1.0, 6, .62, off=5); b = n.mix(n.math('MULTIPLY', n.step(run, .45, .70), .5), b, n.mix(.8, b, rgb(.02, .018, .016))); b = n.mix(n.step(grime, .3, .7), b, n.mix(1.0, b, rgb(.62, .60, .58), 'MULTIPLY')); b, rough, metal = grimy(n, b, rough, 0.0, P, z, fine, grime, dust, 1.6, False)
            if burnt: soot = n.step(n.noise(P, .11, 6, .6, off=9), .40, .62); b = n.mix(n.math('MULTIPLY', soot, .85), b, rgb(.018, .016, .015)); rough = .9
    elif key[0] == 'kit':
        _, tex, flag = key; t = n.img(f'{PUB}/tex/{SURF[tex]}_diff.jpg', n('VectorMath', {0: P, 1: (1 / SIZE[tex],) * 3}, operation='MULTIPLY').outputs[0]); t.projection = 'BOX'; t.projection_blend = .2; lum = n.math('MULTIPLY', n('RGBToBW', {0: t.outputs[0]}).outputs[0], 2.6); gain = n.math('MINIMUM', n.math('ADD', .45, n.math('MULTIPLY', lum, .55)), 1.5); rough = at('ro').outputs[2]; metal = at('me').outputs[2]; edge = n.math('MULTIPLY', at('ed').outputs[2], .6)
        g3 = n('CombineColor', {0: gain, 1: gain, 2: gain}).outputs[0]; b = paint(gain) if flag in (1, 2) else n.mix(1.0, col, g3 if tex == 0 else t.outputs[0], 'MULTIPLY')
        if flag == 3: b = rgb(.008, .011, .014); rough = .06; relief = .01; metal = 0.0
        elif flag == 5: b = n.mix(n.step(fine, .3, .7), rgb(.020, .017, .015), rgb(.080, .070, .058)); metal = .5; rough = .55
        elif flag == 6: rough = .95; relief = .5
        else: b = chips(b, edge); b, rough, metal = grimy(n, b, n.math('MAXIMUM', rough, .42), metal, P, z, fine, grime, dust)
    else:
        layer, kind = key; c = n.img(skin('h', layer) + 'c.webp', uv).outputs[0]; m = n('SeparateColor', {0: n.img(skin('h', layer) + 'm.webp', uv, True)}); t = n.img(skin('h', layer) + 'n.webp', uv, True).outputs[0]; ao = m.outputs[0]; edge = n.math('SUBTRACT', n.math('MULTIPLY', m.outputs[1], 2.0), 1.0, clamp=True); nrm = unpackn(t, .9)
        shade = n.math('MINIMUM', n.math('MAXIMUM', n.math('POWER', n.math('DIVIDE', n('RGBToBW', {0: c}).outputs[0], n.math('MAXIMUM', at('avg').outputs[2], .02)), .75), .42), 1.7); rough = .58
        if kind == 1: b = n.mix(n.step(n('RGBToBW', {0: c}).outputs[0], .1, .8), rgb(.022, .019, .017), rgb(.085, .072, .06)); metal = .5; rough = .5
        elif kind == 2: b = rgb(.020, .019, .018); rough = .8
        elif kind == 3: b = rgb(.008, .011, .014); rough = .06
        elif kind == 4: b = n.mix(.5, c, rgb(.16, .15, .14)); metal = .8; rough = .4
        elif kind in (5, 6): b = c; rough = .92
        else: b = n.mix(at('camo').outputs[2], c, paint(shade)); b = chips(b, edge) if not man else b
        if kind == 8: b = rgb(.006, .006, .005)
        if man:  # grey cloth turns olive, faces and hands keep their colour; as in the game (kit.js)
            q = n('SeparateColor', {0: b}); lu = n('RGBToBW', {0: b}).outputs[0]; cold = n.step(n.math('DIVIDE', n.math('SUBTRACT', q.outputs[2], q.outputs[0]), n.math('ADD', lu, .02)), -.34, -.18); wear = n.noise(P, 7, 3, off=4); b = n.mix(cold, b, n.mix(1.0, n('CombineColor', {0: n.math('MULTIPLY', lu, .98), 1: n.math('MULTIPLY', lu, .95), 2: n.math('MULTIPLY', lu, .50)}).outputs[0], n.mix(n.step(wear, .42, .58), rgb(.42, .46, .36), rgb(.80, .72, .56)), 'MULTIPLY'))
            rough = .85; b = n.mix(n.math('MULTIPLY', n.step(z, .55, .05), .7), b, rgb(.06, .046, .032))
        elif kind != 3: b, rough, metal = grimy(n, b, rough, metal, P, z, fine, grime, dust)
    if burnt and key[0] != 'house' and not man: b = n.mix(n.step(grime, .35, .65), rgb(.014, .012, .011), rgb(.085, .040, .020)); b = n.mix(n.step(fine, .52, .66), b, rgb(.10, .088, .078)); rough = .9; metal = 0.0
    if ao != 1.0: k = n('MapRange', {'Value': ao, 'From Min': .04, 'From Max': .92, 'To Min': .34, 'To Max': 1.0}).outputs[0]; b = n.mix(1.0, b, n('CombineColor', {0: k, 1: k, 2: k}).outputs[0], 'MULTIPLY')
    if nrm is None and key[0] == 'kit': nrm = n('Bevel', {'Radius': .012}, samples=4).outputs[0]
    bp = n('Bump', {'Strength': relief, 'Distance': .02, 'Height': n.math('ADD', fine, n.math('MULTIPLY', dust, .35))}); nrm and n.put(bp.inputs['Normal'], nrm)
    q = {'Base Color': b, 'Roughness': rough, 'Metallic': metal, 'Normal': bp}
    if emit: q['Emission Color'], q['Emission Strength'] = emit
    n.put(n.out.inputs[0], n('BsdfPrincipled', q).outputs[0]); MATS[full] = n.m; return n.m

# ---- models of the game. x, y: where it stands, yaw: 0 looks at the camera, tur: how far the turret is turned
MESH = {}
def meshes(name, burnt):
    if (name, burnt) in MESH: return MESH[name, burnt]
    J = json.load(open(f'{DIR}/m/{name}.json')); raw = open(f'{DIR}/m/{name}.bin', 'rb').read(); F = lambda r, d=np.float32: np.frombuffer(raw, d, r[1], r[0]); out = []; man = '_' in name; c = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
    for p in J['parts']:
        if p['spin'] == 'load': continue
        ix = F(p['ix'], np.uint32).reshape(-1, 3); pos = F(p['pos']).reshape(-1, 3); nor = F(p['nor']).reshape(-1, 3); col = F(p['col']).reshape(-1, 3); mt = F(p['mat']).reshape(-1, 4); ed = F(p['edge']); uv = F(p['uv']).reshape(-1, 3); fl = np.round(mt[:, 3]).astype(int); hero = fl == 9; house = fl == 10; kd = np.where(house, np.floor(ed), np.where(hero, np.floor(ed + .5), 0)).astype(int); fv = ix[:, 0]
        me = bpy.data.meshes.new(name); me.from_pydata(c(pos).tolist(), [], ix.tolist()); vi = ix.reshape(-1); lower = (uv[:, 2] % 1) > .1; sh = np.where(uv[:, 0] < -.5, -1, np.floor(uv[:, 2]) - SHADE).astype(int)
        U = np.where(house, uv[:, 0] * .5, uv[:, 0]); W = 1 - np.where(house, uv[:, 1] * .5 + .5 * lower, uv[:, 1]); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.stack([U[vi], W[vi]], 1).astype(np.float32).ravel()); me.uv_layers.new(name='tile').data.foreach_set('uv', np.stack([mt[vi, 1], 1 - mt[vi, 2]], 1).astype(np.float32).ravel())
        me.attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([np.clip(np.where(hero[:, None], 1, col), 0, 1.6), np.ones((len(col), 1))], 1).astype(np.float32).ravel())
        for k, v in (('camo', np.where(hero, col[:, 0], 0)), ('avg', np.where(hero, col[:, 1], .2)), ('me', np.where(hero | house, 0, mt[:, 1])), ('ro', np.where(house, .75, mt[:, 2])), ('ed', np.where(hero | house, 0, np.clip(ed, 0, 1)))): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
        names, idx = {}, np.zeros(len(ix), np.int32)
        for i, v in enumerate(fv):
            q = (int(uv[v, 2]), int(kd[v])) if hero[v] else ('house', -1 if kd[v] == 1 else int(round(mt[v, 0])), int(kd[v]), int(sh[v])) if house[v] else ('kit', max(0, min(12, int(round(mt[v, 0])))), int(fl[v])); idx[i] = names.setdefault(q, len(names))
        for q in names: me.materials.append(paint_mat(q, J['paint'], burnt, man))
        me.polygons.foreach_set('material_index', idx); me.polygons.foreach_set('use_smooth', np.ones(len(ix), bool)); me.update(); 
        try: me.normals_split_custom_set_from_vertices(c(nor).tolist())
        except Exception as e: print('normals', e)
        out.append((p['spin'], p['pivot'], me))
    MESH[name, burnt] = out; return out
def load(name, x, y, yaw, z=0, tur=0, s=1, burnt=False, tilt=(0, 0), up=None):
    root = bpy.data.objects.new(name, None); sc.collection.objects.link(root); m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(tilt[0]), 4, 'X') @ Matrix.Rotation(math.radians(tilt[1]), 4, 'Y') @ Matrix.Scale(s, 4); root.matrix_world = m if up is None else up @ m; root['tur'] = tur; piv = (0, 0, 0)
    for spin, pv, me in meshes(name, burnt):
        o = bpy.data.objects.new(name + (spin or 'hull'), me); sc.collection.objects.link(o); o.parent = root; o.matrix_local = Matrix.Translation((pv[0], -pv[2], pv[1])) @ Matrix.Rotation(math.radians(tur if spin == 'tur' else rnd.uniform(0, 90) if spin == 'rotor' else 0), 4, 'Z')
        if spin == 'tur':
            root['piv'] = (pv[0], -pv[2], pv[1])
            if name[:4] in ('tank', 'heav'):  # the barrels of the game are closed at the muzzle: a dark bore, a little in front of it
                V = np.array([v.co[:] for v in me.vertices]); e = V[V[:, 1] < V[:, 1].min() + .03]; lo, hi = e.min(0), e.max(0); bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=(hi[0] - lo[0]) * .5 * .62, depth=.012); q = bpy.context.object; q.parent = o; q.matrix_parent_inverse = Matrix(); q.location = ((lo[0] + hi[0]) / 2, lo[1] - .004, (lo[2] + hi[2]) / 2); q.rotation_euler = (math.radians(90), 0, 0)
                if 'bore' not in MATS: k = N('bore'); k.put(k.out.inputs[0], k('BsdfPrincipled', {'Base Color': rgb(.002, .002, .002), 'Roughness': .9})); MATS['bore'] = k.m
                q.data.materials.append(MATS['bore'])
    return root
# men on a vehicle: k of its seats, and the man at the gun on its roof
def crew(root, kind, seats, gunner=True):
    piv = Vector(root['piv'].to_list()) if 'piv' in root else Vector(); T = Matrix.Translation(piv) @ Matrix.Rotation(math.radians(root['tur']), 4, 'Z') @ Matrix.Translation(-piv)
    L = LISTS['seats'][kind][THIRD]
    for i in {i % len(L) for i in seats}: q = L[i]; load(f'rifle{ARMY}_{q[4]}0', q[0], -q[2], math.degrees(q[3]), q[1], up=root.matrix_world @ (T if len(q) > 5 and q[5] else Matrix()))
    h = ((LISTS['hatch'].get(kind) or []) + [None] * 3)[THIRD]
    if h and gunner: load(f'rifle{ARMY}_serve0', h[0], -h[2], 0, h[1] - 1.02, up=root.matrix_world @ T)

# ---- the ground: churned mud with water standing in it
def height(x, y): v = Vector((x * .16, y * .16, 3 + ARMY)); h = noise.fractal(v, 1.0, 2.0, 4) * .20 + noise.fractal(v * 6, .9, 2.0, 4) * .05 + abs(noise.noise(v * 22)) * .03; return h
RUTS = [(4.6, -26, 26, 1.38), (4.6, -26, 26, -1.38)]
def ground():
    nx, ny = 700, 900; X = np.linspace(-60, 60, nx); t = np.linspace(0, 1, ny); Y = -9 + 170 * t ** 2.1; V = []; f = []
    for y in Y:
        for x in X:
            h = height(x, y)
            for (c, _, _, o) in RUTS: d = abs((x - HERO[0]) * math.cos(YAW) + (y - HERO[1]) * math.sin(YAW) - o); h = h - .13 * math.exp(-(d / .26) ** 2) + .05 * math.exp(-((d - .46) / .14) ** 2) if d < 1.2 else h
            V.append((x, y, h - .02))
    f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]; me = bpy.data.meshes.new('g'); me.from_pydata(V, [], f); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); o = bpy.data.objects.new('ground', me); sc.collection.objects.link(o)
    n = N('mud'); P = n('NewGeometry').outputs['Position']; z = n('SeparateXYZ', {0: P}).outputs[2]; q = n('VectorMath', {0: P, 1: (.23, .23, .23)}, operation='MULTIPLY').outputs[0]; d = n.img(f'{PUB}/tex/dirt_aerial_02_diff.jpg', q); g = n.img(f'{PUB}/tex/aerial_grass_rock_diff.jpg', n('VectorMath', {0: P, 1: (.12, .12, .12)}, operation='MULTIPLY').outputs[0]); dh = n.img(f'{PUB}/tex/dirt_aerial_02_disp.jpg', q, True); fine = n.noise(P, 7, 8, .62); big = n.noise(P, .22, 4)
    c = n.mix(.55, d.outputs[0], rgb(.085, .058, .036), 'MULTIPLY'); c = n.mix(.55, c, rgb(.030, .026, .020)); c = n.mix(n.math('MULTIPLY', n.step(big, .50, .62), .75), c, n.mix(1.0, g.outputs[0], rgb(.55, .55, .42), 'MULTIPLY')); c = n.mix(n.step(fine, .38, .66), c, n.mix(.55, c, rgb(.012, .009, .007)))
    if not WIN: c = n.mix(.35, c, rgb(.014, .013, .013))
    level = n.math('ADD', z, n.math('MULTIPLY', n.math('SUBTRACT', fine, .5), .09)); wet = n.step(level, .005, -.05); damp = n.step(level, .16, -.08); c = n.mix(n.math('MULTIPLY', damp, .55), c, rgb(.010, .008, .006)); c = n.mix(wet, c, rgb(.007, .006, .005)); r = n.mix(wet, n.mix(damp, .95, .38), .025)
    b = n('Bump', {'Strength': n.math('SUBTRACT', 1.0, n.math('MULTIPLY', wet, .985)), 'Distance': .09, 'Height': n.math('ADD', n.math('MULTIPLY', dh.outputs[0], .7), n.math('MULTIPLY', fine, .6))}); n.put(n.out.inputs[0], n('BsdfPrincipled', {'Base Color': c, 'Roughness': r, 'Normal': b, 'IOR': 1.38}).outputs[0]); me.materials.append(n.m)
# ---- stones, bricks and shell cases lying about
def litter(k):
    n = N('stone'); o = n('ObjectInfo').outputs['Random']; P = n('TexCoord').outputs['Object']; n.put(n.out.inputs[0], n('BsdfPrincipled', {'Base Color': n.mix(n.noise(P, 5, 5), n.mix(o, rgb(.05, .042, .035), rgb(.16, .075, .05)), rgb(.17, .15, .13)), 'Roughness': .6, 'Normal': n('Bump', {'Height': n.noise(P, 8, 6), 'Strength': .6, 'Distance': .1})}).outputs[0]); M = []
    for i in range(7): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1); q = bpy.context.object; [setattr(v, 'co', v.co * (1 + .5 * noise.noise(v.co * 1.1 + Vector((i * 9, 0, 0))) + .15 * noise.noise(v.co * 3))) for v in q.data.vertices]; q.data.materials.append(n.m); M.append(q.data); bpy.data.objects.remove(q)
    for i in range(k): y = -8 + 40 * rnd.random() ** 2; x = rnd.uniform(-16, 22); s = .02 + .13 * rnd.random() ** 4; o = bpy.data.objects.new('st', rnd.choice(M)); sc.collection.objects.link(o); o.location = (x, y, height(x, y) - .02 + s * .2); o.scale = (s, s * rnd.uniform(.6, 1.3), s * rnd.uniform(.45, .8)); o.rotation_euler = (rnd.random() * .5, rnd.random() * .5, rnd.random() * 6)
def grass(k):
    n = N('blade'); r = n('ObjectInfo').outputs['Random']; n.put(n.out.inputs[0], n('BsdfPrincipled', {'Base Color': n.mix(r, rgb(.07, .075, .025), rgb(.16, .12, .05)), 'Roughness': .6, 'Transmission Weight': 0}).outputs[0]); M = []
    for t in range(5):
        V, f = [], []
        for b in range(46): a, d = rnd.random() * 6.28, rnd.random() ** .7 * .24; x, y = math.cos(a) * d, math.sin(a) * d; h = rnd.uniform(.12, .42); l = rnd.uniform(.05, .26); q = rnd.random() * 6.28; w = .006; px, py = -math.sin(q) * w, math.cos(q) * w; i = len(V); V += [(x - px, y - py, -.05), (x + px, y + py, -.05), (x + math.cos(q) * l * .35 + px * .7, y + math.sin(q) * l * .35 + py * .7, h * .6), (x + math.cos(q) * l * .35 - px * .7, y + math.sin(q) * l * .35 - py * .7, h * .6), (x + math.cos(q) * l, y + math.sin(q) * l, h)]; f += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4)]
        me = bpy.data.meshes.new('tuft'); me.from_pydata(V, [], f); me.materials.append(n.m); M.append(me)
    while k: 
        y = -8.4 + 46 * rnd.random() ** 1.6; x = rnd.uniform(-20, 26); k -= 1
        if noise.noise(Vector((x * .22, y * .22, 40))) < .02 or abs((x - HERO[0]) * math.cos(YAW) + (y - HERO[1]) * math.sin(YAW)) < 2.6: continue
        o = bpy.data.objects.new('t', rnd.choice(M)); sc.collection.objects.link(o); s = rnd.uniform(.7, 1.5); o.location = (x, y, height(x, y)); o.scale = (s, s, s * rnd.uniform(.7, 1.3)); o.rotation_euler = (0, 0, rnd.random() * 6)
# ---- the flag: a sheet of cloth left to the wind for three seconds
def flag(x, y, top, L=6.2, H=3.72, turn=0):
    nx, ny = 92, 56; V = [(L * i / nx, 0, -H * j / ny) for j in range(ny + 1) for i in range(nx + 1)]; f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]; me = bpy.data.meshes.new('flag'); me.from_pydata(V, [], f); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array([(V[v][0] / L, 1 + V[v][2] / H) for q in f for v in q], np.float32).ravel()); o = bpy.data.objects.new('flag', me); sc.collection.objects.link(o); o.location = (x, y, top); o.rotation_euler = (0, 0, math.radians(turn)); g = o.vertex_groups.new(name='pin'); g.add([j * (nx + 1) for j in range(ny + 1)], 1.0, 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = .22; s.air_damping = 1.0; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = .35; s.vertex_group_mass = 'pin'; m.point_cache.frame_start = 1; m.point_cache.frame_end = 74
    wv = Matrix.Rotation(math.radians(turn), 3, 'Z') @ Vector((1, .22, .10)); w = bpy.data.objects.new('wind', None); sc.collection.objects.link(w); w.rotation_mode = 'QUATERNION'; w.rotation_quaternion = wv.to_track_quat('Z', 'Y'); w.location = Vector((x, y, top)) - wv * 8
    bpy.context.view_layer.objects.active = w; w.select_set(True); bpy.ops.object.forcefield_toggle(); w.field.type = 'WIND'; w.field.strength = 1150 if WIN else 420; w.field.noise = 3.5; w.field.flow = .4; w.field.seed = 3 + ARMY
    for k in range(1, 75): sc.frame_set(k)
    d = bpy.context.evaluated_depsgraph_get(); nm = bpy.data.meshes.new_from_object(o.evaluated_get(d)); q = bpy.data.objects.new('cloth', nm); q.matrix_world = o.matrix_world.copy(); sc.collection.objects.link(q); bpy.data.objects.remove(o); bpy.data.objects.remove(w); nm.polygons.foreach_set('use_smooth', np.ones(len(nm.polygons), bool)); b = q.modifiers.new('s', 'SUBSURF'); b.levels = b.render_levels = 1
    n = N('cloth'); uv = n('UVMap').outputs[0]; c = n.img(f'{DIR}/flag{ARMY}.png', uv).outputs[0]; dirt = n.noise(uv, 3.2, 6); weave = n('TexWave', {'Vector': uv, 'Scale': 190}).outputs[1]; c = n.mix(n.math('MULTIPLY', n.step(dirt, .40, .70), .42), c, rgb(.10, .08, .06)); c = n.mix(1.0, c, rgb(.86, .86, .86), 'MULTIPLY'); lit = n('BsdfPrincipled', {'Base Color': c, 'Roughness': .85, 'Sheen Weight': .3, 'Normal': n('Bump', {'Height': weave, 'Strength': .12, 'Distance': .004})}).outputs[0]; thru = n('BsdfTranslucent', {'Color': n.mix(1.0, c, rgb(1, .92, .82), 'MULTIPLY')}).outputs[0]; sh = n('MixShader', {0: .36, 1: lit, 2: thru}).outputs[0]
    if not WIN: hole = n.step(n.noise(uv, 5.5, 5, .7, off=5), .60, .615); far = n.step(n('SeparateXYZ', {0: uv}).outputs[0], .55, 1.0); hole = n.math('MAXIMUM', hole, n.step(n.math('ADD', far, n.math('MULTIPLY', n.noise(uv, 9, 6), 1.0)), 1.22, 1.25)); sh = n('MixShader', {0: hole, 1: sh, 2: n('BsdfTransparent').outputs[0]}).outputs[0]
    n.put(n.out.inputs[0], sh); nm.materials.clear(); nm.materials.append(n.m)
    p = N('pole'); p.put(p.out.inputs[0], p('BsdfPrincipled', {'Base Color': rgb(.10, .095, .09), 'Metallic': .6, 'Roughness': .42}).outputs[0]); bpy.ops.mesh.primitive_cylinder_add(radius=.055, depth=top + 1.4, location=(x - .07, y, top / 2 - .3)); bpy.context.object.data.materials.append(p.m); bpy.ops.mesh.primitive_uv_sphere_add(radius=.12, location=(x - .07, y, top + .45)); bpy.context.object.data.materials.append(p.m)
# ---- smoke that climbs and leans with the wind; a fire may burn at its foot
def smoke(x, y, r, h, lean, dens, fire=0, dark=.05):
    bpy.ops.mesh.primitive_cube_add(size=2, location=(x + lean * h * .5, y, h / 2)); o = bpy.context.object; o.scale = (r * 2.6 + abs(lean) * h * .5, r * 2.6, h / 2); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); n = N('smoke'); P = n('NewGeometry').outputs['Position']; s = n('SeparateXYZ', {0: P}).outputs; z = n.math('MULTIPLY', s[2], 1 / h); warp = n('VectorMath', {0: P, 1: n('VectorMath', {0: n('TexNoise', {'Vector': P, 'Scale': .9 / r, 'Detail': 3}).outputs[1], 1: (r * 1.2,) * 3}, operation='MULTIPLY').outputs[0]}).outputs[0]
    cx = n.math('ADD', x, n.math('MULTIPLY', n.math('POWER', z, 1.3), lean * h)); W = n('SeparateXYZ', {0: warp}).outputs; dx = n.math('SUBTRACT', n.math('SUBTRACT', W[0], r * .6), cx); dy = n.math('SUBTRACT', n.math('SUBTRACT', W[1], r * .6), y); d = n.math('SQRT', n.math('ADD', n.math('MULTIPLY', dx, dx), n.math('MULTIPLY', dy, dy))); R = n.math('MULTIPLY', r, n.math('ADD', .35, n.math('MULTIPLY', z, 1.5))); body = n.step(n.math('DIVIDE', d, R), 1.0, .25); puff = n.step(n.noise(warp, 1.5 / r, 6, .6), .36, .66); fade = n.math('MULTIPLY', n.step(z, 1.0, .55), n.math('SUBTRACT', 1.15, n.math('MULTIPLY', z, .75))); D = n.math('MULTIPLY', n.math('MULTIPLY', n.math('MULTIPLY', body, puff), fade), dens)
    v = n('VolumePrincipled', {'Color': rgb(dark, dark * .95, dark * .9), 'Density': D, 'Anisotropy': .35})
    if fire: n.put(v.inputs['Emission Strength'], n.math('MULTIPLY', n.math('MULTIPLY', n.step(z, .16, .0), D), fire)); v.inputs['Emission Color'].default_value = rgb(1, .30, .05)
    n.put(n.out.inputs[1], v.outputs[0]); o.data.materials.append(n.m)
def light(x, y, z, e, c, r=.6): l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (x, y, z); sc.collection.objects.link(o)

# ---- the place: a street into a town that has been fought over
HERO = (3.3, 7.5); YAW = math.radians(-24 if not SIDE else -21); BIG = {10: 'heavy', 12: 'nm116', 14: 'heavy' if WIN else 'leo1'}.get(ARMY, 'tank' if ARMY in (0, 3, 5, 7, 8) else 'heavy'); big, small, air = f'{BIG}{ARMY}', f'ifv{ARMY}', f'heli{ARMY}'
ground(); litter(620 if WIN else 900); grass(1500 if WIN else 900)
hz = lambda x, y: height(x, y) - .05
def men(l):
    for (act, x, y, a) in l: load(f'{act.split(":")[0]}{ARMY}_{act.split(":")[1]}', x, y, a, height(x, y) - .06)
if WIN:
    t = load(big, *HERO, math.degrees(YAW), hz(*HERO) - (.16 if ARMY == 8 else 0), tur=-7, tilt=(1.0, -.6)); crew(t, BIG, (0, 3, 6 if not SIDE else 4)); i = load(small, -4.6, 21, -13, hz(-4.6, 21) - .02, tur=16, tilt=(-1, 1)); crew(i, 'ifv', (0, 1, 3)); t = load(big, 8.2, 25, -20, hz(8.2, 25), tur=9); crew(t, BIG, (1, 4)); load(small, 1.6, 40, -10, hz(1.6, 40)); load(big, -9, 46, -8, hz(-9, 46), tur=-8); load(air, 9.5, 58, -30, 23, tilt=(-9, 4)); load(air, 21, 92, -28, 31, tilt=(-8, 3)); flag(-3.4, 13.2, 9.6, turn=8)
    men([('rifle:stalk0.9', -1.5, 6.4, -14), ('rifle:walk2.2', -3.9, 8.6, -6), ('mgun:walk1.4', -.9, 10.6, -12), ('rifle:walk5.3', -6.3, 11.8, -16), ('rifle:stalk2.7', -7.9, 15.6, -8), ('rifle:walk3.9', -1.7, 16.2, -10), ('rifle:walk0.6', 3.6, 17.5, -14), ('mgun:walk4.4', -.2, 22, -8), ('rifle:walk2.2', 12.2, 20.5, -22), ('rifle:stalk4.6', 13.6, 23.5, -18), ('rifle:walk5.3', 3.6, 29, -12), ('rifle:walk0.6', 5.0, 32, -12), ('rifle:walk3.9', -1.2, 33, -8)])
else:
    load(big, *HERO, math.degrees(YAW), hz(*HERO) - .16, tur=19, burnt=True, tilt=(3.5, -5)); load(small, -4.6, 21, 40, hz(-4.6, 21) - .06, tur=50, burnt=True, tilt=(-3, 5)); load(big, 9.4, 28, -70, hz(9.4, 28), burnt=True, tur=-30); load(f'jeep{ARMY}', -7.6, 13.2, 118, hz(-7.6, 13.2) + .02, burnt=True, tilt=(4, 9)); flag(-3.4, 13.2, 8.4, turn=8); men([('rifle:rest0', -1.6, 8.4, 24), ('rifle:walk2.2', .4, 17.5, 172), ('rifle:walk5.3', -1.4, 19.4, 184), ('mgun:walk4.4', 1.6, 22.5, 176)])
    smoke(HERO[0] + .3, HERO[1] + 1.6, 1.15, 22, .20, 2.6, 60); light(HERO[0] + .2, HERO[1] + 1.0, 2.9, 900, (1, .42, .12)); smoke(-4.3, 21.6, 1.2, 26, .22, 2.0, 40); light(-4.3, 21.3, 2.7, 1100, (1, .42, .12))
for k, (n0, x, y, a, s) in enumerate((('inn0', -17.5, 24, 64, 1), ('house1', -11.5, 11, 58, 1), ('office0', -22, 44, 72, 1), ('church0', -11, 60, 34, 1.15), ('office2', 20.5, 38, -70, 1), ('house0', 14.5, 19, -58, 1), ('chalet1', 22, 60, -60, 1.1), ('inn1', 5, 82, -6, 1.1), ('panel0', -34, 84, 30, 1), ('stal0', 16, 126, -10, 1), ('panel1', 44, 96, -34, 1), ('panel2', -62, 112, 34, 1))): load(n0, x, y, a, -.25, s=s, burnt=k % 2 == 1 or not WIN)
smoke(-20, 74, 3.4, 58, .30, .34); smoke(24, 88, 4.4, 74, .30, .30); smoke(40, 80, 2.6, 46, .34, .30, 6)

# ---- light: a low sun behind the scene, the sky of the game around it, haze between
SUN = Vector((.62, -.80, -.20) if WIN else (.4, -.7, -.55)).normalized()
def sky():  # torn clouds under a last strip of light; where the sun stands they burn
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n = N.__new__(N); n.m = w; n.t = w.node_tree; n.t.nodes.clear(); out = n('OutputWorld'); d = n('TexCoord').outputs['Generated']; x = n('SeparateXYZ', {0: d}).outputs; up = n.math('MAXIMUM', x[2], 0.0); k = n.math('DIVIDE', 1.0, n.math('ADD', up, .16)); p = n('CombineXYZ', {0: n.math('MULTIPLY', x[0], k), 1: n.math('MULTIPLY', x[1], k), 2: .3 + ARMY * .7}).outputs[0]
    to = n.math('MAXIMUM', n('VectorMath', {0: d, 1: tuple(-SUN)}, operation='DOT_PRODUCT').outputs['Value'], 0.0); near = n.math('POWER', to, 9.0); core = n.math('POWER', to, 60.0); low = n.math('POWER', n.math('SUBTRACT', 1.0, up), 7.0)
    if WIN: air = n.mix(low, rgb(.045, .070, .115), rgb(.26, .22, .19)); air = n.mix(n.math('MULTIPLY', near, low), air, rgb(1.9, .86, .32)); air = n.mix(core, air, rgb(9, 4.6, 1.7))
    else: air = n.mix(low, rgb(.050, .060, .072), rgb(.17, .18, .19))
    big = n.noise(p, .55, 9, .62, off=2 + ARMY); fine = n.noise(p, 2.1, 7, .6, off=11); c = n.math('ADD', n.math('MULTIPLY', big, .78), n.math('MULTIPLY', fine, .22)); lid = n.step(c, .43, .56) if WIN else n.step(c, .30, .52); thick = n.step(c, .48, .68)
    dark, lit = (rgb(.020, .025, .036), rgb(.105, .098, .105)) if WIN else (rgb(.022, .025, .030), rgb(.12, .125, .13)); cl = n.mix(thick, lit, dark); cl = n.mix(n.math('MULTIPLY', near, n.math('SUBTRACT', 1.0, n.math('MULTIPLY', thick, .72))), cl, rgb(1.5, .60, .23) if WIN else rgb(.3, .3, .3)); f = n.math('MULTIPLY', lid, n.step(up, .015, .16)); b = n('Background', {'Color': n.mix(f, air, cl), 'Strength': float(os.environ.get('SKYE', 1.25 if WIN else 1.1))}); n.put(out.inputs[0], b.outputs[0])
sky()
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 8.5 if WIN else 1.0; sun.angle = math.radians(1.6 if WIN else 12); sun.color = (1, .66, .38) if WIN else (.72, .82, 1); o = bpy.data.objects.new('sun', sun); sc.collection.objects.link(o); o.rotation_euler = SUN.to_track_quat('-Z', 'Y').to_euler()
bpy.ops.mesh.primitive_cube_add(size=2, location=(4, 62, 24)); o = bpy.context.object; o.scale = (120, 78, 25); n = N('haze'); z = n('SeparateXYZ', {0: n('NewGeometry').outputs['Position']}).outputs[2]; n.put(n.out.inputs[1], n('VolumeScatter', {'Color': rgb(.95, .93, .9), 'Density': n.math('MULTIPLY', n.math('EXPONENT', n.math('MULTIPLY', z, -.085)), float(os.environ.get('HAZE', .0024 if WIN else .007))), 'Anisotropy': .62}).outputs[0]); o.data.materials.append(n.m)

f = bpy.data.lights.new('fill', 'AREA'); f.energy = 3600 if WIN else 1900; f.size = 9; f.color = (.72, .82, 1); o = bpy.data.objects.new('fill', f); o.location = (-4, -13, 6.5); o.rotation_euler = (Vector((4, 2, 1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); o.visible_glossy = False
if WIN: k = bpy.data.lights.new('key', 'AREA'); k.energy = 5200; k.size = 5; k.color = (1, .66, .38); o = bpy.data.objects.new('key', k); o.location = (-8.5, 1.0, 5.2); o.rotation_euler = (Vector((3.4, 6.6, 1.4)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c; c.location = (-1.2, -6.2, 1.75); c.rotation_euler = (Vector((.1, 10, 3.35)) - c.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 29; cam.dof.use_dof = True; cam.dof.focus_distance = 13.2; cam.dof.aperture_fstop = 4
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = WIDE; r.resolution_y = round(WIDE * 9 / 16); r.resolution_percentage = 100; y = sc.cycles; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 6; y.volume_bounces = 1; y.volume_step_rate = 2.0; y.volume_max_steps = 256; y.transparent_max_bounces = 12; y.sample_clamp_indirect = 6; y.caustics_reflective = y.caustics_refractive = False
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in p.devices]; y.device = 'GPU'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EXP', .35 if WIN else .6)); r.image_settings.file_format = 'PNG'; r.filepath = OUT; bpy.ops.render.render(write_still=True); print('DONE', OUT)
