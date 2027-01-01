# Auto dalle linee vere: la pelle viene dalle fotografie di riferimento (tools/veicoli/forme.py → raddrizza.py → pelle.py), qui si ritagliano vetri, fanali, giunti e plastiche. Nessun marchio, scritta o nome vero.
# uso: bl.sh -P nuove.py -- <uscita> [nome…] [--foto]   → nuove.glb con tre livelli per nome: _a da guidare, _b e _c per la strada, più l'oggetto 'stili' con le misure.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
QUI = os.path.dirname(os.path.abspath(__file__)); RAD = os.path.dirname(os.path.dirname(QUI)); MIS = json.load(open(QUI + '/../veicoli/misure.json'))
MT['corallo'] = ((0, .45, 0, 0), (.42, .085, .055)); ix['corallo'] = len(NM); NM.append('corallo')
DOVE = [RAD + '/tools/out/' + k for k in ('forme', 'auto31', 'auto31b')]
def P_(q, l): return [(q * x, y) for x, y in l]
def ovale(A, o, x, y, a, b, mat, off, d=AV, e=2.2, inc=0):
    c, s = math.cos(inc), math.sin(inc); A.pannello(o, [(x + a * S_(math.cos(t), e) * c - b * S_(math.sin(t), e) * s, y + a * S_(math.cos(t), e) * s + b * S_(math.sin(t), e) * c) for t in np.linspace(0, 2 * math.pi, 37)[:-1]], 'z', mat, off, d, 0)
def pelle(nm, facce=18000, liscia=22):
    f = next(p for p in (f'{d}/{nm}_p.npz' for d in DOVE) if os.path.exists(p)); q = np.load(f); me = bpy.data.meshes.new('p'); [me.materials.append(bpy.data.materials[k]) for k in NM]; me.from_pydata(q['P'].tolist(), [], q['F'].tolist()); o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    # 1) SMOOTH rapido (O(N)) sulla mesh fitta per eliminare le micro-onde dei voxel
    m = o.modifiers.new('l', 'SMOOTH'); m.factor = .55; m.iterations = max(liscia, 65); bpy.ops.object.modifier_apply(modifier='l')
    fitta = o.copy(); fitta.data = o.data.copy(); bpy.context.scene.collection.objects.link(fitta)
    # 2) Decimate a ~22k facce + suddivisione spigoli lunghi + shrinkwrap
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, max(facce, 22000) / len(me.polygons)); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(4):
        E = [e for e in bm.edges if e.calc_length() > .072]
        if not E: break
        bmesh.ops.subdivide_edges(bm, edges=E, cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bm.to_mesh(o.data); bm.free(); m = o.modifiers.new('w', 'SHRINKWRAP'); m.target = fitta; m.wrap_method = 'NEAREST_SURFACEPOINT'; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='w'); bpy.data.objects.remove(fitta)
    # 3) LAPLACIANSMOOTH (preserve volume) + CORRECTIVE_SMOOTH sulla mesh da ~22k facce: velocissimo e spiana ogni bozza a media frequenza!
    m = o.modifiers.new('lp', 'LAPLACIANSMOOTH'); m.lambda_factor = .55; m.iterations = 14; m.use_volume_preserve = True; m.use_normalized = True; bpy.ops.object.modifier_apply(modifier='lp')
    m = o.modifiers.new('cs', 'CORRECTIVE_SMOOTH'); m.factor = .55; m.iterations = 12; m.smooth_type = 'LENGTH_WEIGHTED'; bpy.ops.object.modifier_apply(modifier='cs')
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); [setattr(p, 'material_index', ix['vernice']) for p in o.data.polygons]; [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
_lento = Auto.pannello
def svelto(s, o, P, asse, mat, off=.003, d=None, r=.03):      # ritaglio a tagli piani: per i contorni convessi vale come la booleana e costa un centesimo
    Q = np.array(tondo(P, r) if r else P, float); a = np.roll(Q, -1, 0) - Q; b = np.roll(a, -1, 0); k = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; area = (Q[:, 0] * np.roll(Q[:, 1], -1) - np.roll(Q[:, 0], -1) * Q[:, 1]).sum()
    if (k * np.sign(area) < -1e-6).any(): return _lento(s, o, P, asse, mat, off, d, r)
    d = d or {'x': [(.05, 1.6), (-1.6, -.05)], 'z': [(0, 3.4)], 'y': [(.3, 3)]}[asse]; u, v, w = {'x': (2, 1, 0), 'z': (0, 1, 2), 'y': (0, 2, 1)}[asse]; me = o.data; n = len(me.vertices)
    if o.get('n') != n or 'co' not in _C or _C.get('di') != o.name:
        co, no = np.empty(n * 3), np.empty(n * 3); me.vertices.foreach_get('co', co); me.vertices.foreach_get('normal', no); _C.update(co=co.reshape(-1, 3), no=no.reshape(-1, 3), F=np.array([p.vertices[:] for p in me.polygons]) if all(len(p.vertices) == 3 for p in me.polygons) else None, di=o.name); o['n'] = n
    if _C['F'] is None: return _lento(s, o, P, asse, mat, off, d, r)
    co = _C['co'] + _C['no'] * off; F = _C['F']; T = co[F]; lo, hi = Q.min(0), Q.max(0); vicino = (T[:, :, u].max(1) > lo[0]) & (T[:, :, u].min(1) < hi[0]) & (T[:, :, v].max(1) > lo[1]) & (T[:, :, v].min(1) < hi[1])
    for d0, d1 in d:
        g = F[vicino & (T[:, :, w].max(1) > d0) & (T[:, :, w].min(1) < d1)]
        if not len(g): continue
        i, inv = np.unique(g, return_inverse=True); m = bpy.data.meshes.new('v'); [m.materials.append(bpy.data.materials[q]) for q in NM]; m.from_pydata(co[i].tolist(), [], inv.reshape(-1, 3).tolist()); bm = bmesh.new(); bm.from_mesh(m)
        def taglio(p, nn): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6, plane_co=p, plane_no=nn, clear_outer=True)
        for q, e in zip(Q, a):
            if np.hypot(*e) < 1e-6: continue
            p, nn = [0, 0, 0], [0, 0, 0]; p[u], p[v] = q; nn[u], nn[v] = np.array([e[1], -e[0]]) * np.sign(area); taglio(p, nn)
        for x, y in ((d0, -1), (d1, 1)): p, nn = [0, 0, 0], [0, 0, 0]; p[w] = x; nn[w] = y; taglio(p, nn)
        for f in bm.faces: f.material_index = ix[mat]; f.smooth = True
        bm.to_mesh(m); bm.free(); c = bpy.data.objects.new('v', m); bpy.context.scene.collection.objects.link(c); c['aperto'] = 1; s.pezzi.append(c) if len(m.polygons) else bpy.data.objects.remove(c)
_C = {}; Auto.pannello = svelto
def stile(nm, **k): return {**{q: v for q, v in MIS[nm].items() if q in ('L', 'W', 'H', 'R', 'wf', 'wr')}, 'track': MIS[nm]['W'] / 2 - .105, **k}
def vetri(A, B, fianco, fronte, dietro, cornice=None, zf=.05, zd=-.05, off=.0045):      # fianco: poligoni (z,y); fronte e dietro: (x,y) della metà destra, dal basso
    for P in fianco: A.pannello(B, P, 'x', 'vetro', off, r=.035)
    if cornice:
        for P in cornice[1]: A.pannello(B, P, 'x', cornice[0], off * .5, r=.045)
    for P, d in ((fronte, [(zf, 3.6)]), (dietro, [(-3.6, zd)])):
        if P: A.pannello(B, P + [(-x, y) for x, y in reversed(P)], 'z', 'vetro', off, d, .05)
