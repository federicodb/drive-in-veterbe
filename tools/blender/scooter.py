# Maxi scooter e scooter leggero a ruote alte: forme ricavate dalle foto di riferimento (tools/veicoli/forme.py e due_ruote.py), qui divise per materiale, ripulite e alleggerite. Nessun marchio.
# uso: bl.sh -P scooter.py -- <cartella d'uscita> [nomi…] [--foto]    → maxi, alte (strada, con le ruote) e maxiM, alteM (da guidare, senza ruote: le mette mezzi.js)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit; from kit import *
for k, v in {'sella': ((0, .78, 0, 0), (.016, .016, .017)), 'satin': ((0, .36, .25, 0), (.050, .052, .056)), 'oro': ((0, .30, .75, 0), (.50, .30, .07)), 'beige': ((0, .62, 0, 0), (.30, .28, .25)), 'sellarossa': ((0, .55, 0, 0), (.13, .016, .014)), 'scarico': ((0, .32, .6, 0), (.045, .045, .050))}.items(): MT[k] = v; ix[k] = len(NM); NM.append(k)
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/tools/out/scooter/'
lin = lambda P: (lambda x, X=np.array([p[0] for p in P]), Y=np.array([p[1] for p in P]): np.interp(x, X, Y))
def dentro(z, y, P):
    g = np.zeros(len(z), bool)
    for i in range(len(P)):
        (a, b), (c, d) = P[i - 1], P[i]; s = ((b > y) != (d > y)) & (z < (c - a) * (y - b) / ((d - b) or 1e-9) + a); g ^= s
    return g
def maxi(x, y, z, nx, ny, nz):
    a = abs(x); K = np.full(len(x), 'satin', object); m = lambda g, k: K.__setitem__(g, k)
    sella = lin([(-.86, .945), (-.62, .885), (-.45, .765), (-.30, .705), (0, .695), (.10, .665), (.20, .655), (.30, .66)]); sotto = lin([(-1.02, .90), (-.88, .765), (-.50, .54), (-.38, .47)]); muso = lin([(.28, .985), (.34, .86), (.45, .74), (.60, .645), (.72, .665), (.90, .725)])
    m((y < .47) & (z < .42), 'nero'); m((y < .47) & (y > .43) & (z > -.1) & (z < .42), 'satin'); m((z < -.40 - (.72 - y) * .35) & (y > sotto(z)) & (z > -1.02), 'vernice'); m((z > -.90) & (z < .27) & (y > sella(z)) & (a < .19), 'sella')
    m((z > .27) & (y > muso(z)), 'vernice'); m((nz < -.30) & (z > .2) & (z < .62) & (y > .62) & (a < .235), 'nero'); m((z > .22) & (z < .46) & (y > .99) & (y < 1.14), 'nero'); m((y > 1.105) & (a > .135) & (z > .36), 'nero')
    m((y > 1.035) & (z > lin([(1.03, .60), (1.17, .47), (1.42, .27)])(y) - .02) & (a < .150), 'vetro')
    m((z > .60) & (nz > 0) & (a > .030) & (a < .195) & (abs(y - (.742 + .60 * (a - .03))) < .017), 'faro'); m((z < -.885) & (nz < -.25) & (y > .775) & (y < .915) & (a > .02), 'coda')
    r = np.hypot(z - .7875, y - .275); m((z > .55) & (a < .15) & (y < .62) & (r < .36), 'nero'); m((z > .56) & (a < .105) & (y > .44) & (y < .64) & (r > .215), 'vernice'); m((a > .058) & (a < .14) & (z > .60) & (z < .85) & (y > .25) & (y < .50) & (r < .27) & (z < .80 - (y - .3) * .5), 'oro'); m((r < .155) & (a < .10) & (y < .40), 'metallo')
    m((a > .10) & (z > .46) & (z < .60) & (y < .60) & (nz > .3), 'nero'); m((x < -.09) & dentro(z, y, [(-1.0, .80), (-.83, .78), (-.58, .52), (-.56, .40), (-.70, .40), (-1.0, .62)]), 'scarico'); m((a > .16) & (np.hypot(z + .265, y - .375) < .088), 'metallo')
    m((z < -.86) & (y < .72) & (a < .16), 'nero'); m((z < -1.0) & (nz < -.3) & (y > .47) & (y < .66) & (a < .10), 'targa'); return K
