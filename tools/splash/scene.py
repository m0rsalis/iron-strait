# The picture at the end of a match: the winner's armour in the mud at dusk under its flag, or what is left of it.
# usage: Blender -b --factory-startup -noaudio -P scene.py -- <dir with m/ and flagN.png> <army 0..7> <win|loss> <out.png> [width] [samples]
import bpy, sys, os, json, math, random
import numpy as np
from mathutils import Matrix, Vector, noise
A = sys.argv[sys.argv.index('--') + 1:]; DIR, ARMY, WIN, OUT = A[0], int(A[1]), A[2] == 'win', A[3]; WIDE = int(A[4]) if len(A) > 4 else 1280; SPP = int(A[5]) if len(A) > 5 else 64
PUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public'); SIDE = ARMY & 1; rnd = random.Random(5 + ARMY); sc = bpy.context.scene; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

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
def paint_mat(layer, kind, pal, burnt):  # the surface of a baked model
    key = (layer, kind, burnt)
    if key in MATS: return MATS[key]
    n = N(f'veh{key}'); uv = n('UVMap').outputs[0]; P = n('TexCoord').outputs['Object']; W = n('NewGeometry').outputs['Position']; z = n('SeparateXYZ', {0: W}).outputs[2]; col = n('Attribute', attribute_name='col').outputs[0]; camo = n('Attribute', attribute_name='camo').outputs[2]; avg = n('Attribute', attribute_name='avg').outputs[2]; ao = 1.0; bump = None
    fine = n.noise(P, 9, 6); grime = n.noise(P, 1.7, 5, off=3); dust = n.noise(P, 38, 3)
    if layer >= 0:
        c = n.img(f'{PUB}/models/skins/h{layer}c.webp', uv); m = n('SeparateColor', {0: n.img(f'{PUB}/models/skins/h{layer}m.webp', uv, True)}); t = n.img(f'{PUB}/models/skins/h{layer}n.webp', uv, True); q = n('SeparateColor', {0: t}); ao = m.outputs[0]; edge = n.math('SUBTRACT', n.math('MULTIPLY', m.outputs[1], 2.0), 1.0, clamp=True); nrm = n('NormalMap', {'Color': n('CombineColor', {0: q.outputs[0], 1: n.math('SUBTRACT', 1.0, q.outputs[1]), 2: 1.0}).outputs[0], 'Strength': .8}).outputs[0]; base = c.outputs[0]
        lum = n.math('DIVIDE', n('RGBToBW', {0: base}).outputs[0], n.math('MAXIMUM', avg, .02)); shade = n.math('MINIMUM', n.math('MAXIMUM', n.math('POWER', lum, .75), .42), 1.7)
    else: edge = 0.0; nrm = None; base = col; shade = 1.0
    w = n('VectorMath', {0: P, 1: n('VectorMath', {0: n('TexNoise', {'Vector': P, 'Scale': 1.4}).outputs[1], 1: (.35, .35, .35)}, operation='MULTIPLY').outputs[0]}).outputs[0]; k = rgb(*pal[0]); k = n.mix(n.step(n.noise(w, .62, 1, off=1), .50, .515), k, rgb(*pal[1])); k = n.mix(n.step(n.noise(w, .70, 1, off=7), .57, .585), k, rgb(*pal[3])); k = n.mix(n.step(n.noise(w, .66, 1, off=13), .56, .575), k, rgb(*pal[2])); k = n.mix(1.0, k, n('CombineColor', {0: shade, 1: shade, 2: shade}).outputs[0], 'MULTIPLY')
    rough = .55; metal = 0.0
    if kind == 'camo': b = k if layer < 0 else n.mix(camo, base, k)
    elif kind == 'track': b = n.mix(n.step(n('RGBToBW', {0: base}).outputs[0] if layer >= 0 else fine, .1, .8), rgb(.022, .019, .017), rgb(.085, .072, .06)); metal = .5; rough = .5
    elif kind == 'rubber': b = rgb(.018, .017, .016); rough = .8
    elif kind == 'glass': b = rgb(.01, .013, .016); rough = .06
    elif kind == 'steel': b = n.mix(.5, base, rgb(.16, .15, .14)); metal = .8; rough = .4
    else: b = base
    if burnt: b = n.mix(n.step(grime, .35, .65), rgb(.012, .011, .010), rgb(.075, .036, .018)); b = n.mix(n.step(fine, .52, .66), b, rgb(.11, .095, .085)); rough = .9; metal = 0
    else:
        if kind in ('camo', 'base'): b = n.mix(n.math('MULTIPLY', n.step(edge, .15, .6), .5) if layer >= 0 else 0.0, b, rgb(.15, .14, .12)); b = n.mix(n.math('MULTIPLY', n.step(n.math('ADD', n.math('MULTIPLY', edge, .5), n.math('MULTIPLY', fine, .6)), .56, .64), .8) if layer >= 0 else 0.0, b, rgb(.045, .030, .022)); b = n.mix(n.math('MULTIPLY', n.step(grime, .42, .70), .55), b, n.mix(.5, b, rgb(.03, .025, .02)))
        mud = n.step(n.math('ADD', n.math('ADD', n.math('MULTIPLY', z, -.62), n.math('MULTIPLY', grime, 1.3)), n.math('MULTIPLY', fine, .55)), .12, .46); b = n.mix(n.math('MULTIPLY', mud, .92), b, n.mix(dust, rgb(.060, .043, .028), rgb(.17, .125, .082))) if kind != 'glass' else b; rough = n.math('ADD', rough, n.math('MULTIPLY', n.math('SUBTRACT', dust, .5), .5)) if kind != 'glass' else rough
        rough = n.math('MULTIPLY', rough, n('MapRange', {'Value': n.noise(P, 2.6, 4, off=20), 'From Min': .38, 'From Max': .6, 'To Min': .42, 'To Max': 1.1}).outputs[0]) if kind != 'glass' else rough  # wet in places
    b = n.mix(1.0, b, n('CombineColor', {0: ao, 1: ao, 2: ao}).outputs[0], 'MULTIPLY') if layer >= 0 else b
    bp = n('Bump', {'Strength': .25, 'Distance': .02, 'Height': n.math('ADD', fine, n.math('MULTIPLY', dust, .35))}); nrm and n.put(bp.inputs['Normal'], nrm)
    n.put(n.out.inputs[0], n('BsdfPrincipled', {'Base Color': b, 'Roughness': rough, 'Metallic': metal, 'Normal': bp}).outputs[0]); MATS[key] = n.m; return n.m