def vano(o, z, S, ra=.055, dentro=.30, n=40, fodera=False):      # passaruota a tagli piani: sulla pelle da fotografia la booleana può svuotare la scocca
    R, r, xi = S['R'], S['R'] + ra, S['W'] / 2 - dentro; bm = bmesh.new(); bm.from_mesh(o.data)
    vicine = lambda: [f for f in bm.faces if any(abs(v.co.x) > xi - .05 and math.hypot(v.co.y - R, v.co.z - z) < r + .06 for v in f.verts)]
    def taglio(p, nn): f = vicine(); g = {*f, *(e for q in f for e in q.edges), *(v for q in f for v in q.verts)}; bmesh.ops.bisect_plane(bm, geom=list(g), dist=1e-6, plane_co=p, plane_no=nn)
    for _ in range(4):                       # le facce grandi vicino alla ruota si spezzano prima: tagliate da quaranta piani lasciavano schegge lunghe fin sulle porte
        E = list({e for f in vicine() for e in f.edges if e.calc_length() > .06})
        if not E: break
        bmesh.ops.subdivide_edges(bm, edges=E, cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    for q in (-1, 1): taglio((q * xi, 0, 0), (1, 0, 0))
    k = r * math.cos(math.pi / n)
    for i in range(n): a = 2 * math.pi * (i + .5) / n; c, d = math.cos(a), math.sin(a); taglio((0, R + d * k, z + c * k), (0, d, c))
    dentroC = lambda p: abs(p.x) > xi and all(math.cos(2 * math.pi * (i + .5) / n) * (p.z - z) + math.sin(2 * math.pi * (i + .5) / n) * (p.y - R) < k + 1e-5 for i in range(n))
    via = [f for f in vicine() if dentroC(f.calc_center_median())]; bmesh.ops.delete(bm, geom=via, context='FACES')
    if fodera:
        E = [e for e in bm.edges if len(e.link_faces) == 1 and all(abs(v.co.x) > xi - 1e-4 and k - .004 < math.hypot(v.co.y - R, v.co.z - z) < r + .004 for v in e.verts)]
        for e in E:
            A_, B_ = e.verts; q = math.copysign(xi, A_.co.x)
            if abs(A_.co.x - q) + abs(B_.co.x - q) < 2e-3: continue
            f = bm.faces.new([bm.verts.new(x) for x in (A_.co, B_.co, (q, B_.co.y, B_.co.z), (q, A_.co.y, A_.co.z))]); f.material_index = ix['sotto']; f.normal_update(); c = f.calc_center_median()
            if f.normal.y * (R - c.y) + f.normal.z * (z - c.z) < 0: f.normal_flip()
        for q in (-1, 1): f = bm.faces.new([bm.verts.new((q * xi, max(.10, R + r * math.sin(t)), z + r * math.cos(t))) for t in np.linspace(0, 2 * math.pi, 41)[:-1]]); f.material_index = ix['sotto']; f.normal_update(); f.normal.x * q < 0 and f.normal_flip()
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); bm.to_mesh(o.data); bm.free()
def finisci(A, B, S):
    A.pezzi[:] = [o for o in A.pezzi if len(o.data.vertices)]
    for o in A.pezzi:
        c = np.array([v.co[:] for v in o.data.vertices])
        for z in (S['wf'], S['wr']):
            r = S['R'] + .055
            if o is B or o.get('aperto') and c[:, 1].min() < S['R'] + r and c[:, 2].min() < z + r and c[:, 2].max() > z - r and abs(c[:, 0]).max() > S['W'] / 2 - .3: vano(o, z, S, fodera=o is B)
    return A, S
def cin5e():
    A = Auto(); S = stile('cin5e', track=.735); B = V = A.solido(pelle('cin5e'))
    A.pannello(V, [(.74, 1.055), (.50, 1.245), (.20, 1.392), (-.12, 1.442), (-.60, 1.440), (-1.00, 1.375), (-1.20, 1.225), (-1.27, 1.07)], 'x', 'lucido', .0026, r=[.03, .2, .2, .2, .2, .18, .12, .05])
    A.pannello(V, [(.64, 1.075), (.45, 1.225), (.18, 1.360), (-.12, 1.410), (-.42, 1.411), (-.42, 1.075)], 'x', 'vetro', .0045, r=[.03, .15, .18, .05, .03, .03]); A.pannello(V, [(-.51, 1.085), (-.51, 1.409), (-.62, 1.407), (-.97, 1.345), (-1.13, 1.215), (-1.195, 1.09)], 'x', 'vetro', .0045, r=[.03, .03, .06, .16, .10, .04])
    A.pannello(V, [(-.64, 1.02), (.64, 1.02), (.56, 1.24), (.455, 1.455), (-.455, 1.455), (-.56, 1.24)], 'z', 'vetro', .0045, [(.10, 3.4)], [.07, .07, .1, .09, .09, .1]); A.pannello(V, [(-.58, 1.06), (.58, 1.06), (.47, 1.40), (-.47, 1.40)], 'z', 'vetro', .0045, DI, .09)
    A.scatola((0, 1.475, -1.10), (.40, .012, .12), 'vernice', .011, -.12); A.scatola((0, 1.455, -1.222), (.13, .006, .005), 'coda', .002); A.scatola((0, 1.075, -1.555), (.21, .007, .010), 'nero', .003)
    for y in (.665, .690): A.pannello(B, [(-.40, y - .0045), (.40, y - .0045), (.40, y + .0045), (-.40, y + .0045)], 'z', 'metallo', .006, AV, .003)
    for q in (-1, 1):
        ovale(A, B, q * .605, .735, .118, .092, 'faro', .005, inc=q * .16); ovale(A, B, q * .603, .739, .103, .077, 'lucido', .0075, inc=q * .16); ovale(A, B, q * .603, .733, .046, .044, 'faro', .0105); A.pannello(B, P_(q, [(.475, .782), (.735, .812), (.735, .826), (.475, .797)]), 'z', 'giunto', .0095, AV, .004)
        ovale(A, B, q * .625, .515, .064, .054, 'faro', .006); ovale(A, B, q * .625, .515, .047, .039, 'lucido', .009); A.pannello(B, P_(q, [(.50, .300), (.665, .345), (.655, .385), (.53, .345)]), 'z', 'nero', .005, AV, .015)
    A.pannello(B, [(-.47, .265), (.47, .265), (.53, .395), (-.53, .395)], 'z', 'nero', .004, AV, .04)
    for i in range(3): y = .292 + i * .034; A.pannello(B, [(-.47, y), (.47, y), (.47, y + .008), (-.47, y + .008)], 'z', 'lucido', .008, AV, .003)
    A.linea(B, [(-.70, .815), (-.40, .752), (.40, .752), (.70, .815)], 'z', .0035, d=AV)
    A.pannello(B, [(-.62, .20), (.62, .20), (.56, .315), (-.56, .315)], 'z', 'nero', .005, DI, .04); A.pannello(B, [(.78, .10), (.78, .245), (-.90, .245), (-.90, .10)], 'x', 'nero', .004, r=.02)
    A.linea(B, [(.80, 1.04), (.79, .72), (.70, .42), (.62, .275), (-.38, .275), (-.46, .40), (-.47, 1.05)], 'x'); A.pannello(B, [(-.39, .872), (-.21, .872), (-.21, .905), (-.39, .905)], 'x', 'lucido', .004, r=.014); A.linea(B, [(-1.38 + .085 * math.cos(t), .80 + .085 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)], 'x', .0028, d=[(.05, 1.6)]); A.pannello(B, [(.86, .86), (.93, .86), (.93, .88), (.86, .88)], 'x', 'freccia', .005, r=.006)
    A.specchi(.835, 1.09, .60); return finisci(A, B, S)