def alte(x, y, z, nx, ny, nz):                  # motoretta a ruote alte con lo scudo chiaro: scocca e parafanghi in tinta, scudo e fianchetti crema, sella rossa, motore in vista
    a = abs(x); K = np.full(len(x), 'vernice', object); m = lambda g, k: K.__setitem__(g, k)
    m((y < .445) & (z < .10) & (z > -.80 + (y - .3) * .3), 'metallo'); m((y < .20), 'nero'); m((x > .10) & (y < .37) & (z < -.05), 'metallo')
    m((z < -.42) & (z > -.60) & (a > .085) & (y < .70) & (y > .40), 'metallo'); m((z < -.44) & (z > -.60) & (a > .085) & (y < .60) & (y > .47), 'nero')
    m((z < -.14) & (z > -.44) & (y > .405) & (y < .645) & (a > .095), 'beige'); m((z < -.06) & (z > -.50) & (y > .715 + .02 * (z < -.3)) & (y < .90), 'sellarossa')
    scudo = lin([(.18, .06), (.30, .085), (.55, .12), (.70, .10), (.90, .07)]); m((z > scudo(y)) & (z < .345) & (y > .19) & (y < .905) & (a > .085), 'beige'); m((z > .16) & (z < .32) & (y < .50) & (a <= .14) & (nz > .1), 'nero')
    m((z > .30) & (y < .52), 'metallo'); m((z > .31) & (y < .50) & (a > .045) & (nx * np.sign(x) > .2), 'vernice'); m((z > .34) & (y >= .50) & (a < .13), 'vernice'); m((np.hypot(z - .6225, y - .28) < .16) & (x < -.03), 'metallo')
    m((z > .285) & (nz > .55) & (((x / .070) ** 2 + ((y - .895) / .066) ** 2) < 1), 'faro'); m((z > .20) & (nz > -.2) & (y > .825) & (y < .965) & (a < .075) & (K != 'faro') & (z > .335), 'metallo')
    m((y > .955) & (a > .215), 'nero'); m((y > .87) & (y < .975) & (a > .19), 'metallo'); m((y > 1.09), 'nero'); m((y > 1.17) & (nz < -.35), 'metallo')
    m((z < -.70) & (z > -.80) & (y > .60) & (y < .72) & (a > .105), 'freccia'); m((z < -.60) & (a < .085) & (y > .30) & (K == 'metallo') & (np.hypot(z + .6225, y - .288) > .27), 'vernice'); return K
RU = {'maxi': dict(A=(.7875, .275), P=(-.7875, .285), W=(.060, .080), c=(.190, .190)), 'alte': dict(A=(.6225, .279), P=(-.6225, .288), W=(.034, .038), c=(.215, .215), raggi=True)}
def giro(P, z, y, mat, n=36):
    bm = bmesh.new(); V = [[bm.verts.new((px, y + math.cos(t) * r, z + math.sin(t) * r)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)] for px, r in P]
    for i in range(len(P)):
        for j in range(n): bm.faces.new((V[i][j], V[(i + 1) % len(P)][j], V[(i + 1) % len(P)][(j + 1) % n], V[i][(j + 1) % n]))
    return oggetto('r', bm, mat)
def ruota(z, y, w, c, n=36, tondi=False):
    R_ = y; O = [giro([(-w * .74, c), (-w, c + (R_ - c) * .5), (-w * .74, R_ - .012), (-w * .3, R_), (w * .3, R_), (w * .74, R_ - .012), (w, c + (R_ - c) * .5), (w * .74, c)], z, y, 'nero', n), giro([(-w * .78, c + .004), (-w * .60, c - .018), (w * .60, c - .018), (w * .78, c + .004)], z, y, 'metallo', n), giro([(-w * .9, .012), (-w * .9, .055), (w * .9, .055), (w * .9, .012)], z, y, 'metallo', 16)]
    if tondi: return O[:1] + raggi(z, y, w, c, n)
    for i in range(5):
        t = i / 5 * 2 * math.pi; e, f = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t)); O.append(prisma([(z + e[1] * r + f[1] * s, y + e[0] * r + f[0] * s) for r, s in ((.04, -.018), (c - .01, -.012), (c - .01, .012), (.04, .018))], 'x', -w * .35, w * .35)); [setattr(p, 'material_index', ix['metallo']) for p in O[-1].data.polygons]
    return O