# ---- models of the game
def load(name, x, y, yaw, z=0, tur=0, s=1, burnt=False, tilt=(0, 0), tail=''):
    J = json.load(open(f'{DIR}/m/{name}.json')); raw = open(f'{DIR}/m/{name}.bin', 'rb').read(); F = lambda r, d=np.float32: np.frombuffer(raw, d, r[1], r[0]); root = bpy.data.objects.new(name, None); sc.collection.objects.link(root); root.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(tilt[0]), 4, 'X') @ Matrix.Rotation(math.radians(tilt[1]), 4, 'Y') @ Matrix.Scale(s, 4)
    for p in J['parts']:
        if p['spin'] == 'load': continue
        ix = F(p['ix'], np.uint32).reshape(-1, 3); pos = F(p['pos']).reshape(-1, 3); nor = F(p['nor']).reshape(-1, 3); col = F(p['col']).reshape(-1, 3); mt = F(p['mat']).reshape(-1, 4); ed = F(p['edge']); uv = F(p['uv']).reshape(-1, 3); c = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
        me = bpy.data.meshes.new(name); me.from_pydata(c(pos).tolist(), [], ix.tolist()); hero = np.round(mt[:, 3]) == 9; fl = np.round(mt[:, 3]).astype(int); kd = np.where(hero, np.floor(ed + .5), 0).astype(int)
        L = me.uv_layers.new(name='UVMap'); vi = ix.reshape(-1); L.data.foreach_set('uv', np.stack([uv[vi, 0], 1 - uv[vi, 1]], 1).astype(np.float32).ravel())
        a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); cc = col if not hero.any() else np.where(hero[:, None], 1, col); a.data.foreach_set('color', np.concatenate([np.clip(cc, 0, 1), np.ones((len(cc), 1))], 1).astype(np.float32).ravel())
        for k, v in (('camo', np.where(hero, col[:, 0], 0)), ('avg', np.where(hero, col[:, 1], .2))): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
        names, idx = [], np.zeros(len(ix), np.int32); key = [(int(uv[i, 2]), ('camo', 'track', 'rubber', 'glass', 'steel', 'canvas')[min(k, 5)]) if h else (-1, 'camo' if f in (1, 2) else 'glass' if f == 3 else 'track' if f == 5 else 'base') for i, h, f, k in zip(ix[:, 0], hero[ix[:, 0]], fl[ix[:, 0]], kd[ix[:, 0]])]
        for i, q in enumerate(key):
            if q not in names: names.append(q)
            idx[i] = names.index(q)
        for q in names: me.materials.append(paint_mat(q[0], q[1], J['paint'], burnt))
        me.polygons.foreach_set('material_index', idx); me.polygons.foreach_set('use_smooth', np.ones(len(ix), bool)); me.update(); 
        try: me.normals_split_custom_set_from_vertices(c(nor).tolist())
        except Exception as e: print('normals', e)
        o = bpy.data.objects.new(name + (p['spin'] or 'hull'), me); sc.collection.objects.link(o); o.parent = root; pv = p['pivot']; o.matrix_local = Matrix.Translation((pv[0], -pv[2], pv[1])) @ Matrix.Rotation(math.radians(tur if p['spin'] == 'tur' else rnd.uniform(0, 90) if p['spin'] == 'rotor' else 0), 4, 'Z')
    return root