def cinque():      # utilitaria del 1970 preparata dalla scuderia: passaruota larghi, labbro, radiatore davanti, cofano motore sollevato, doppio scarico al centro
    A = Auto(); S = stile('cinque', track=.60, gomma=1.45); B = A.solido(pelle('cinque')); f1 = [(.47, .835), (.27, 1.115), (.20, 1.165), (-.20, 1.185), (-.20, .835)]; f2 = [(-.255, .835), (-.255, 1.183), (-.60, 1.15), (-.80, .98), (-.86, .845)]
    A.pannello(B, [(.54, .815), (.30, 1.145), (.21, 1.193), (-.22, 1.213), (-.62, 1.178), (-.84, .99), (-.91, .815)], 'x', 'metallo', .0022, r=[.02, .06, .06, .05, .12, .08, .03]); vetri(A, B, [f1, f2], [(.47, .905), (.44, 1.04), (.375, 1.195)], [(.40, .905), (.33, 1.135)], zf=.05, zd=-.5)
    A.linea(B, [(.24, .84), (.24, 1.13)], 'x', .009); A.pannello(B, [(-.33, 1.225), (.33, 1.225), (.33, 1.5), (-.33, 1.5)], 'z', 'nero', .004, [(-.62, .16)], .02)
    for q in (-1, 1):
        [A.solido(cilz(q * .455, .632, *k, 32)) for k in ((.104, 1.02, 1.325, 'vernice'), (.100, 1.32, 1.345, 'metallo'), (.085, 1.34, 1.356, 'faro'))]; ovale(A, B, q * .455, .455, .036, .026, 'freccia', .006); ovale(A, B, q * .24, .40, .060, .060, 'metallo', .007, e=2); ovale(A, B, q * .24, .40, .049, .049, 'faro', .011, e=2)
        A.pannello(B, P_(q, [(.06, .618), (.25, .632), (.25, .640), (.06, .634)]), 'z', 'metallo', .007, AV, .003)
        # passaruota allargati: un arco in tinta sopra ogni ruota, fissato con le viti
        for zc in (S['wf'], S['wr']):
            R = []
            for i in range(23): a = math.radians(-6 + i * 192 / 22); c, s = math.cos(a), math.sin(a); r = S['R'] + .060; k = .5 + .5 * math.sin(max(0, min(1, i / 22)) * math.pi) ** .5; R.append([(q * (S['W'] / 2 - .05 + dx * k), S['R'] + (r + dr) * s, zc + (r + dr) * c) for dx, dr in ((-.03, 0), (.075, 0), (.092, .010), (.090, .030), (.040, .075), (-.03, .085))])
            bm = bmesh.new(); V = [[bm.verts.new(p) for p in x] for x in R]; [bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][(j + 1) % 6], V[i][(j + 1) % 6])) for i in range(22) for j in range(6)]; bm.faces.new(V[0]); bm.faces.new(V[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); A.solido(oggetto('arco', bm, 'vernice'))
    ovale(A, B, 0, .625, .040, .040, 'metallo', .008, e=2); A.pannello(B, [(-.40, .20), (.40, .20), (.36, .335), (-.36, .335)], 'z', 'nero', .006, AV, .03); [A.scatola((0, .225 + i * .024, 1.452), (.34, .004, .012), 'metallo', .003) for i in range(5)]; A.scatola((0, .165, 1.36), (.56, .012, .13), 'nero', .010)
    # retro: cofano motore tenuto aperto da due aste, feritoie, vano buio, scarichi al centro
    A.pannello(B, [(-.37, .37), (.37, .37), (.40, .75), (-.40, .75)], 'z', 'sotto', .004, DI, .05); A.scatola((0, .735, -1.545), (.375, .010, .20), 'vernice', .009, .30); [A.scatola((x, .752, -1.50 - .0), (.045, .006, .008), 'nero', .003, .30) for x in (-.24, -.12, 0, .12, .24)]; [A.scatola((q * .33, .64, -1.50), (.006, .10, .006), 'metallo', .003, -.35) for q in (-1, 1)]
    A.scatola((0, .52, -1.39), (.24, .10, .07), 'metallo', .03); A.scatola((0, .64, -1.40), (.15, .045, .06), 'filo', .02); [A.solido(cilz(q * .075, .235, .036, -1.60, -1.25, 'metallo')) for q in (-1, 1)]; [A.solido(cilz(q * .075, .235, .029, -1.603, -1.59, 'sotto')) for q in (-1, 1)]; A.scatola((0, .285, -1.44), (.50, .014, .03), 'metallo', .012)
    A.linea(B, [(.50, .82), (.49, .50), (.42, .27), (-.22, .27), (-.235, .82)], 'x'); A.pannello(B, [(-.17, .705), (-.04, .705), (-.04, .725), (-.17, .725)], 'x', 'metallo', .008, r=.008); A.linea(B, [(1.30, .60), (.55, .655), (-1.30, .64)], 'x', .0022); A.pannello(B, [(.66, .10), (.66, .205), (-.64, .205), (-.64, .10)], 'x', 'nero', .004, r=.02)
    A.linea(B, [(-.36, 1.30), (-.42, .66), (.42, .66), (.36, 1.30)], 'y', .003); A.specchi(.655, .905, .38); return finisci(A, B, S)
def saetta():      # la Saetta della scuderia: due posti corta, volumi lisci color argento, cellula di vetro scuro, fari a goccia
    A = Auto(); S = stile('saettaq', track=.735, gomma=1.32); B = V = A.solido(pelle('saettaq', 17000, 22))
    # cellula scura: tetto, montanti e vetri sono una sola calotta
    A.pannello(V, [(.735, 1.030), (.62, 1.60), (-1.00, 1.60), (-1.235, 1.045)], 'x', 'lucido', .0024, [(0, 1.6), (-1.6, 0)], r=0)
    A.pannello(V, [(-.50, .22), (.50, .22), (.50, -.98), (-.50, -.98)], 'y', 'lucido', .003, [(1.33, 3)], .05)
    A.pannello(V, [(.60, 1.075), (.40, 1.235), (.10, 1.375), (-.14, 1.425), (-.34, 1.430), (-.34, 1.075)], 'x', 'vetro', .0045, r=[.03, .12, .15, .08, .03, .03]); A.pannello(V, [(-.385, 1.075), (-.385, 1.430), (-.80, 1.425), (-.92, 1.36), (-1.06, 1.16), (-1.09, 1.075)], 'x', 'vetro', .0045, r=[.03, .03, .06, .08, .06, .03])
    A.pannello(V, [(-.635, 1.055), (.635, 1.055), (.575, 1.23), (.475, 1.452), (-.475, 1.452), (-.575, 1.23)], 'z', 'vetro', .0045, [(-.05, 3.4)], [.07, .07, .1, .08, .08, .1]); A.pannello(V, [(-.60, 1.10), (.60, 1.10), (.48, 1.425), (-.48, 1.425)], 'z', 'vetro', .0045, DI, .08)
    A.scatola((0, 1.486, -.885), (.43, .010, .075), 'lucido', .009, -.06); A.scatola((0, 1.482, -.963), (.14, .006, .005), 'coda', .002)
    # muso: fari a goccia con l'orlo acceso in basso, pannello chiuso al posto della mascherina, luci verticali agli angoli
    for q in (-1, 1):
        A.pannello(B, P_(q, [(.375, .735), (.60, .690), (.705, .745), (.725, .840), (.665, .895), (.560, .880)]), 'z', 'lucido', .005, AV, [.03, .08, .05, .05, .05, .10])
        for a, b in zip([(.400, .738), (.500, .717), (.595, .704), (.660, .722), (.698, .765)], [(.500, .717), (.595, .704), (.660, .722), (.698, .765), (.708, .825)]):
            n = np.array([-(b[1] - a[1]), b[0] - a[0]]); n = n / np.hypot(*n) * .0085; A.pannello(B, P_(q, [a, b, (b[0] + n[0], b[1] + n[1]), (a[0] + n[0], a[1] + n[1])]), 'z', 'faro', .009, AV, 0)
        ovale(A, B, q * .635, .800, .046, .046, 'faro', .0085, e=2); ovale(A, B, q * .635, .800, .030, .030, 'lucido', .0115, e=2); ovale(A, B, q * .635, .800, .015, .015, 'faro', .0145, e=2)
        A.pannello(B, P_(q, [(.625, .330), (.690, .330), (.715, .575), (.665, .600)]), 'z', 'lucido', .005, AV, .025); [A.pannello(B, P_(q, [(.648, y), (.690, y), (.694, y + .042), (.653, y + .042)]), 'z', 'faro', .009, AV, .006) for y in (.375, .440, .505)]
        A.pannello(B, P_(q, [(.365, .610), (.455, .610), (.455, .640), (.365, .640)]), 'z', 'lucido', .007, AV, .010); A.pannello(B, P_(q, [(.40, .215), (.62, .235), (.62, .275), (.44, .260)]), 'z', 'nero', .005, AV, .015)
    G = [(-.430, .335), (.430, .335), (.455, .600), (-.455, .600)]; A.linea(B, G + G[:1], 'z', .0045, d=AV); A.linea(B, [(-.36, .728), (.36, .728)], 'z', .003, d=AV)
    A.pannello(B, [(-.66, .10), (.66, .10), (.66, .222), (-.66, .222)], 'z', 'nero', .005, AV, .02); A.scatola((0, .190, 1.245), (.66, .010, .13), 'lucido', .009)
    # fianchi: porta lunga, maniglia nera a filo, sottoporta scuro che sale verso la coda
    A.linea(B, [(.56, 1.035), (.545, .70), (.50, .40), (.42, .30), (-.36, .30), (-.47, .48), (-.50, 1.035)], 'x'); A.pannello(B, [(-.985, .915), (-.885, .915), (-.885, .955), (-.985, .955)], 'x', 'lucido', .005, r=.010)
    A.pannello(B, [(.66, .10), (.66, .222), (-.60, .345), (-.60, .10)], 'x', 'nero', .0045, r=.02); A.pannello(B, [(.72, .82), (.79, .82), (.79, .838), (.72, .838)], 'x', 'freccia', .005, r=.006)
    A.scatola((.80, .185, 0), (.020, .010, .58), 'lucido', .008); A.scatola((-.80, .185, 0), (.020, .010, .58), 'lucido', .008)
    # coda: fascia nera con luci a blocchi, come si intravede nella foto; estrattore basso
    A.pannello(B, [(-.70, .785), (.70, .785), (.70, .945), (-.70, .945)], 'z', 'lucido', .005, DI, .04)
    for q in (-1, 1):
        for i in range(4):
            for j in range(3): A.pannello(B, P_(q, [(.660 - i * .052, .806 + j * .043), (.620 - i * .052, .806 + j * .043), (.620 - i * .052, .838 + j * .043), (.660 - i * .052, .838 + j * .043)]), 'z', 'coda', .009, DI, .005)
        ovale(A, B, q * .60, .42, .055, .018, 'coda', .006, DI)
    A.linea(B, [(-.60, 1.04), (-.60, .985), (.60, .985), (.60, 1.04)], 'z', .003, d=DI); A.linea(B, [(-.56, .785), (-.56, .575), (.56, .575), (.56, .785)], 'z', .004, d=DI); A.pannello(B, [(-.66, .10), (.66, .10), (.58, .330), (-.58, .330)], 'z', 'nero', .005, DI, .05); [A.scatola((x, .195, -1.30), (.006, .050, .075), 'lucido', .004) for x in (-.36, -.18, 0, .18, .36)]
    A.specchi(.800, 1.085, .33); return finisci(A, B, S)
def archi(A, B, S, mat='nero', a=.050, b=.120, off=.007, n=14):      # profilo del passaruota: una corona di plastica o in tinta attorno a ogni ruota
    for z in (S['wf'], S['wr']):
        for i in range(n):
            t0, t1 = (math.radians(-14 + 208 * k / n) for k in (i, i + 1.02)); q = lambda t, r: (z + math.cos(t) * (S['R'] + r), S['R'] + math.sin(t) * (S['R'] + r)); A.pannello(B, [q(t0, a), q(t0, b), q(t1, b), q(t1, a)], 'x', mat, off, r=0)
def quadretti(A, B, X, Y, l, mat, d, off=.009):      # luci a blocchi
    for x in X:
        for y in Y: A.pannello(B, [(x - l / 2, y - l / 2), (x + l / 2, y - l / 2), (x + l / 2, y + l / 2), (x - l / 2, y + l / 2)], 'z', mat, off, d, l * .18)
def blocco(P, l, mat='vernice', smusso=.02, su=1.):      # volume squadrato: profilo di fianco (z, y) largo l, spigoli smussati; su: quanto si stringe in alto
    o = prisma(P, 'x', -l, l); bm = bmesh.new(); bm.from_mesh(o.data); y0, y1 = min(p[1] for p in P), max(p[1] for p in P)
    for v in bm.verts: v.co.x *= 1 + (su - 1) * (v.co.y - y0) / (y1 - y0)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=smusso, segments=3, affect='EDGES', profile=.5); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces: f.material_index = ix[mat]; f.smooth = True
    bm.to_mesh(o.data); bm.free(); return o