def raggi(z, y, w, c, n):                         # cerchio cromato, mozzo a tamburo e raggi sottili incrociati
    O = [giro([(-w * .8, c + .010), (-w * .8, c - .004), (0, c - .012), (w * .8, c - .004), (w * .8, c + .010)], z, y, 'metallo', n), giro([(-w * 1.1, .010), (-w * 1.1, .058), (-w * .7, .070), (w * .7, .070), (w * 1.1, .058), (w * 1.1, .010)], z, y, 'metallo', 20)]
    q = 12 if n < 20 else 28
    for i in range(q):
        t = i / q * 2 * math.pi; u = t + (.34 if i % 2 else -.34); l = w * (.45 if i // 2 % 2 else -.45); A_, B_ = Vector((l, y + math.sin(t) * .062, z + math.cos(t) * .062)), Vector((0, y + math.sin(u) * (c - .006), z + math.cos(u) * (c - .006))); d = (B_ - A_).normalized(); s_ = d.cross(Vector((1, 0, 0))).normalized() * (.0045 if n < 20 else .0022); r_ = d.cross(s_).normalized() * s_.length
        bm = bmesh.new(); V = [[bm.verts.new(p + k) for k in (s_, r_, -s_, -r_)] for p in (A_, B_)]; [bm.faces.new((V[0][j], V[0][(j + 1) % 4], V[1][(j + 1) % 4], V[1][j])) for j in range(4)]; O.append(oggetto('r', bm, 'metallo'))
    return O
def tondo(P, mat, n=20):                         # solido di rotazione lungo z: (z, raggio x, raggio y) attorno a (0, yc)
    bm = bmesh.new(); V = [[bm.verts.new((math.cos(t) * rx, yc + math.sin(t) * ry, z)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)] for z, rx, ry, yc in P]
    for i in range(len(P) - 1):
        for j in range(n): bm.faces.new((V[i][j], V[i][(j + 1) % n], V[i + 1][(j + 1) % n], V[i + 1][j]))
    bm.faces.new(V[0][::-1]); bm.faces.new(V[-1]); return oggetto('t', bm, mat)
def lastra(P, mat):                              # quattro spigoli e uno spessore verso +z
    bm = bmesh.new(); A_ = [bm.verts.new(p) for p in P]; B_ = [bm.verts.new((p[0], p[1], p[2] + .008)) for p in P]; bm.faces.new(A_); bm.faces.new(B_[::-1]); [bm.faces.new((A_[i], B_[i], B_[(i + 1) % 4], A_[(i + 1) % 4])) for i in range(4)]; return oggetto('l', bm, mat)
def coda_alte():                                 # retro: portalampada cromato, fanale tondo rosso bombato, portatarga e targa
    y = .545; O = [tondo([(-.86, .040, .036, y), (-.945, .046, .042, y), (-.955, .050, .046, y), (-.962, .050, .046, y)], 'metallo'), tondo([(-.958, .044, .040, y), (-.985, .042, .038, y), (-1.002, .030, .027, y), (-1.008, .010, .009, y)], 'coda')]
    y = .888; O += [tondo([(.29, .058, .055, y), (.345, .080, .076, y), (.362, .083, .079, y), (.366, .078, .074, y)], 'metallo', 28), tondo([(.355, .076, .072, y), (.369, .074, .070, y), (.380, .050, .047, y), (.384, .015, .014, y)], 'faro', 28)]
    q = lambda w, a, b, dz: [(-w, a, -.985 - dz), (-w, b, -.958 - dz), (w, b, -.958 - dz), (w, a, -.985 - dz)]
    O += [lastra(q(.092, .325, .492, 0), 'nero'), lastra(q(.084, .333, .484, .008), 'targa')]; return O
def fatto(nome, zone, con, maglia=0):
    def f():
        q = np.load(R + nome + '_m.npz'); P, F = q['P'].astype(float), q['F']
        if maglia:                                  # per la strada: una pelle sola e con un po' di spessore (il parabrezza è sottile), senza i mille pezzetti che non si riescono ad alleggerire
            me = bpy.data.meshes.new('v'); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('v', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('w', 'WELD'); m.merge_threshold = .0012; m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .014; m.offset = 0; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='w'); bpy.ops.object.modifier_apply(modifier='s'); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = maglia; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.select_all(action='DESELECT'); m = o.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t'); me = o.data
            P = np.array([v.co[:] for v in me.vertices]); F = np.array([p_.vertices[:] for p_ in me.polygons]); bpy.data.objects.remove(o)
        C = P[F].mean(1); x, y, z = C.T; a = abs(x); via = np.zeros(len(F), bool); r = RU[nome]
        for (zc, yc), w, lim in ((r['A'], r['W'][0], 1), (r['P'], r['W'][1], 1)):
            yv = yc; d = np.hypot(z - zc, y - yv); via |= (a < w * 1.12) & (d < np.where(y > yv + .17, yv * 1.0, yv * 1.16)) & ((d > yv * .50) | (a < w * .8))
        if nome == 'alte': via |= ((z > -.10) & (z < .125) & (abs(y - (.725 + .60 * (z + .085))) < .042) & (y > .712)) | ((y < .115) & (z < .1) & (z > -.45))      # filo inventato dalla ricostruzione fra sella e manubrio, piede del cavalletto
        F = F[~via]; me = bpy.data.meshes.new('s'); [me.materials.append(bpy.data.materials[k]) for k in NM]; me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(me)
        for _ in range(2): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=.45, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        # si alleggerisce prima e si colora poi, tagliando le facce lungo il confine: niente dentelli grossi
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, (9000 if maglia else 90000) / tri(o)); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); me = o.data; n = len(me.polygons); c = np.empty(n * 3); nn = np.empty(n * 3); me.polygons.foreach_get('center', c); me.polygons.foreach_get('normal', nn); c, nn = c.reshape(-1, 3), nn.reshape(-1, 3)
        K = np.array([ix[k] for k in zone(*c.T, *nn.T)])
        # isolette: una faccia prende il materiale dei vicini se è sola
        bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for _ in range(4):
            N = K.copy()
            for f_ in bm.faces:
                L = [K[g.index] for e in f_.edges for g in e.link_faces if g is not f_]
                if L and L.count(K[f_.index]) <= 1 and len(L) == 3: N[f_.index] = max(set(L), key=L.count)
            K = N
        bm.free(); me.polygons.foreach_set('material_index', K)
        A = type('A', (), {})(); A.pezzi = [o] + (coda_alte() if nome == 'alte' else []) + ([p for (zc, yc), w, k in zip((r['A'], r['P']), r['W'], r['c']) for p in ruota(zc, yc, w, k, 14 if maglia else 36, r.get('raggi'))] if con else [])
        co = np.array([v.co[:] for v in me.vertices]); return A, dict(L=round(float(np.ptp(co[:, 2])), 3), W=round(float(np.ptp(co[:, 0])), 3), H=round(float(co[:, 1].max()), 3), R=r['P'][1], wf=r['A'][0], wr=r['P'][0], track=0)
    return f
esegui({'maxi': fatto('maxi', maxi, True), 'alte': fatto('alte', alte, True), 'maxiL': fatto('maxi', maxi, True, .009), 'alteL': fatto('alte', alte, True, .009), 'maxiM': fatto('maxi', maxi, False), 'alteM': fatto('alte', alte, False)}, 'scooter',
       {'maxi': dict(a=9000, b=8000), 'alte': dict(a=9000, b=8000), 'maxiL': dict(a=2600, b=700), 'alteL': dict(a=2600, b=700), 'maxiM': dict(a=46000, b=12000), 'alteM': dict(a=42000, b=12000)})   # nomeL_a e nomeL_b fanno da livelli b e c
