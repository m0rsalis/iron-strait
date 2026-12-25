# Full-detail original -> game model with everything baked in: colour, relief, shading in gaps, worn edges.
# usage: Blender -b --factory-startup -noaudio -P hero.py -- <hiDir> <outDir> name...
import bpy, sys, json, os, math, time, random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; HI, OUT, NAMES = A[0], A[1], A[2:]; os.makedirs(OUT, exist_ok=True)

def mesh(name, P, I, U=None, N=None):
    me = bpy.data.meshes.new(name); me.from_pydata([], [], []) ; n = len(I) // 3
    me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(len(I)); me.loops.foreach_set('vertex_index', I); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n, dtype=np.int32) * 3); me.polygons.foreach_set('loop_total', np.full(n, 3, np.int32))
    if U is not None: me.uv_layers.new(name='src').data.foreach_set('uv', np.stack([U[I, 0], 1 - U[I, 1]], 1).ravel())
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(n, bool)); return me
def obj(name, me): o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def only(*os_):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[-1]

class Mat:  # one source material that can show any of the baked quantities as plain light
    def __init__(s, d, g):
        m = s.m = bpy.data.materials.new(g['f']); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; N.clear(); s.T = T; s.g = g
        s.out = N.new('ShaderNodeOutputMaterial'); s.em = N.new('ShaderNodeEmission'); s.bs = N.new('ShaderNodeBsdfDiffuse'); uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'src'
        def tex(f, col):
            t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(d, f), check_existing=True); t.image.colorspace_settings.name = 'sRGB' if col else 'Non-Color'; L.new(uv.outputs[0], t.inputs[0]); return t.outputs[0]
        fac = g['fac'][:3] + [1]; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = (1, 1, 1, 1); mx.inputs[7].default_value = fac
        if g['base']: L.new(tex(g['base'], True), mx.inputs[6])
        elif g['vc']: a = N.new('ShaderNodeAttribute'); a.attribute_name = 'col'; L.new(a.outputs[0], mx.inputs[6])
        s.col = mx.outputs[2]; s.nrm = None
        if g['nor']: nm = N.new('ShaderNodeNormalMap'); nm.uv_map = 'src'; L.new(tex(g['nor'], False), nm.inputs[1]); s.nrm = nm.outputs[0]; L.new(s.nrm, s.bs.inputs['Normal'])
        if g['mr']: sp = N.new('ShaderNodeSeparateColor'); L.new(tex(g['mr'], False), sp.inputs[0]); s.rgh = sp.outputs[1]
        else: v = N.new('ShaderNodeValue'); v.outputs[0].default_value = .8; s.rgh = v.outputs[0]
        def ao(d, k): a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = d; a.samples = k; return a.outputs['AO']
        cb = N.new('ShaderNodeCombineColor'); L.new(ao(1.3, 16), cb.inputs[0]); L.new(ao(.10, 10), cb.inputs[1])
        ge = N.new('ShaderNodeNewGeometry'); bv = N.new('ShaderNodeBevel'); bv.samples = 8; bv.inputs[0].default_value = .022; dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; L.new(bv.outputs[0], dt.inputs[0]); L.new(ge.outputs['Normal'], dt.inputs[1]); L.new(dt.outputs['Value'], cb.inputs[2]); s.dat = cb.outputs[0]
        s.show('col')
    def show(s, k):
        L = s.T.links
        if k == 'nor': L.new(s.bs.outputs[0], s.out.inputs[0]); return
        L.new({'col': s.col, 'dat': s.dat, 'rgh': s.rgh}[k], s.em.inputs[0]); L.new(s.em.outputs[0], s.out.inputs[0])