def fuoristradaev():      # pick-up fuoristrada a quattro porte: tetto corallo, passaruota staccati, ruote alte scoperte
    A = Auto(); S = stile('fuoristradaev', track=.97, gomma=1.55); B = A.solido(blocco([(2.42, .86), (2.52, 1.02), (2.46, 1.235), (1.12, 1.355), (-2.58, 1.355), (-2.64, .90), (-2.30, .70), (1.95, .70)], .90, su=.97)); C = A.solido(blocco([(1.10, 1.34), (.60, 1.930), (.50, 1.965), (-1.42, 1.965), (-1.52, 1.34)], .855, su=.86))
    A.solido(blocco([(.70, 1.945), (.62, 1.995), (-1.40, 2.045), (-1.50, 1.945)], .765, 'corallo', .022, .95)); A.scatola((0, 1.362, -2.06), (.76, .012, .50), 'nero', .008); [A.scatola((q * .82, 1.405, -2.06), (.045, .045, .53), 'nero', .02) for q in (-1, 1)]; A.scatola((0, 1.60, -1.60), (.70, .26, .03), 'nero', .02)
    A.pannello(C, [(.955, 1.385), (.575, 1.850), (.04, 1.860), (.04, 1.385)], 'x', 'vetro', .004, r=.03); A.pannello(C, [(-.06, 1.385), (-.06, 1.860), (-.86, 1.860), (-.98, 1.385)], 'x', 'vetro', .004, r=.03); A.pannello(C, [(-.75, 1.400), (.75, 1.400), (.66, 1.895), (-.66, 1.895)], 'z', 'vetro', .004, AV, .05); A.pannello(C, [(-.60, 1.44), (.60, 1.44), (.56, 1.84), (-.56, 1.84)], 'z', 'vetro', .004, DI, .05)
    # muso: fascia nera a listelli con i fari dentro, paraurti staccato con verricello
    A.pannello(B, [(-.86, .965), (.86, .965), (.84, 1.185), (-.84, 1.185)], 'z', 'lucido', .006, AV, .02); [A.scatola((x, 1.080, 2.520), (.052, .062, .022), 'nero', .008) for x in np.arange(-.44, .45, .125)]; [A.pannello(B, P_(q, [(.56, 1.020), (.82, 1.020), (.82, 1.135), (.56, 1.135)]), 'z', 'faro', .010, AV, .015) for q in (-1, 1)]; A.pannello(B, [(-.80, 1.158), (.80, 1.158), (.80, 1.172), (-.80, 1.172)], 'z', 'faro', .011, AV, .003)
    A.scatola((0, .795, 2.640), (.80, .105, .105), 'nero', .03); [A.scatola((q * .88, .815, 2.560), (.13, .085, .10), 'nero', .03) for q in (-1, 1)]; [A.scatola((q * .62, .815, 2.748), (.085, .022, .006), 'faro', .004) for q in (-1, 1)]; A.solido(cil(2.60, .640, .055, -.26, .26, mat='metallo')); A.scatola((0, .615, 2.40), (.55, .045, .16), 'nero', .02); [A.scatola((q * .34, .665, 2.742), (.018, .045, .02), 'metallo', .01) for q in (-1, 1)]
    for q in (-1, 1):
        for z, a in ((S['wf'], 1), (S['wr'], -1)):
            o = A.solido(blocco([(z + .70, .88), (z + .60, 1.10), (z + .40, 1.215), (z - .40, 1.215), (z - .60, 1.10), (z - .70, .88), (z - .60, .88), (z - .50, 1.04), (z - .34, 1.12), (z + .34, 1.12), (z + .50, 1.04), (z + .60, .88)], .125, 'nero', .015)); [setattr(v.co, 'x', v.co.x + q * .985) for v in o.data.vertices]
            [A.scatola((q * 1.115, 1.165, z + (i - 1.5) * .11), (.004, .022, .022), 'metallo', .003) for i in range(4)]
        A.scatola((q * .985, .600, .16), (.075, .028, 1.02), 'nero', .02); [A.scatola((q * .90, .635, z), (.06, .025, .04), 'nero', .01) for z in (-.55, .85)]; A.scatola((q * .76, 1.360, 2.18), (.020, .035, .035), 'nero', .012); A.scatola((q * .80, 1.15, -2.655), (.055, .135, .020), 'lucido', .012); [A.scatola((q * .80, 1.07 + i * .08, -2.676), (.042, .028, .006), 'coda', .004) for i in range(3)]
    A.linea(B, [(1.02, 1.345), (1.02, .92), (.92, .74), (-.01, .74), (-.01, 1.345)], 'x', .005); A.linea(B, [(-.01, .74), (-.86, .74), (-1.00, .95), (-1.06, 1.345)], 'x', .005); [A.pannello(B, [(z, 1.205), (z + .17, 1.205), (z + .17, 1.240), (z, 1.240)], 'x', 'nero', .010, r=.012) for z in (.05, -.98)]; A.linea(B, [(-.78, 1.355), (-.78, .86), (.78, .86), (.78, 1.355)], 'z', .005, d=DI); A.pannello(B, [(-.30, 1.18), (.30, 1.18), (.30, 1.26), (-.30, 1.26)], 'z', 'nero', .006, DI, .02)
    A.scatola((0, .760, -2.700), (.84, .085, .085), 'nero', .03); A.scatola((0, .62, 0), (.62, .07, 2.20), 'sotto', .03); A.linea(B, [(2.20, .40), (1.20, .46), (1.20, -.46), (2.20, -.40)], 'y', .005); [A.scatola((q * .70, 1.965 + .02, .52), (.03, .008, .02), 'freccia', .005) for q in (-1, 1)]; A.specchi(.985, 1.455, .78)
    for z in (S['wf'], S['wr']): vano(B, z, {**S, 'W': 1.80}, ra=.10, dentro=.36, fodera=True)
    A.pezzi[:] = [o for o in A.pezzi if len(o.data.vertices)]; return A, S
