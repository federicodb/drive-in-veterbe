# Alberi e cespugli leggeri per giardini, viali e boschi. uso: bl.sh -P verde.py -- <uscita.glb>
# Per ogni specie: _a (vicino) e _b (lontano). Chioma a masse di foglie fuse in una maglia sola e chiusa (nessun piano trasparente sovrapposto);
# nel colore di vertice: R = luce ambiente cotta (raggi verso il cielo), G = 1 chioma / 0 tronco, B = tinta della massa.
import bpy, bmesh, sys, math, random, numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
OUT = sys.argv[sys.argv.index('--') + 1:][0]
bpy.ops.wm.read_factory_settings(use_empty=True)
V = Vector
def masse(n, f):                                   # [(centro, raggio)]
    return [f(i / max(1, n - 1)) for i in range(n)]
def specie(nome, seme):
    R = random.Random(seme); u = lambda a, b: R.uniform(a, b); g = lambda: u(0, 6.2832)
    if nome == 'latifoglia':                       # leccio, tiglio: chioma tonda, raggio 1 a quota 1.75
        M = [(V((0, 0, 1.75)), .62)] + [(V((math.cos(a) * r * .62, math.sin(a) * r * .62, 1.75 + z * .52)), u(.34, .46)) for a, r, z in ((g(), math.sqrt(1 - z * z), z) for z in np.linspace(-.75, .95, 15))]; return M, (.05, 1.5), 3
    if nome == 'cipresso': return [(V((u(-.04, .04), u(-.04, .04), .35 + t * 3.5)), max(.10, .36 * max(0, math.sin(min(1, .25 + t * .72) * 3.1416)) ** .7)) for t in np.linspace(0, 1, 12)], (.05, .5), 3
    if nome == 'pino':                             # pino domestico: ombrello alto
        M = [(V((math.cos(a) * r, math.sin(a) * r, 2.55 + .18 * (1 - r) + u(-.04, .06))), u(.27, .36)) for a, r in ((k * 2.39996, .82 * math.sqrt(k / 17)) for k in range(18))]; return M, (.045, 2.5), 3
    if nome == 'olivo': return [(V((math.cos(a) * r, math.sin(a) * r, 1.25 + u(-.22, .34))), u(.28, .42)) for a, r in ((g(), u(.15, .68)) for _ in range(12))], (.075, 1.0), 3
    return [(V((math.cos(a) * r, math.sin(a) * r, .42 + u(-.12, .18))), u(.34, .5)) for a, r in ((g(), u(.1, .55)) for _ in range(8))], None, 3
def chioma(M, voxel, tri, rug):
    bm = bmesh.new()
    for c, r in M:
        q = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
        for v in q['verts']: v.co += c
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; bpy.ops.object.modifier_apply(modifier='r')
    for v in me.vertices: n = v.normal.copy(); v.co += n * rug * (noise.noise(v.co * 5.2) + .6 * noise.noise(v.co * 11.))
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tri / max(1, sum(len(p.vertices) - 2 for p in me.polygons))); bpy.ops.object.modifier_apply(modifier='d'); return o
def tronco(o, t, lati):
    if not t: return 0
    r, h = t; bm = bmesh.new(); bm.from_mesh(o.data); n = len(bm.verts); A = [[bm.verts.new((math.cos(k / lati * 6.2832) * q, math.sin(k / lati * 6.2832) * q, z)) for k in range(lati)] for q, z in ((r * 1.35, -.12), (r * .85, h * .45), (r * .6, h))]
    for a, b in zip(A, A[1:]):
        for k in range(lati): bm.faces.new((a[k], a[(k + 1) % lati], b[(k + 1) % lati], b[k]))
    bm.to_mesh(o.data); bm.free(); return n
for nome in ('latifoglia', 'cipresso', 'pino', 'olivo', 'cespuglio'):
    for liv, vox, tri, lati in (('a', .055, 460 if nome != 'cespuglio' else 220, 6), ('b', .09, 96 if nome != 'cespuglio' else 48, 3)):
        M, t, _ = specie(nome, 11); o = chioma(M, vox, tri, .085); n0 = tronco(o, t, lati) or len(o.data.vertices); me = o.data; me.name = o.name = nome + '_' + liv
        for p in me.polygons: p.use_smooth = True
        me.update(); bv = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); rn = random.Random(5); D = []
        while len(D) < 48:
            d = V((rn.gauss(0, 1), rn.gauss(0, 1), rn.gauss(0, 1))).normalized()
            if d.z > -.15: D.append(d)
        zc = sum((c for c, _ in M), V()) / len(M)
        for i, v in enumerate(me.vertices):
            n = v.normal; s = w = 0
            for d in D:
                k = n.dot(d)
                if k > .05: w += k; s += k * (bv.ray_cast(v.co + n * .02, d, 1.2)[0] is None)
            j = min(range(len(M)), key=lambda q: (v.co - M[q][0]).length - M[q][1]); at.data[i].color = (.25 + .75 * s / max(w, 1e-3), 1. if i < n0 else 0., ((j * 37) % 11) / 10, 1.)
        print(o.name, 'triangoli', sum(len(p.vertices) - 2 for p in me.polygons)); o.select_set(False)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_texcoords=False)