def low_mesh(hs, want, scan, pre=None):
    # everything of one part in one piece, welded, thinned out, unseen faces gone
    bpy.ops.object.select_all(action='DESELECT'); cp = []
    for h in hs:
        if pre: o = pre(h)
        else: o = h.copy(); o.data = h.data.copy(); bpy.context.scene.collection.objects.link(o)
        if o: cp.append(o)
    only(*cp); bpy.ops.object.join() if len(cp) > 1 else None; o = bpy.context.view_layer.objects.active; o.name = 'low'
    if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    m = o.modifiers.new('w', 'WELD'); m.merge_threshold = .0015; bpy.ops.object.modifier_apply(modifier='w'); n0 = len(o.data.polygons)
    def thin(t):
        # big plain pieces (armour plates) already have few triangles and lose their shape first: only the dense pieces get thinner
        nonlocal o
        n = len(o.data.polygons)
        if n <= t * 1.03: return
        me = o.data; F = np.empty(n * 3, np.int32); me.loops.foreach_get('vertex_index', F); F = F.reshape(-1, 3); ar = np.empty(n); me.polygons.foreach_get('area', ar); lb = np.arange(len(me.vertices))
        while True:
            q = lb[F].min(1); l2 = lb.copy(); [np.minimum.at(l2, F[:, k], q) for k in range(3)]; l2 = l2[l2]
            if (l2 == lb).all(): break
            lb = l2
        _, c = np.unique(lb[F[:, 0]], return_inverse=True); k = np.bincount(c); a = np.bincount(c, ar); od = np.argsort(k / (a + 1e-6)); keep = np.zeros(len(k), bool); keep[od[np.cumsum(k[od]) < t * .45]] = True; kf = keep[c]; nk = int(kf.sum())
        if nk:
            only(o); me.polygons.foreach_set('select', kf); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); me.polygons.foreach_set('select', kf); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT'); pl = [x for x in bpy.context.selected_objects if x is not o][0]
        only(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, max(.001, (t - nk) / (n - nk))); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
        if nk: only(pl, o); bpy.ops.object.join()
        print(f'      kept {nk}, thinned {n - nk} to {len(o.data.polygons) - nk}', flush=True)
    if not pre: thin(max(want * 3.2, 150000))
    me = o.data; n = len(me.polygons)
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); t = BVHTree.FromPolygons([tuple(v) for v in co], [tuple(p.vertices) for p in me.polygons], epsilon=0)
    dirs = [Vector((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))) for e in (.72, .35, 1.15, .04) for a in [k * math.pi / 5 + e for k in range(10)]]
    dead = np.zeros(n, bool); flip = np.zeros(n, bool); rc = t.ray_cast
    for i, p in enumerate(me.polygons):
        nn = p.normal; hit = True; back = False  # panels modelled inside out are turned round, not dropped
        # a big panel can have a hatch over its middle and still show everywhere else: look from many points of it
        m = min(48, int(p.area / .012)); pts = [p.center]
        if m: v = [Vector(co[k]) for k in p.vertices]; pts += [v[0] * (1 - math.sqrt(a)) + v[1] * (math.sqrt(a) * (1 - b)) + v[2] * (math.sqrt(a) * b) for a, b in (((q + .5) / m, (q * .618034) % 1) for q in range(m))]
        for c, d in ((c, d) for c in pts for d in (dirs if len(pts) == 1 else dirs[::3])):
            s = d.dot(nn)
            if s > -.02 and s < .02 or (s < 0 and back): continue
            if rc(c + d * .004, d)[0] is None:
                if s > 0: hit = False; break
                back = True
        dead[i] = hit and not back; flip[i] = hit and back
    if flip.sum() or (dead.sum() and dead.mean() < .92):
        import bmesh; b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); [f.normal_flip() for f, x in zip(b.faces, flip) if x]; bmesh.ops.delete(b, geom=[f for f, x in zip(b.faces, dead) if x], context='FACES'); b.to_mesh(me); b.free()
    n1 = len(me.polygons); only(o); thin(want * (1.7 if pre else 1)); print(f'    {n0} -> visible {n1} (turned {int(flip.sum())}) of {n} -> {len(o.data.polygons)}')
    only(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38)); return o