def pandacross():      # utilitaria alta da campagna: fascioni neri, piastra chiara davanti, barre sul tetto
    A = Auto(); S = stile('pandacross'); B = V = A.solido(pelle('pandacross', 17000, 26))
    A.pannello(V, [(.70, 1.045), (.32, 1.30), (.02, 1.515), (-.95, 1.545), (-.95, 1.03)], 'x', 'lucido', .0024, r=[.03, .08, .08, .03, .03]); A.pannello(V, [(.55, 1.075), (.30, 1.275), (.02, 1.480), (-.31, 1.505), (-.31, 1.06)], 'x', 'vetro', .0045, r=[.03, .06, .06, .03, .03]); A.pannello(V, [(-.37, 1.06), (-.37, 1.507), (-.90, 1.510), (-.90, 1.06)], 'x', 'vetro', .0045, r=.035); A.pannello(V, [(-1.02, 1.10), (-1.02, 1.49), (-1.42, 1.465), (-1.50, 1.12)], 'x', 'vetro', .0045, r=.05)
    A.pannello(V, [(-.66, 1.115), (.66, 1.115), (.56, 1.525), (-.56, 1.525)], 'z', 'vetro', .0045, [(.0, 3.4)], .07); A.pannello(V, [(-.54, 1.10), (.54, 1.10), (.49, 1.47), (-.49, 1.47)], 'z', 'vetro', .0045, DI, .07)
    # muso: fari tondeggianti dentro la plastica nera, fascia centrale, fendinebbia nei gusci, piastra con i fori
    A.pannello(B, [(-.80, .22), (.80, .22), (.82, .60), (-.82, .60)], 'z', 'nero', .003, AV, .06); A.pannello(B, [(-.46, .800), (.46, .800), (.44, .905), (-.44, .905)], 'z', 'nero', .005, AV, .04); A.pannello(B, [(-.30, .690), (.30, .690), (.30, .725), (-.30, .725)], 'z', 'nero', .005, AV, .015); A.pannello(B, [(-.48, .325), (.48, .325), (.57, .485), (-.57, .485)], 'z', 'metallo', .007, AV, .04)
    for j in range(2): [ovale(A, B, x * .092 + (j - .5) * .046, .365 + j * .066, .031, .023, 'nero', .010) for x in range(-4, 5)]
    for q in (-1, 1):
        ovale(A, B, q * .590, .855, .200, .160, 'nero', .004, inc=q * -.25); ovale(A, B, q * .605, .905, .140, .092, 'faro', .0085, inc=q * -.35); ovale(A, B, q * .60, .900, .066, .066, 'lucido', .0115); ovale(A, B, q * .60, .900, .046, .046, 'faro', .0145)
        ovale(A, B, q * .475, .725, .070, .064, 'nero', .009); ovale(A, B, q * .475, .725, .042, .042, 'faro', .0125, e=2); A.pannello(B, P_(q, [(.475, .425), (.565, .440), (.565, .462), (.475, .452)]), 'z', 'faro', .011, AV, .006)
    # fianchi: fascioni, sottoporta, porte
    archi(A, B, S, b=.115); A.pannello(B, [(.72, .10), (.72, .335), (-.76, .335), (-.76, .10)], 'x', 'nero', .0045, r=.02); A.pannello(B, [(.64, .415), (.64, .520), (-.68, .520), (-.68, .415)], 'x', 'nero', .005, r=.02); A.pannello(B, [(.62, .435), (.62, .450), (-.66, .450), (-.66, .435)], 'x', 'metallo', .008, r=.004)
    A.linea(B, [(.62, 1.05), (.62, .36), (-.34, .36), (-.34, 1.05)], 'x'); A.linea(B, [(-.34, .36), (-.72, .36), (-.86, .72), (-.95, 1.05)], 'x'); [A.pannello(B, [(z, .925), (z + .15, .925), (z + .15, .955), (z, .955)], 'x', 'nero', .009, r=.014) for z in (-.27, -.86)]; ovale_ = A.pannello(B, [(.80, .80), (.86, .80), (.86, .825), (.80, .825)], 'x', 'freccia', .006, r=.010)
    # coda: fanali alti sui montanti, portellone, paraurti nero con piastra
    A.pannello(B, [(-.80, .22), (.80, .22), (.80, .585), (-.80, .585)], 'z', 'nero', .004, DI, .06); A.pannello(B, [(-.46, .30), (.46, .30), (.52, .43), (-.52, .43)], 'z', 'metallo', .008, DI, .04)
    for q in (-1, 1): A.pannello(B, P_(q, [(.590, 1.03), (.700, 1.03), (.685, 1.20), (.630, 1.42), (.565, 1.42), (.575, 1.20)]), 'z', 'coda', .006, DI, .03); A.pannello(B, P_(q, [(.600, 1.12), (.680, 1.12), (.678, 1.175), (.598, 1.175)]), 'z', 'targa', .009, DI, .012); ovale(A, B, q * .62, .50, .060, .024, 'coda', .008, DI)
    A.linea(B, [(-.56, 1.06), (-.54, .70), (-.47, .625), (.47, .625), (.54, .70), (.56, 1.06)], 'z', .004, d=DI)
    for q in (-1, 1): A.scatola((q * .535, 1.648, -.60), (.013, .012, .74), 'nero', .011); [A.scatola((q * .535, 1.615, z), (.013, .030, .035), 'nero', .008) for z in (.10, -.60, -1.30)]
    A.specchi(.815, 1.115, .56); return finisci(A, B, S)
def multipla():      # sei posti larga e alta: barra di luci a blocchi sotto il parabrezza, anelli luminosi, montante chiaro
    A = Auto(); S = stile('multipla'); B = V = A.solido(pelle('multipla', 17000, 30))
    A.pannello(V, [(1.18, 1.165), (.62, 1.500), (.25, 1.590), (-1.86, 1.600), (-1.90, 1.135)], 'x', 'lucido', .0024, r=[.03, .10, .10, .06, .05]); A.pannello(V, [(1.02, 1.190), (.60, 1.455), (.27, 1.545), (.27, 1.175)], 'x', 'vetro', .0048, r=[.03, .08, .04, .03]); A.pannello(V, [(.21, 1.175), (.21, 1.552), (-.94, 1.560), (-.94, 1.165)], 'x', 'vetro', .0048, r=.04); A.pannello(V, [(-1.36, 1.170), (-1.30, 1.555), (-1.78, 1.545), (-1.82, 1.180)], 'x', 'vetro', .0048, r=.05)
    A.pannello(V, [(-1.00, 1.12), (-1.00, 1.66), (-1.20, 1.66), (-1.30, 1.12)], 'x', 'targa', .0065, r=0); A.pannello(V, [(-.60, .52), (.60, .52), (.62, -.92), (-.62, -.92)], 'y', 'lucido', .004, [(1.4, 3)], .06); A.pannello(V, [(-.66, -1.00), (.66, -1.00), (.60, -1.76), (-.60, -1.76)], 'y', 'targa', .0045, [(1.5, 3)], .06)
    A.pannello(V, [(-.74, 1.285), (.74, 1.285), (.60, 1.635), (-.60, 1.635)], 'z', 'vetro', .0045, [(.1, 3.4)], .09); A.pannello(V, [(-.64, 1.20), (.64, 1.20), (.54, 1.555), (-.54, 1.555)], 'z', 'vetro', .0045, DI, .08)
    A.pannello(B, [(-.78, 1.075), (.78, 1.075), (.76, 1.235), (-.76, 1.235)], 'z', 'lucido', .005, AV, .03); quadretti(A, B, [q * (.215 + i * .057) for q in (-1, 1) for i in range(10)], (1.112, 1.156, 1.200), .034, 'faro', AV)
    for q in (-1, 1):
        ovale(A, B, q * .735, .700, .100, .185, 'lucido', .005, e=2.4); ovale(A, B, q * .745, .700, .078, .160, 'faro', .009, e=2.4); ovale(A, B, q * .722, .700, .074, .146, 'lucido', .0125, e=2.4); A.scatola((q * .34, 1.722, .22), (.045, .018, .030), 'targa', .010); A.scatola((q * .34, 1.722, .252), (.036, .011, .004), 'faro', .003)
    A.pannello(B, [(-.84, .24), (.84, .24), (.80, .475), (-.80, .475)], 'z', 'nero', .004, AV, .05); [A.pannello(B, [(-.55, y), (.55, y), (.55, y + .012), (-.55, y + .012)], 'z', 'lucido', .008, AV, .003) for y in (.33, .37, .41)]; A.linea(B, [(-.60, .955), (.60, .955)], 'z', .003, d=AV)
    archi(A, B, S, b=.125); A.pannello(B, [(.90, .10), (.90, .385), (-.90, .385), (-.90, .10)], 'x', 'nero', .0045, r=.02); A.linea(B, [(.80, 1.13), (.80, .41), (-.38, .41), (-.38, 1.13)], 'x'); A.linea(B, [(-.38, .41), (-.84, .41), (-.97, .80), (-.97, 1.12)], 'x'); [A.pannello(B, [(z, 1.045), (z + .16, 1.045), (z + .16, 1.070), (z, 1.070)], 'x', 'lucido', .006, r=.010) for z in (-.26, -.90)]; A.pannello(B, [(.55, .500), (.55, .515), (-.75, .515), (-.75, .500)], 'x', 'nero', .005, r=.005)
    A.pannello(B, [(-.82, 1.000), (.82, 1.000), (.80, 1.140), (-.80, 1.140)], 'z', 'lucido', .005, DI, .03); quadretti(A, B, [q * (.44 + i * .057) for q in (-1, 1) for i in range(6)], (1.032, 1.070, 1.108), .031, 'coda', DI); A.pannello(B, [(-.84, .24), (.84, .24), (.80, .470), (-.80, .470)], 'z', 'nero', .005, DI, .05); A.linea(B, [(-.70, 1.18), (-.70, .545), (.70, .545), (.70, 1.18)], 'z', .004, d=DI); [A.pannello(B, P_(q, [(.52, .40), (.70, .40), (.70, .425), (.52, .425)]), 'z', 'coda', .009, DI, .008) for q in (-1, 1)]
    A.specchi(.90, 1.215, .78); return finisci(A, B, S)
