# Takes the buildings of bld.mjs, drops what nobody can see, and bakes the shade in corners plus worn edges into one small sheet each.
# usage: Blender -b --factory-startup -noaudio -P bldbake.py -- <dir> name...
import bpy, sys, os, math, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; DIR, NAMES = A[0], A[1:]; RES = 1024; SMALL = .17
def only(*o_): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in o_]; bpy.context.view_layer.objects.active = o_[-1]
def mk(name, P, F):
    me = bpy.data.meshes.new(name); n = len(F); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n, dtype=np.int32) * 3); me.polygons.foreach_set('loop_total', np.full(n, 3, np.int32)); me.update(calc_edges=True); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def run(name):
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(x, 'use', x.type == 'METAL') for x in p.devices]; sc.cycles.device = 'GPU'
    rd = lambda e, t, k: np.fromfile(f'{DIR}/{name}.{e}', t).reshape(-1, k); P, N, U, X, F = rd('p', np.float32, 3), rd('n', np.float32, 3), rd('u', np.float32, 2), rd('x', np.float32, 3), rd('i', np.uint32, 3).astype(np.int64)
    ar = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2; F = F[ar > 1e-6]; ar = ar[ar > 1e-6]; n = len(F)
    # the ground closes everything from below
    G = len(P); PG = np.concatenate([P, [[-40, -.01, -40], [40, -.01, -40], [40, -.01, 40], [-40, -.01, 40]]]); FG = np.concatenate([F, [[G, G + 2, G + 1], [G, G + 3, G + 2]]]); t = BVHTree.FromPolygons([tuple(map(float, v)) for v in PG], [tuple(map(int, f)) for f in FG], epsilon=0); rc = t.ray_cast
    dirs = [Vector((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))) for e in (.72, .35, 1.2, .06) for a in [k * math.pi / 5 + e for k in range(10)]]
    alive = np.zeros(n, bool); turned = np.zeros(n, bool)
    for i in range(n):
        a, b, c = P[F[i, 0]], P[F[i, 1]], P[F[i, 2]]; g = np.cross(b - a, c - a); g = Vector((g / np.linalg.norm(g)).tolist()); m = min(40, int(ar[i] / .03)); pts = [(a + b + c) / 3] + [a * (1 - math.sqrt(u)) + b * (math.sqrt(u) * (1 - v)) + c * (math.sqrt(u) * v) for u, v in (((q + .5) / m, (q * .618034) % 1) for q in range(m))]; back = False
        for q in pts:
            q = Vector(q.tolist())
            for d in dirs:
                s = d.dot(g)
                if abs(s) < .02 or (s < 0 and back): continue
                if rc(q + d * .003, d)[0] is None:
                    if s > 0: alive[i] = True; break
                    back = True
            if alive[i]: break
        if not alive[i] and back: turned[i] = True
    bad = ar[turned].sum(); F[turned] = F[turned][:, ::-1]; keep = alive | turned; F = F[keep]; tn = turned[keep]; sz = X[F[:, 0], 2]; sm = sz < SMALL; L = F.reshape(-1); no = N[L].copy(); no[np.repeat(tn, 3)] *= -1
    # shade of the narrow faces: measured at their corners, no texture needed
    S = np.flatnonzero(np.repeat(sm, 3)); ao = np.ones(len(L), np.float32); cen = np.repeat(P[F].mean(1), 3, 0); hem = [Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)) for z, a in (((k + .5) / 20, k * 2.39996) for k in range(20))]; memo = {}
    for l in S:
        q = P[L[l]] * .9 + cen[l] * .1; nn = Vector(no[l].tolist()).normalized(); key = (tuple(np.round(q, 2)), tuple(np.round(nn, 1))); v = memo.get(key)
        if v is None:
            rot = nn.to_track_quat('Z', 'Y'); o_ = Vector(q.tolist()) + nn * .012; h = 0
            for d in hem: r = rc(o_, rot @ d, 1.3)[3]; h += 1 if r is None else min(1, r / 1.3) ** .6
            v = memo[key] = h / len(hem)
        ao[l] = v
    # the broad faces share one sheet
    if sm.all(): # nothing but small faces (PLAIN in dug.mjs): no sheet
        V = np.concatenate([P[L], no, U[L], np.full((len(L), 2), -1, np.float32), ao[:, None], X[L][:, :2], np.repeat(sz, 3)[:, None]], 1).astype(np.float32); V.tofile(f'{DIR}/{name}.v'); print('BLD', name, f'seen {len(F)} of {n}, inside out {int(tn.sum())} ({bad:.1f} m2), no sheet, {time.time() - t0:.0f}s', flush=True); return
    W = np.flatnonzero(~sm); q_, inv = np.unique(np.round(P[F[W]].reshape(-1, 3), 3), axis=0, return_inverse=True); FW = inv.reshape(-1, 3); ok = (FW[:, 0] != FW[:, 1]) & (FW[:, 1] != FW[:, 2]) & (FW[:, 0] != FW[:, 2]); W, FW = W[ok], FW[ok]; lo = mk('low', q_, FW); me = lo.data; assert len(me.polygons) == len(W); me.uv_layers.new(name='uv'); only(lo)
    # full scene for the measurement: everything that is left, plus the ground
    hi = mk('all', PG, np.concatenate([F, [[G, G + 2, G + 1], [G, G + 3, G + 2]]])); only(lo)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=1.4 / RES, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); assert len(me.polygons) == len(W)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); err = np.abs(co.reshape(-1, 3)[vi] - P[F[W]].reshape(-1, 3)).max(); assert err < .002, err
    m = bpy.data.materials.new('m'); m.use_nodes = True; T = m.node_tree; Nn, Ln = T.nodes, T.links; Nn.clear(); out = Nn.new('ShaderNodeOutputMaterial'); em = Nn.new('ShaderNodeEmission'); Ln.new(em.outputs[0], out.inputs[0]); cb = Nn.new('ShaderNodeCombineColor'); Ln.new(cb.outputs[0], em.inputs[0])
    for k, (d, s) in enumerate(((1.6, 16), (.22, 12))): a = Nn.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = d; a.samples = s; Ln.new(a.outputs['AO'], cb.inputs[k])
    ge = Nn.new('ShaderNodeNewGeometry'); bv = Nn.new('ShaderNodeBevel'); bv.samples = 10; bv.inputs[0].default_value = .06; dt = Nn.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; Ln.new(bv.outputs[0], dt.inputs[0]); Ln.new(ge.outputs['Normal'], dt.inputs[1]); Ln.new(dt.outputs['Value'], cb.inputs[2])
    im = bpy.data.images.new('b', RES, RES, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (1, 1, 1, 1); tn_ = Nn.new('ShaderNodeTexImage'); tn_.image = im; Nn.active = tn_; lo.data.materials.append(m); hi.hide_render = False
    sc.cycles.samples = 12; sc.render.bake.margin = 4; sc.render.bake.use_clear = False; lo.location = (0, 0, 0); only(lo)
    # the broad faces themselves are part of the full scene, so that copy only keeps the narrow ones and the ground
    bpy.data.objects.remove(hi); hi = mk('rest', PG, np.concatenate([F[sm], [[G, G + 2, G + 1], [G, G + 3, G + 2]]])); only(lo); bpy.ops.object.bake(type='EMIT'); im.filepath_raw = f'{DIR}/{name}_ao.png'; im.file_format = 'PNG'; im.save()
    au = np.full((len(L), 2), -1, np.float32); wl = (W[:, None] * 3 + np.arange(3)).reshape(-1); uv = uv.reshape(-1, 2); uv[:, 1] = 1 - uv[:, 1]; au[wl] = uv
    V = np.concatenate([P[L], no, U[L], au, ao[:, None], X[L][:, :2], np.repeat(sz, 3)[:, None]], 1).astype(np.float32); V.tofile(f'{DIR}/{name}.v'); cov = 0
    print('BLD', name, f'seen {len(F)} of {n}, inside out {int(tn.sum())} ({bad:.1f} m2), broad {len(W)}, {time.time() - t0:.0f}s', flush=True)
for x in NAMES: run(x)