def run(name):
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.use_denoising = False
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(x, 'use', x.type == 'METAL') for x in p.devices]; sc.cycles.device = 'GPU'
    d = os.path.join(HI, name); J = json.load(open(d + '/hi.json')); R = J['res'] * 2; parts = {}; mats = []; rd = lambda f, e, t: np.fromfile(f'{d}/{f}.{e}', t)
    for g in J['groups']:
        P = rd(g['f'], 'p', np.float32).reshape(-1, 3); I = rd(g['f'], 'i', np.uint32).astype(np.int32); me = mesh(g['f'], P, I, rd(g['f'], 'u', np.float32).reshape(-1, 2)); M = Mat(d, g); mats.append(M); me.materials.append(M.m)
        if g['vc']: c = rd(g['f'], 'c', np.float32).reshape(-1, 3); a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1), np.float32)], 1).ravel())
        a = me.attributes.new('kind', 'INT', 'FACE'); a.data.foreach_set('value', np.full(len(I) // 3, g['kind'], np.int32))
        if g['hasN']: N = rd(g['f'], 'n', np.float32).reshape(-1, 3); me.normals_split_custom_set_from_vertices([tuple(v) for v in N])
        parts.setdefault(g['part'], []).append(obj('hi_' + g['f'], me))
    n = {k: sum(len(o.data.polygons) for o in v) for k, v in parts.items()}; area = {k: sum(sum(q.area for q in o.data.polygons) for o in v) for k, v in parts.items()}; w = {k: n[k] ** .4 * area[k] ** .6 * (1 if k == 'hull' else 3.2) for k in n}; ws = sum(w.values())
    kd_ = {g['f']: g['kind'] for g in J['groups']}
    def pre(h):
        f = h.name[3:].split('.')[0]; P = rd(f, 'lp', np.float32).reshape(-1, 3); I = rd(f, 'li', np.uint32).astype(np.int32)
        if not len(I): return None
        me = mesh('l_' + f, P, I); a = me.attributes.new('kind', 'INT', 'FACE'); a.data.foreach_set('value', np.full(len(I) // 3, kd_[f], np.int32)); return obj('l_' + f, me)
    has = os.path.exists(f"{d}/{J['groups'][0]['f']}.lp"); lows = {k: low_mesh(v, min(n[k], J['tris'] * w[k] / ws), J['scan'], pre if has else None) for k, v in parts.items()}
    for o in lows.values():
        o.data.materials.clear()
        for l in list(o.data.uv_layers): o.data.uv_layers.remove(l)
        o.data.uv_layers.new(name='uv')
    only(*lows.values()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=0, area_weight=.2, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=1.6 / J['res'], shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); print(f'    uv {time.time() - t0:.0f}s')
    ti = bpy.data.materials.new('target'); ti.use_nodes = True; tn = ti.node_tree.nodes.new('ShaderNodeTexImage'); ti.node_tree.nodes.active = tn; [o.data.materials.append(ti) for o in lows.values()]
    gr = obj('ground', mesh('ground', np.array([[-20, -.02, -20], [20, -.02, -20], [20, -.02, 20], [-20, -.02, 20]], np.float32), np.array([0, 2, 1, 0, 3, 2], np.int32))); sc.render.bake.use_selected_to_active = True; sc.render.bake.use_clear = False; sc.render.bake.margin = 6; sc.render.bake.normal_g = 'POS_Y'; ext = J.get('ext') or (.05 if J['scan'] else .04); sc.render.bake.cage_extrusion = ext; sc.render.bake.max_ray_distance = ext * 2.5
    for k, spp in (('col', 4), ('nor', 4), ('dat', 9), ('rgh', 2)):
        r = R if k in ('col', 'nor') else J['res']; im = bpy.data.images.new(k, r, r, alpha=False, float_buffer=False); im.colorspace_settings.name = 'sRGB' if k == 'col' else 'Non-Color'; im.generated_color = {'col': (.2, .2, .2, 1), 'nor': (.5, .5, 1, 1), 'dat': (1, 1, 1, 1), 'rgh': (.8, .8, .8, 1)}[k]; tn.image = im; sc.cycles.samples = spp; [m.show(k) for m in mats]
        for pn, lo in lows.items():
            for q, v in parts.items():
                for o in v: o.hide_render = q != pn and not (k == 'dat' and pn != 'hull' and q == 'hull')
            for q in lows.values(): q.hide_render = q is not lo
            gr.hide_render = k != 'dat'; only(*parts[pn], lo); bpy.ops.object.bake(type='NORMAL' if k == 'nor' else 'EMIT')
        im.filepath_raw = f'{OUT}/{name}_{k}.png'; im.file_format = 'PNG'; im.save(); print(f'    {k} {time.time() - t0:.0f}s', flush=True)
    J2 = {'name': name, 'res': R, 'parts': {}}
    for pn, o in lows.items():
        me = o.data; me.calc_loop_triangles(); nl = len(me.loops); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); uv = np.empty(nl * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); kd = np.empty(len(me.polygons), np.int32); me.attributes['kind'].data.foreach_get('value', kd); lt = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', lt); pi = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('polygon_index', pi); kl = np.zeros(nl, np.float32); kl[lt] = np.repeat(kd[pi], 3)
        uv[:, 1] = 1 - uv[:, 1]; V = np.concatenate([co, no, uv, kl[:, None]], 1).astype(np.float32); key = np.round(V * [5e3] * 1).astype(np.int64) if False else np.concatenate([np.round(co * 5000), np.round(no * 60), np.round(uv * 16384), kl[:, None]], 1).astype(np.int64); _, fi, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); V[fi].tofile(f'{OUT}/{name}_{pn}.v'); inv.ravel()[lt].astype(np.uint32).tofile(f'{OUT}/{name}_{pn}.i'); J2['parts'][pn] = [len(fi), len(lt) // 3]
    json.dump(J2, open(f'{OUT}/{name}.json', 'w')); print('HERO', name, J2['parts'], f'{time.time() - t0:.0f}s', flush=True)
for n in NAMES: run(n)