def crossover():      # crossover compatto a spigoli: tetto nero, muso scuro con una riga di luce, passaruota squadrati
    A = Auto(); S = stile('crossover'); B = V = A.solido(pelle('crossover', 17000, 34))
    A.pannello(V, [(.70, 1.095), (.30, 1.345), (.02, 1.60), (-1.40, 1.60), (-1.78, 1.24), (-1.70, 1.13)], 'x', 'lucido', .0024, [(0, 1.6), (-1.6, 0)], r=0); A.pannello(V, [(.55, 1.125), (.25, 1.320), (-.02, 1.455), (-.32, 1.480), (-.32, 1.120)], 'x', 'vetro', .0048, r=[.03, .07, .07, .03, .03]); A.pannello(V, [(-.38, 1.120), (-.38, 1.480), (-.95, 1.465), (-1.30, 1.360), (-1.52, 1.215), (-1.46, 1.150)], 'x', 'vetro', .0048, r=[.03, .03, .08, .08, .04, .03])
    A.pannello(V, [(-.70, 1.150), (.70, 1.150), (.57, 1.490), (-.57, 1.490)], 'z', 'vetro', .0048, [(.1, 3.4)], .08); A.pannello(V, [(-.64, 1.160), (.64, 1.160), (.54, 1.440), (-.54, 1.440)], 'z', 'vetro', .0048, DI, .07); A.pannello(V, [(-.60, .10), (.60, .10), (.60, -1.35), (-.60, -1.35)], 'y', 'lucido', .004, [(1.42, 3)], .05); A.scatola((0, 1.478, -1.52), (.52, .011, .10), 'lucido', .010, -.10); A.scatola((0, 1.470, -1.622), (.16, .006, .005), 'coda', .002)
    A.pannello(B, [(-.66, .24), (.66, .24), (.80, .56), (.72, .800), (-.72, .800), (-.80, .56)], 'z', 'lucido', .005, AV, .02); [A.pannello(B, [(-.52, y), (.52, y), (.50, y + .010), (-.50, y + .010)], 'z', 'nero', .009, AV, .003) for y in (.36, .40, .44)]
    for q in (-1, 1): A.pannello(B, P_(q, [(.05, .878), (.60, .952), (.60, .970), (.05, .896)]), 'z', 'faro', .008, AV, .004); A.pannello(B, P_(q, [(.52, .830), (.76, .815), (.83, .885), (.78, .945), (.62, .935)]), 'z', 'lucido', .006, AV, .02); A.pannello(B, P_(q, [(.58, .850), (.74, .838), (.79, .885), (.75, .920), (.64, .912)]), 'z', 'faro', .010, AV, .015); A.pannello(B, P_(q, [(.70, .36), (.77, .40), (.77, .54), (.70, .50)]), 'z', 'nero', .008, AV, .012)
    archi(A, B, S, 'lucido', b=.130, n=7); A.pannello(B, [(.85, .10), (.85, .300), (-.92, .300), (-.92, .10)], 'x', 'nero', .0045, r=.02); A.linea(B, [(.74, 1.09), (.70, .60), (.60, .33), (-.35, .33), (-.35, 1.10)], 'x'); A.linea(B, [(-.35, .33), (-.80, .33), (-.98, .74), (-1.05, 1.12)], 'x'); [A.pannello(B, [(z, .965), (z + .17, .975), (z + .17, 1.000), (z, .990)], 'x', 'lucido', .006, r=.010) for z in (-.28, -.96)]; A.linea(B, [(.92, .500), (.30, .560), (-.90, .500)], 'x', .003)
    A.pannello(B, [(-.80, .930), (.80, .930), (.80, 1.040), (-.80, 1.040)], 'z', 'lucido', .005, DI, .02); A.pannello(B, [(-.77, .972), (.77, .972), (.77, .996), (-.77, .996)], 'z', 'coda', .009, DI, .006); [A.pannello(B, P_(q, [(.58, .945), (.78, .945), (.78, 1.025), (.66, 1.025)]), 'z', 'coda', .009, DI, .010) for q in (-1, 1)]; A.linea(B, [(-.70, 1.14), (-.70, .55), (.70, .55), (.70, 1.14)], 'z', .004, d=DI); A.pannello(B, [(-.82, .22), (.82, .22), (.78, .460), (-.78, .460)], 'z', 'nero', .005, DI, .05); A.pannello(B, [(-.40, .26), (.40, .26), (.44, .36), (-.44, .36)], 'z', 'metallo', .009, DI, .03)
    A.specchi(.88, 1.150, .60); return finisci(A, B, S)
def filo(A, B, a, b, sp, mat, off, d):      # righello dritto fra due punti (vista di fronte o di coda), specchiato
    n = np.array([-(b[1] - a[1]), b[0] - a[0]], float); n = n / np.hypot(*n) * sp / 2
    for q in (-1, 1): A.pannello(B, P_(q, [(a[0] - n[0], a[1] - n[1]), (b[0] - n[0], b[1] - n[1]), (b[0] + n[0], b[1] + n[1]), (a[0] + n[0], a[1] + n[1])]), 'z', mat, off, d, 0)
def coupe128():      # coupé rossa anni Settanta: coda sfuggente, cromature, feritoie sul montante
    A = Auto(); S = stile('coupe128'); B = V = A.solido(pelle('coupe128', 17000, 30))
    A.pannello(V, [(.575, .905), (.22, 1.215), (.12, 1.262), (-.70, 1.262), (-1.05, 1.115), (-1.18, .905)], 'x', 'metallo', .0024, r=[.03, .06, .06, .10, .10, .04]); A.pannello(V, [(.525, .925), (.20, 1.200), (.11, 1.243), (-.285, 1.245), (-.285, .920)], 'x', 'vetro', .005, r=[.03, .05, .05, .02, .02]); A.pannello(V, [(-.325, .920), (-.325, 1.245), (-.69, 1.242), (-1.02, 1.105), (-1.135, .925)], 'x', 'vetro', .005, r=[.02, .02, .09, .09, .03])
    [A.pannello(V, [(-1.17 - i * .052, 1.075 - i * .030), (-1.20 - i * .052, 1.060 - i * .030), (-1.245 - i * .052, .985 - i * .026), (-1.215 - i * .052, 1.000 - i * .026)], 'x', 'nero', .005, r=.004) for i in range(4)]
    A.pannello(V, [(-.60, .920), (.60, .920), (.50, 1.262), (-.50, 1.262)], 'z', 'metallo', .0024, [(.0, 3.4)], .06); A.pannello(V, [(-.575, .940), (.575, .940), (.48, 1.245), (-.48, 1.245)], 'z', 'vetro', .005, [(.0, 3.4)], .05); A.pannello(V, [(-.56, .955), (.56, .955), (.47, 1.245), (-.47, 1.245)], 'z', 'metallo', .0024, DI, .06); A.pannello(V, [(-.53, .975), (.53, .975), (.45, 1.225), (-.45, 1.225)], 'z', 'vetro', .005, DI, .05)
    A.pannello(B, [(-.70, .565), (.70, .565), (.70, .765), (-.70, .765)], 'z', 'metallo', .004, AV, .04); A.pannello(B, [(-.685, .580), (.685, .580), (.685, .750), (-.685, .750)], 'z', 'nero', .007, AV, .03); [A.pannello(B, [(-.27, y), (.27, y), (.27, y + .007), (-.27, y + .007)], 'z', 'metallo', .010, AV, .002) for y in (.61, .645, .68, .715)]
    for q in (-1, 1):
        for x in (.375, .565): ovale(A, B, q * x, .665, .082, .082, 'metallo', .010, e=2); ovale(A, B, q * x, .665, .070, .070, 'faro', .014, e=2)
        A.pannello(B, P_(q, [(.56, .375), (.70, .375), (.70, .415), (.56, .415)]), 'z', 'freccia', .006, AV, .008); A.pannello(B, P_(q, [(.505, .635), (.590, .635), (.590, .800), (.505, .800)]), 'z', 'coda', .009, DI, .008); A.pannello(B, P_(q, [(.594, .635), (.675, .635), (.675, .800), (.594, .800)]), 'z', 'freccia', .009, DI, .008)
    A.pannello(B, [(-.695, .615), (.695, .615), (.695, .820), (-.695, .820)], 'z', 'metallo', .003, DI, .015); A.pannello(B, [(-.685, .625), (.685, .625), (.685, .810), (-.685, .810)], 'z', 'vernice', .0055, DI, .012); [A.pannello(B, [(-.485, y), (.485, y), (.485, y + .008), (-.485, y + .008)], 'z', 'nero', .008, DI, .002) for y in (.655, .715, .775)]
    for d in (AV, DI): A.pannello(B, [(-.80, .425), (.80, .425), (.80, .505), (-.80, .505)], 'z', 'metallo', .010, d, .02); A.pannello(B, [(-.80, .455), (.80, .455), (.80, .475), (-.80, .475)], 'z', 'nero', .013, d, .004); [A.scatola((q * .42, .455, 1.905 if d is AV else -1.900), (.020, .070, .020), 'nero', .012) for q in (-1, 1)]
    A.pannello(B, [(1.74, .748), (1.74, .757), (-1.74, .772), (-1.74, .763)], 'x', 'metallo', .005, r=0); A.linea(B, [(.56, .90), (.55, .55), (.48, .285), (-.30, .285), (-.305, .92)], 'x'); A.pannello(B, [(-.255, .800), (-.120, .800), (-.120, .828), (-.255, .828)], 'x', 'metallo', .010, r=.008); A.pannello(B, [(.80, .235), (.80, .255), (-.66, .255), (-.66, .235)], 'x', 'metallo', .005, r=.004); A.linea(B, [(-.60, 1.30), (-.62, .84), (.62, .84), (.60, 1.30)], 'y', .003); A.scatola((.0, .245, -1.70), (.0, .0, .0) if 0 else (.16, .020, .06), 'nero', .010)
    A.specchi(.735, .965, .42); return finisci(A, B, S)