# ---- the ground: churned mud with water standing in it
def height(x, y): v = Vector((x * .16, y * .16, 3 + ARMY)); h = noise.fractal(v, 1.0, 2.0, 4) * .20 + noise.fractal(v * 6, .9, 2.0, 4) * .05 + abs(noise.noise(v * 22)) * .03; return h
RUTS = [(4.6, -26, 26, 1.38), (4.6, -26, 26, -1.38)]
def ground():
    nx, ny = 700, 900; X = np.linspace(-42, 46, nx); t = np.linspace(0, 1, ny); Y = -9 + 130 * t ** 2.1; V = []; f = []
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

# ---- the place
HERO = (4.1, 1.6); YAW = math.radians(-34 if not SIDE else -30); big, small, air = ('tank0' if ARMY in (0,) else 'heavy0'), 'ifv0', 'heli0'
if SIDE: big, small, air = ('tank1' if ARMY == 3 else 'heavy1'), 'ifv1', 'heli1'
name = lambda k: f'{k[:-1]}{ARMY}'
big, small, air = name(big), name(small), name(air); ground(); litter(520 if WIN else 800); grass(2600 if WIN else 900)
hz = lambda x, y: height(x, y) - .05
if WIN:
    load(big, *HERO, math.degrees(YAW), hz(*HERO), tur=-9, tilt=(1.2, -.8)); load(small, -5.6, 15, -16, hz(-5.6, 15) - .02, tur=14, tilt=(-1, 1)); load(big, 12.6, 21, -24, hz(12.6, 21), tur=6); load(small, 2.0, 38, -12, hz(2, 38)); load(big, -11.5, 40, -10, hz(-11.5, 40), tur=-8); load(air, 13.5, 44, -30, 18.5, tilt=(-9, 4)); load(air, 27, 78, -28, 25, tilt=(-8, 3)); flag(-3.1, 8.6, 9.3, turn=8)
else:
    load(big, *HERO, math.degrees(YAW), hz(*HERO) - .16, tur=16, burnt=True, tilt=(3.5, -5)); load(small, -5.6, 15, 40, hz(-5.6, 15) - .06, tur=50, burnt=True, tilt=(-3, 5)); load(big, 12.6, 23, -70, hz(12.6, 23), burnt=True, tur=-30); flag(-3.1, 8.6, 8.2, turn=8)
    smoke(HERO[0] + .4, HERO[1] + 1.4, 1.15, 20, .20, 2.6, 60); light(HERO[0] + .2, HERO[1] + 1.0, 2.7, 900, (1, .42, .12)); smoke(-5.3, 15.6, 1.2, 24, .22, 2.0, 40); light(-5.3, 15.3, 2.6, 1100, (1, .42, .12))
for k, (n0, x, y, a, s) in enumerate((('panel0', -36, 84, 24, 1), ('stal0', -9, 104, -8, 1), ('church0', 17, 74, 28, 1.25), ('panel2', 42, 98, -26, 1), ('stal0', 68, 84, 14, 1), ('shop1', -52, 66, 40, 1.3))): load(n0, x, y, a, -.4, s=s, burnt=k % 2 == 0 or not WIN, tilt=(rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
smoke(-26, 88, 3.4, 58, .30, .32); smoke(26, 104, 4.4, 74, .30, .28); smoke(50, 86, 2.6, 46, .34, .30, 6)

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

f = bpy.data.lights.new('fill', 'AREA'); f.energy = 2300 if WIN else 1500; f.size = 9; f.color = (.72, .82, 1); o = bpy.data.objects.new('fill', f); o.location = (-4, -13, 6.5); o.rotation_euler = (Vector((4, 2, 1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); o.visible_glossy = False
if WIN: k = bpy.data.lights.new('key', 'AREA'); k.energy = 3000; k.size = 5; k.color = (1, .66, .38); o = bpy.data.objects.new('key', k); o.location = (-8.5, -2.5, 4.6); o.rotation_euler = (Vector((4.4, 1.2, 1.5)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c; c.location = (-.6, -8.6, 1.25); c.rotation_euler = (Vector((.35, 8, 3.2)) - c.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 27; cam.dof.use_dof = True; cam.dof.focus_distance = 10.2; cam.dof.aperture_fstop = 2.8
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = WIDE; r.resolution_y = round(WIDE * 9 / 16); r.resolution_percentage = 100; y = sc.cycles; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 6; y.volume_bounces = 1; y.volume_step_rate = 2.0; y.volume_max_steps = 256; y.transparent_max_bounces = 12; y.sample_clamp_indirect = 6; y.caustics_reflective = y.caustics_refractive = False
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in p.devices]; y.device = 'GPU'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EXP', 0)); r.image_settings.file_format = 'PNG'; r.filepath = OUT; bpy.ops.render.render(write_still=True); print('DONE', OUT)