def furgoneev():      # furgone elettrico a cuneo: parabrezza e muso neri in un pezzo, righe di luce lungo i montanti
    A = Auto(); S = stile('furgoneev'); B = V = A.solido(pelle('furgoneev', 17000, 40))
    A.pannello(V, [(-.80, .985), (.80, .985), (.735, 1.790), (-.735, 1.790)], 'z', 'lucido', .004, AV, .09); A.pannello(V, [(-.765, 1.215), (.765, 1.215), (.695, 1.760), (-.695, 1.760)], 'z', 'vetro', .0065, AV, .08); filo(A, B, (.838, .945), (.806, 1.290), .024, 'faro', .008, [(1.55, 3.4)])
    A.pannello(B, [(-.88, .690), (.88, .690), (.86, .880), (-.86, .880)], 'z', 'lucido', .005, AV, .03); quadretti(A, B, [q * (.600 + i * .055) for q in (-1, 1) for i in range(5)], (.800, .843), .036, 'faro', AV); A.pannello(B, [(-.78, .365), (.78, .365), (.78, .600), (-.78, .600)], 'z', 'metallo', .004, AV, .03); A.pannello(B, [(-.735, .400), (.735, .400), (.735, .565), (-.735, .565)], 'z', 'nero', .008, AV, .02); [A.pannello(B, [(-.70, y), (.70, y), (.70, y + .010), (-.70, y + .010)], 'z', 'metallo', .011, AV, .003) for y in (.445, .505)]; A.pannello(B, [(-.90, .10), (.90, .10), (.90, .330), (-.90, .330)], 'z', 'nero', .005, AV, .02)
    A.pannello(V, [(1.74, 1.175), (1.12, 1.700), (-2.12, 1.720), (-2.14, 1.120), (1.40, 1.120)], 'x', 'lucido', .0024, r=[.04, .12, .06, .05, .05]); A.pannello(V, [(1.56, 1.185), (1.10, 1.640), (.68, 1.655), (.68, 1.145), (1.40, 1.145)], 'x', 'vetro', .005, r=[.03, .08, .03, .03, .04]); [A.pannello(V, [(a, 1.145), (a, 1.695), (b, 1.695), (b, 1.145)], 'x', 'vetro', .005, r=.035) for a, b in ((.60, -.62), (-.68, -2.09))]
    archi(A, B, S, b=.105); A.pannello(B, [(1.12, .10), (1.12, .345), (-.98, .345), (-.98, .10)], 'x', 'nero', .0045, r=.02); A.linea(B, [(1.60, 1.13), (1.50, .82), (1.16, .72), (1.08, .37), (.66, .37), (.64, 1.72)], 'x'); A.linea(B, [(.60, .37), (-.92, .37), (-1.02, .74), (-1.02, 1.12)], 'x'); [A.pannello(B, [(z, .985), (z + .17, .985), (z + .17, 1.012), (z, 1.012)], 'x', 'nero', .007, r=.010) for z in (.70, .40)]; A.linea(B, [(-.98, 1.010), (-2.20, 1.010)], 'x', .0035)
    [A.pannello(V, P_(q, [(.035, 1.140), (.700, 1.140), (.670, 1.700), (.035, 1.700)]), 'z', 'vetro', .005, DI, .04) for q in (-1, 1)]; A.linea(B, [(0, .36), (0, 1.80)], 'z', .005, d=DI)
    for q in (-1, 1): A.pannello(B, P_(q, [(.800, .720), (.870, .720), (.845, 1.330), (.785, 1.330)]), 'z', 'lucido', .005, DI, .02); [A.pannello(B, P_(q, [(.812, y), (.858, y), (.853, y + .085), (.808, y + .085)]), 'z', 'coda' if y > .85 else 'freccia', .009, DI, .010) for y in (.750, .860, .970, 1.080, 1.190)]
    A.pannello(B, [(-.90, .10), (.90, .10), (.90, .360), (-.90, .360)], 'z', 'nero', .005, DI, .03); A.specchi(.985, 1.180, 1.22); return finisci(A, B, S)
def goccia():      # citycar tonda e retrò: fari sporgenti ai lati del muso, barra paraurti chiara, tetto nero davanti
    A = Auto(); S = stile('goccia'); B = V = A.solido(pelle('goccia', 17000, 26))
    A.pannello(V, [(.78, .995), (.47, 1.350), (.34, 1.425), (-.70, 1.430), (-1.08, 1.220), (-1.25, .965), (-.60, .960)], 'x', 'lucido', .0024, r=[.05, .14, .14, .22, .18, .06, .05]); A.pannello(V, [(.72, 1.005), (.45, 1.325), (.32, 1.400), (-.125, 1.408), (-.125, .980)], 'x', 'vetro', .005, r=[.04, .12, .12, .03, .03]); A.pannello(V, [(-.185, .980), (-.185, 1.408), (-.69, 1.408), (-1.055, 1.205), (-1.20, .985)], 'x', 'vetro', .005, r=[.03, .03, .20, .16, .05])
    A.pannello(V, [(-.625, 1.060), (.625, 1.060), (.530, 1.475), (-.530, 1.475)], 'z', 'lucido', .003, [(.1, 3.4)], .09); A.pannello(V, [(-.595, 1.080), (.595, 1.080), (.500, 1.430), (-.500, 1.430)], 'z', 'vetro', .005, [(.1, 3.4)], .08); A.pannello(V, [(-.50, .50), (.50, .50), (.50, -.35), (-.50, -.35)], 'y', 'lucido', .004, [(1.38, 3)], .06); A.pannello(V, [(-.47, 1.00), (.47, 1.00), (.42, 1.380), (-.42, 1.380)], 'z', 'vetro', .005, DI, .10)
    for q in (-1, 1):
        A.solido(cilz(q * .565, .800, .098, 1.50, 1.700, 'lucido', 32)); ovale(A, A.pezzi[-1], q * .565, .800, .086, .086, 'faro', .003, e=3.2); ovale(A, A.pezzi[-2], q * .565, .800, .064, .064, 'lucido', .006, e=3.2); ovale(A, A.pezzi[-3], q * .565, .800, .030, .030, 'faro', .009, e=2)
        A.scatola((q * .30, .470, 1.915), (.024, .085, .018), 'nero', .012); ovale(A, B, q * .505, .640, .088, .088, 'lucido', .006, DI, 3.2); ovale(A, B, q * .505, .640, .074, .074, 'coda', .010, DI, 3.2); ovale(A, B, q * .505, .640, .040, .040, 'lucido', .013, DI, 3.2)
    A.pannello(B, [(-.62, .415), (.62, .415), (.62, .525), (-.62, .525)], 'z', 'metallo', .012, AV, .03); A.pannello(B, [(-.60, .370), (.60, .370), (.60, .465), (-.60, .465)], 'z', 'metallo', .010, DI, .03); A.pannello(B, [(-.70, .08), (.70, .08), (.66, .235), (-.66, .235)], 'z', 'nero', .005, AV, .03); A.pannello(B, [(-.70, .08), (.70, .08), (.62, .270), (-.62, .270)], 'z', 'nero', .005, DI, .04)
    A.linea(B, [(.80, .99), (.74, .55), (.70, .235), (-.145, .235), (-.155, .97)], 'x'); A.linea(B, [(-.155, .235), (-.66, .235), (-.78, .62), (-1.02, .96)], 'x'); [A.pannello(B, [(z, .885), (z + .12, .885), (z + .12, .908), (z, .908)], 'x', 'metallo', .008, r=.009) for z in (-.10, -.88)]; A.pannello(B, [(.82, .08), (.82, .205), (-.72, .205), (-.72, .08)], 'x', 'nero', .0045, r=.02); A.linea(B, [(-.56, 1.90), (-.50, 1.08), (.50, 1.08), (.56, 1.90)], 'y', .003); A.linea(B, [(-.54, .95), (-.50, .56), (.50, .56), (.54, .95)], 'z', .004, d=DI)
    A.specchi(.800, 1.035, .66); return finisci(A, B, S)
def granturismo():      # sportiva elettrica bassa: calotta nera dal cofano alla coda, lama di luce, minigonna scavata
    A = Auto(); S = stile('granturismo', gomma=1.25); B = V = A.solido(pelle('granturismo', 19000, 30))
    A.pannello(V, [(-.36, 1.70), (.36, 1.70), (.56, 1.05), (.60, .10), (.50, -.85), (.34, -1.45), (-.34, -1.45), (-.50, -.85), (-.60, .10), (-.56, 1.05)], 'y', 'lucido', .004, [(.62, 3)], [.10, .10, .2, .2, .2, .10, .10, .2, .2, .2]); A.pannello(V, [(-.30, 1.42), (.30, 1.42), (.51, .92), (.54, .22), (-.54, .22), (-.51, .92)], 'y', 'vetro', .007, [(.66, 3)], .08); A.pannello(V, [(-.45, -.62), (.45, -.62), (.32, -1.32), (-.32, -1.32)], 'y', 'vetro', .007, [(.66, 3)], .06); A.pannello(V, [(.42, .960), (.10, 1.100), (-.50, 1.130), (-.78, 1.010), (-.55, .935)], 'x', 'vetro', .007, r=.05)
    filo(A, B, (.02, .572), (.62, .610), .016, 'faro', .009, [(1.3, 3.4)]); filo(A, B, (.60, .609), (.86, .668), .020, 'faro', .009, [(1.3, 3.4)]); A.pannello(B, [(-.50, .15), (.50, .15), (.40, .330), (-.40, .330)], 'z', 'nero', .005, AV, .04); [A.pannello(B, P_(q, [(.58, .16), (.80, .20), (.72, .330), (.54, .290)]), 'z', 'nero', .005, AV, .03) for q in (-1, 1)]
    A.pannello(B, [(-.70, .565), (.70, .565), (.72, .700), (-.72, .700)], 'z', 'lucido', .004, [(-3.4, -1.3)], .03); A.pannello(B, [(-.84, .720), (.84, .720), (.84, .742), (-.84, .742)], 'z', 'coda', .008, [(-3.4, -1.3)], .005); A.pannello(B, [(-.60, .10), (.60, .10), (.50, .400), (-.50, .400)], 'z', 'nero', .004, DI, .05); [A.scatola((x, .185, -2.12), (.006, .055, .09), 'lucido', .004) for x in (-.30, -.10, .10, .30)]
    A.pannello(B, [(.92, .08), (.80, .235), (-.62, .410), (-.90, .300), (-.92, .08)], 'x', 'nero', .0045, r=.03); A.linea(B, [(.80, .86), (.62, .36), (.10, .33), (-.55, .43), (-.62, .93)], 'x'); A.pannello(B, [(-.48, .720), (-.32, .715), (-.32, .732), (-.48, .737)], 'x', 'lucido', .006, r=.006); A.linea(B, [(1.60, .690), (.20, .640), (-1.00, .800)], 'x', .003)
    A.specchi(.860, .895, .66); return finisci(A, B, S)
def monovolume():      # ammiraglia a tre file: scudo luminoso, sottile riga di fari, lama chiara sotto il paraurti
    A = Auto(); S = stile('monovolume'); B = V = A.solido(pelle('monovolume', 19000, 44))
    A.pannello(V, [(1.50, 1.290), (.92, 1.590), (.40, 1.690), (-1.90, 1.665), (-2.28, 1.480), (-2.30, 1.180), (.90, 1.200)], 'x', 'metallo', .0022, r=[.04, .14, .14, .16, .12, .06, .06]); A.pannello(V, [(1.44, 1.295), (.90, 1.565), (.38, 1.665), (.38, 1.222), (.92, 1.222)], 'x', 'vetro', .005, r=[.03, .12, .04, .03, .05]); A.pannello(V, [(.31, 1.220), (.31, 1.668), (-.86, 1.668), (-.86, 1.215)], 'x', 'vetro', .005, r=.035); A.pannello(V, [(-.93, 1.215), (-.93, 1.668), (-1.88, 1.645), (-2.24, 1.470), (-2.265, 1.205)], 'x', 'vetro', .005, r=[.03, .03, .14, .10, .05])
    A.pannello(V, [(-.80, 1.330), (.80, 1.330), (.66, 1.770), (-.66, 1.770)], 'z', 'vetro', .005, [(.3, 3.4)], .10); A.pannello(V, [(-.66, .45), (.66, .45), (.66, -1.90), (-.66, -1.90)], 'y', 'lucido', .004, [(1.6, 3)], .10); A.pannello(V, [(-.68, 1.190), (.68, 1.190), (.62, 1.500), (-.62, 1.500)], 'z', 'vetro', .005, DI, .08)
    ovale(A, B, 0, .700, .530, .300, 'faro', .005, e=3.2); ovale(A, B, 0, .700, .512, .282, 'lucido', .0085, e=3.2); [A.pannello(B, [(q * .03, y), (q * .43, y), (q * .43, y + .012), (q * .03, y + .012)][::q], 'z', 'faro', .012, AV, .003) for q in (-1, 1) for y in (.54, .64, .74, .84)]; A.pannello(B, [(-.006, .46), (.006, .46), (.006, .93), (-.006, .93)], 'z', 'faro', .012, AV, 0)
    filo(A, B, (.0, 1.045), (.60, 1.005), .014, 'faro', .008, AV)
    for q in (-1, 1): A.pannello(B, P_(q, [(.56, .965), (.83, .985), (.90, 1.075), (.66, 1.045)]), 'z', 'lucido', .006, AV, .02); [ovale(A, B, q * (.665 + i * .075), 1.005 + i * .015, .026, .020, 'faro', .010) for i in range(3)]; ovale(A, B, q * .79, .50, .095, .150, 'nero', .004, inc=q * .35)
    filo(A, B, (.93, .620), (.80, .345), .026, 'faro', .008, AV); A.pannello(B, [(-.80, .305), (.80, .305), (.80, .328), (-.80, .328)], 'z', 'metallo', .010, AV, .006); A.pannello(B, [(-.84, .10), (.84, .10), (.84, .270), (-.84, .270)], 'z', 'nero', .005, AV, .03)
    A.pannello(B, [(-.88, .930), (.88, .930), (.88, 1.010), (-.88, 1.010)], 'z', 'lucido', .005, DI, .02); A.pannello(B, [(-.86, .955), (.86, .955), (.86, .982), (-.86, .982)], 'z', 'coda', .009, DI, .006); A.pannello(B, [(-.86, .10), (.86, .10), (.80, .400), (-.80, .400)], 'z', 'nero', .005, DI, .05); A.pannello(B, [(-.70, .385), (.70, .385), (.70, .405), (-.70, .405)], 'z', 'metallo', .009, DI, .005); A.linea(B, [(-.78, 1.55), (-.80, .46), (.80, .46), (.78, 1.55)], 'z', .004, d=DI)
    A.pannello(B, [(1.24, .10), (1.24, .290), (-1.08, .290), (-1.08, .10)], 'x', 'nero', .0045, r=.02); A.pannello(B, [(1.20, .300), (1.20, .318), (-1.06, .318), (-1.06, .300)], 'x', 'metallo', .006, r=.004); A.linea(B, [(1.42, 1.26), (1.34, .72), (1.22, .34), (.345, .34), (.345, 1.21)], 'x'); A.linea(B, [(.345, .34), (-.98, .34), (-.98, 1.20)], 'x'); [A.pannello(B, [(z, 1.075), (z + .19, 1.075), (z + .19, 1.098), (z, 1.098)], 'x', 'metallo', .007, r=.009) for z in (.42, .10)]; A.linea(B, [(-.99, 1.120), (-2.35, 1.120)], 'x', .003)
    A.specchi(1.01, 1.290, .98); return finisci(A, B, S)
def poligono():      # citycar sfaccettata: calotta di vetro con tetto nero, tre graffi di luce per lato
    A = Auto(); S = stile('poligono'); B = V = A.solido(pelle('poligono', 17000, 40))
    A.pannello(V, [(1.30, .995), (.95, 1.70), (-1.95, 1.70), (-1.95, .995)], 'x', 'lucido', .0024, [(0, 1.6), (-1.6, 0)], r=0); A.pannello(V, [(1.02, 1.030), (.12, 1.385), (-.28, 1.410), (-.28, 1.030)], 'x', 'vetro', .005, r=[.03, .06, .03, .03]); A.pannello(V, [(-.34, 1.030), (-.34, 1.410), (-1.18, 1.400), (-1.42, 1.040)], 'x', 'vetro', .005, r=[.03, .03, .06, .04])
    A.pannello(V, [(-.66, 1.005), (.66, 1.005), (.50, 1.440), (-.50, 1.440)], 'z', 'vetro', .005, [(.0, 3.4)], .08); A.pannello(V, [(-.54, 1.060), (.54, 1.060), (.44, 1.370), (-.44, 1.370)], 'z', 'vetro', .005, DI, .06)
    A.pannello(B, [(-.78, .200), (.78, .200), (.74, .415), (-.74, .415)], 'z', 'nero', .004, AV, .04); A.pannello(B, [(-.80, .180), (.80, .180), (.76, .400), (-.76, .400)], 'z', 'nero', .004, DI, .04); A.pannello(B, [(-.80, .600), (.80, .600), (.80, .790), (-.80, .790)], 'z', 'lucido', .004, DI, .03)
    for i in range(3): filo(A, B, (.52 + i * .02, .520 + i * .050), (.83, .560 + i * .055), .014, 'faro', .009, AV); filo(A, B, (.50 + i * .02, .640 + i * .045), (.78, .655 + i * .045), .016, 'coda', .009, DI)
    A.pannello(B, [(.90, .10), (.80, .285), (-.72, .285), (-.85, .10)], 'x', 'nero', .0045, r=.02); A.linea(B, [(1.02, 1.00), (.86, .62), (.74, .31), (-.40, .31), (-.62, .60), (-.70, 1.00)], 'x'); A.pannello(B, [(-.56, .905), (-.42, .905), (-.42, .925), (-.56, .925)], 'x', 'lucido', .006, r=.008); A.linea(B, [(1.45, .800), (.10, .620), (-1.50, .840)], 'x', .003); archi(A, B, S, 'lucido', b=.075, n=10)
    A.specchi(.840, 1.040, .62); return finisci(A, B, S)
TUTTE = {'fuoristradaev': fuoristradaev, 'coupe128': coupe128, 'furgoneev': furgoneev, 'goccia': goccia, 'granturismo': granturismo, 'monovolume': monovolume, 'poligono': poligono, 'pandacross': pandacross, 'multipla': multipla, 'crossover': crossover, 'saetta': saetta, 'cin5e': cin5e, 'cinque': cinque}
if __name__ == '__main__': esegui(TUTTE, 'nuove', {k: dict(a=90000, b=5200, c=1500) for k in TUTTE})
