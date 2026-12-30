"""Scrive i file del gioco dalla pianta calcolata da carta.py."""
import gzip, pickle, collections, sys
from base import *
from quote import H
from shapely.ops import nearest_points
import shapely
from scipy.spatial import cKDTree as cKD
D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); globals().update(D); E = osm(); tg = lambda e: e.get('tags') or {}
U = lambda L: unary_union(L) if L else Polygon(); Q = QUADRO; shapely.prepare(P); shapely.prepare(ROAD); shapely.prepare(INT)
S = 20
TOLTE = [(240, 212, 4), (-115, -258.5, 4)]   # posti in vicoli larghi 3 m dove un'auto ferma chiuderebbe il passaggio (tools/aperte.mjs)
# ---------- varchi: dove la carta (1:5000) stringe una via pubblica più di quanto dica OpenStreetMap, vince la strada. Il varco si riapre al centro dello spazio fra le case, largo quanto in OSM
# e mai oltre il minimo per passarci (a piedi 1,5 m, in auto 2,2): larghezza STIMATA, posizione da carta e OSM.
PIEDI_ = ('pedestrian', 'footway', 'steps', 'path'); _ob = [o[0] for o in OB]; _to = STRtree(_ob); _vb = [v[0] for v in V if v[3] != '04']; _tv = STRtree(_vb); VARCHI_V = []; _elenco = collections.defaultdict(float); _dub = collections.defaultdict(float); _sp = collections.defaultdict(float)
_arc = U([v[0] for v in V if v[3] == '04'])
_basse = [v for v in V if v[3] == '01' and v[2] - v[1] < 5 and v[0].area < 60 and sum(l.intersection(v[0]).length for _, t, l, k, _u in PUBL if l.intersects(v[0])) > 3 and sum(_ob[i].intersection(v[0]).area for i in _to.query(v[0])) < .3 * v[0].area]
for v in _basse: print('volume basso in mezzo a una via, assente in OSM: tolto', [round(c) for c in v[0].centroid.coords[0]], round(v[0].area), 'm2')
V = [v for v in V if v not in _basse]; _vb = [v[0] for v in V if v[3] != '04']; _tv = STRtree(_vb)
def _spazio(T, p, L, tree):
    g = T.difference(U([L[i] for i in tree.query(T)])); c = [x for x in getattr(g, 'geoms', [g]) if x.length > .25 and x.distance(p) < 1.7]
    return min(c, key=lambda x: x.distance(p) - .2 * min(x.length, 2)) if c else None
for e, t, l, k, _ in PUBL:
    if k == 'motorway' or l.length < 1: continue
    m = 2.2 if k in ('residential', 'service', 'unclassified', 'living_street', 'tertiary', 'secondary', 'primary') and t.get('vehicle') != 'no' and t.get('motor_vehicle') not in ('no', 'private') else 1.5
    st = np.arange(0, l.length + .4, .5).clip(0, l.length); pt = shapely.line_interpolate_point(l, st); vic = np.zeros(len(st), bool); vic[_tv.query(pt, predicate='dwithin', distance=m)[0]] = True
    if not vic.any(): continue
    C = [None] * len(st)
    for i in np.where(vic)[0]:
        p = pt[i]; a, b = l.interpolate(max(0, st[i] - .4)), l.interpolate(min(l.length, st[i] + .4)); d = math.hypot(b.x - a.x, b.y - a.y) or 1; nx, ny = -(b.y - a.y) / d, (b.x - a.x) / d; T = LineString([(p.x - nx * 3.2, p.y - ny * 3.2), (p.x + nx * 3.2, p.y + ny * 3.2)])
        g = _spazio(T, p, _vb, _tv)
        if g is not None and g.length >= m - .05 and (g.distance(p) < .3 or _arc.distance(p) > 1.6): continue
        L6 = LineString([(p.x - nx * 6.2, p.y - ny * 6.2), (p.x + nx * 6.2, p.y + ny * 6.2)]); r6 = L6.difference(U([_vb[n] for n in _tv.query(L6)])).intersection(ROAD)
        if any(x.length >= m for x in getattr(r6, 'geoms', [r6])): _sp[t.get('name', k)] += .5; continue   # la carreggiata rilevata passa lì accanto, libera: è l'asse OSM fuori posto (visto nell'ortofoto), non si taglia nulla
        if (g is None or g.distance(p) > .3) and (t.get('tunnel') == 'building_passage' or t.get('covered') in ('yes', 'arcade') or _arc.distance(p) < 1.6): g = None; C[i] = (0., m if m < 2 else 2.4, nx, ny); continue   # imbocco di un passaggio coperto vero: via le schegge di muro rimaste fra l'arco e la strada
        o = _spazio(T, p, _ob, _to)
        if g is None:                                          # l'asse cade dentro una casa: si apre solo se OSM disegna quella casa e lascia la via fuori, altrimenti la chiusura resta e si segnala
            c = [_vb[n] for n in _tv.query(p.buffer(.3), predicate='intersects')]
            if o is None or o.length < .9 or any(sum(_ob[n].intersection(h).area for n in _to.query(h)) < .5 * h.area for h in c): _dub[(t.get('name', k), round(p.x / 25) * 25, round(p.y / 25) * 25)] += .5; continue
        w = min(m, max(1.3 if m < 2 else 2.0, o.length if o is not None else 0)); q = (g if g is not None else o if o is not None else p).centroid
        if g is None or g.length < w - .05: C[i] = ((q.x - p.x) * nx + (q.y - p.y) * ny, w, nx, ny)
    i = 0
    while i < len(C):
        if C[i] is None: i += 1; continue
        j = i
        while j + 1 < len(C) and (C[j + 1] is not None or j + 2 < len(C) and C[j + 2] is not None): j += 1
        idx = [n for n in range(i, j + 1) if C[n] is not None]; off = np.interp(range(i, j + 1), idx, [C[n][0] for n in idx]); lar = np.interp(range(i, j + 1), idx, [C[n][1] for n in idx]).max(); f = np.pad(off, 2, mode='edge'); off = np.convolve(f, np.ones(5) / 5, 'valid')
        nn = [C[n] or C[min(idx, key=lambda q: abs(q - n))] for n in range(i, j + 1)]; Pn = [(pt[n].x + nn[n - i][2] * off[n - i], pt[n].y + nn[n - i][3] * off[n - i]) for n in range(i, j + 1)]
        if len(Pn) == 1 or math.dist(Pn[0], Pn[-1]) < .3: Pn = [(Pn[0][0] - nn[0][3] * .5, Pn[0][1] + nn[0][2] * .5), (Pn[0][0] + nn[0][3] * .5, Pn[0][1] - nn[0][2] * .5)]
        else: a, b = np.array(Pn[0]), np.array(Pn[-1]); u, w_ = a - Pn[1], b - Pn[-2]; Pn = [tuple(a + u / (np.hypot(*u) or 1) * .5)] + Pn + [tuple(b + w_ / (np.hypot(*w_) or 1) * .5)]
        c = LineString(Pn).buffer(lar / 2, cap_style='flat', join_style='mitre', mitre_limit=2); VARCHI_V.append((c, t, k)); _elenco[t.get('name', k)] += (j - i + 1) * .5; i = j + 1
for e, t, l, k, _ in PUBL:                                     # imbocchi dei passaggi coperti: l'asse OSM si ferma al suo muro, quello della carta sporge di qualche decimetro e lascerebbe una lama di traverso
    if t.get('tunnel') != 'building_passage' or l.length < 1: continue
    c = np.array(l.coords)
    for a, b in ((c[0], c[1]), (c[-1], c[-2])):
        u = (a - b) / (math.dist(a, b) or 1); VARCHI_V.append((LineString([a - u * .3, a + u * 1.5]).buffer(1.2 if k in PIEDI_ else 1.6, cap_style='flat'), t, k))
VCU = U([c for c, _, _ in VARCHI_V]); TUN = U([c for c, t, _ in VARCHI_V if t.get('tunnel') == 'building_passage' or t.get('covered') in ('yes', 'arcade')]); nv = []; tolta = 0; _gr = []
for v in V:
    if v[3] == '04' or not v[0].intersects(VCU): nv.append(v); continue
    if v[2] - v[1] > 4.4: nv += [[x, v[1], v[2], '04'] for x in solo_poli(v[0].intersection(TUN)) if x.area > 2.5]   # passaggio coperto: sopra resta la casa
    g = v[0].difference(VCU); tolta += v[0].area - g.area; _gr.append((round(v[0].area - g.area, 1), round(v[0].area), round(v[2] - v[1], 1), [round(c) for c in v[0].intersection(VCU).centroid.coords[0]])); nv += [[x, v[1], v[2], v[3]] for x in solo_poli(g) if x.area > .8]
print('varchi riaperti', len(VARCHI_V), 'su', len(_elenco), 'vie; area tolta alle case', round(tolta, 1), 'm2;', {a: round(b, 1) for a, b in sorted(_elenco.items(), key=lambda q: -q[1])}); V = nv
# Via Ascenzi: sotto il corpo che unisce il palazzo dei Priori a quello del Podestà c'è un arco sulla strada e un passaggio pedonale per lato (foto Commons «Viterbo rathaus», Hpschaefer, CC BY-SA 3.0): i due spezzoni laterali non sono muro
if AREA[0] < -173 < AREA[2] and AREA[1] < 59 < AREA[3]:
    _asc = [p for r, R in strato('UN_VOL') if abs(R[0][:, 2].min() - 325.6) < .1 for p in solo_poli(poli(R)) if p.distance(Point(-173, 59)) < 5 and p.area < 40]; _u = U([p.buffer(.03, join_style='mitre') for p in _asc]).buffer(-.03, join_style='mitre'); assert _u.geom_type == 'Polygon' and len(_asc) == 3, (_u.geom_type, len(_asc)); print('via Ascenzi, passaggio', round(_u.area, 1), [(round(x, 2), round(z, 2)) for x, z in _u.exterior.coords], [[(round(x, 2), round(z, 2)) for x, z in p.exterior.coords] for p in _asc])
    V = [[x, v[1], v[2], v[3]] for v in V for x in (solo_poli(v[0].difference(_u.buffer(.02))) if v[0].distance(_u) < .1 else [v[0]]) if x.area > .8] + [[_u, 325.6, 342.8, '04']]; ARCHI = [v for v in V if v[3] == '04']
else: _u = Polygon(); ARCHI = [v for v in V if v[3] == '04']   # un'altra zona: niente via Ascenzi
_ap = U([VCU, _u]); BT = U([v[0] for v in V if v[3] != '04'] + [NP]).buffer(0); P = U([P, _ap.intersection(Q)]).difference(BT.buffer(-.01)).buffer(0); COR_S = COR_S + [(c.difference(ROAD), t, k) for c, t, k in VARCHI_V if c.difference(ROAD).area > .1]
# Spartitraffico, isole e aiuole chiuse fra le vie: piccole, senza case né recinzioni rilevate attorno. Sono suolo pubblico: niente confine e niente muretto.
_mt = STRtree([LineString(s[:, :2]) for _, s in MU]); _ml = _mt.geometries; _isn = []
for g in solo_poli(P):
    for r in g.interiors:
        q = Polygon(r)
        if q.area > 600 or len(_tv.query(q, predicate='intersects')) or MURA.intersects(q): continue
        b = r.buffer(.6)
        if sum(_ml[i].intersection(b).length for i in _mt.query(b)) < .25 * r.length: _isn.append(q)
P = U([P] + [q.buffer(.05) for q in _isn]).difference(BT.buffer(-.01)).difference(MURA); print('isole e aiuole fra le vie rese al suolo pubblico', len(_isn), round(sum(q.area for q in _isn)), 'm2')
# Una via pubblica non può essere tagliata dal confine: dove il suolo pubblico si interrompe lungo il suo asse (e non gira lì accanto: allora è solo l'asse OSM fuori posto) si apre un corridoio.
_cor = []; _cel = collections.Counter(); shapely.prepare(P); _p = Loc(P)
for e, t, l, k, _u in PUBL:
    if k == 'motorway' or shapely.contains(P, l): continue
    f = l.intersection(Q).difference(BT)
    for x in getattr(f.difference(_p.a(f.buffer(1))) if not f.is_empty else f, 'geoms', [f.difference(_p.a(f.buffer(1)))] if not f.is_empty else []):
        if x.geom_type != 'LineString' or x.length < .15: continue
        r = 1.1 if k in PIEDI_ or t.get('service') else 1.6; loc = _p.a(x.buffer(5)); capi = [Point(x.coords[0]), Point(x.coords[-1])]; vic = [[i for i, q in enumerate(solo_poli(loc)) if q.distance(c) < .3] for c in capi]
        if vic[0] and vic[1] and set(vic[0]) & set(vic[1]) and x.length < 12: _cel['asse fuori posto'] += 1; continue
        _cor.append((x.buffer(r).difference(BT), t, k)); _cel[k] += 1
P = U([P] + [c for c, _, _ in _cor]).difference(BT.buffer(-.01)).difference(MURA).intersection(Q).buffer(0); COR_S = COR_S + [(c.difference(ROAD), t, k) for c, t, k in _cor if c.difference(ROAD).area > .1]; print('corridoi riaperti nel confine', len(_cor), dict(_cel))
# Marciapiedi che OSM disegna o dichiara e la carta 1:5000 non riporta: accanto alla carreggiata, solo dove resta suolo pubblico libero. Posizione da OSM, larghezza STIMATA (1,5 m).
_mk = U([p for p in MARC]).buffer(.4); _nuovi = []
for e, t, l, k, _u in PUBL:
    if INT.contains(l): continue
    if t.get('footway') == 'sidewalk': _nuovi.append(l.buffer(.8, cap_style='flat')); continue
    if k in PIEDI_ or l.length < 4: continue
    lati = {s for s in ('left', 'right') if t.get('sidewalk') in (s, 'both') or t.get('sidewalk:' + s) == 'yes' or t.get('sidewalk:both') == 'yes'}
    if not lati: continue
    car = Loc(ROAD).a(l.buffer(9, cap_style='flat')) if 0 else ROAD.intersection(l.buffer(9, cap_style='flat')); car = U([q for q in solo_poli(car) if q.distance(l) < .5])
    if car.is_empty: continue
    for s in lati: _nuovi.append(car.buffer(1.5, cap_style='flat', join_style='mitre').difference(ROAD).intersection(l.buffer(11, cap_style='flat', single_sided=False)).intersection(l.buffer(11 if s == 'right' else -11, single_sided=True)))   # z a sud: per shapely la sinistra è la destra di marcia
_acc = U([p for r, p in vei if r['AC_VEI_ZON'] == '0307']).buffer(.3); _nm = U(_nuovi).intersection(P).difference(ROAD.buffer(.02)).difference(_mk).difference(_acc).difference(BT.buffer(.05)).buffer(-.35).buffer(.35); _nm = [q for q in solo_poli(_nm) if q.area > 3]; MARC = MARC + _nm; print('marciapiedi da OSM', len(_nm), round(sum(q.area for q in _nm)), 'm2 (larghezza stimata)')
# Isole spartitraffico strette o piccole: rialzate e pavimentate, con il loro cordolo. Le larghe restano a prato.
_is = [q for q in solo_poli(U(_isn + isole).intersection(P).difference(U(MARC)).buffer(-.05)) if .8 < q.area < 70 and not l.intersects(q)]; _asf = [q for q in _is if not any(c.intersects(q) for c, _, _ in _cor)]; MARC = MARC + _asf; ROAD = ROAD.difference(U(_asf)); print('isole rialzate', len(_asf), round(sum(q.area for q in _asf)), 'm2')
shapely.prepare(P); shapely.prepare(ROAD)

if '--varchi' in sys.argv: print(sorted(_gr, reverse=True)[:14]); print('assi spostati', dict(_sp)); print('dubbi', sorted(_dub.items(), key=lambda q: -q[1])); sys.exit()
# ---------- via Garibaldi: la carta dà le facciate e la fascia di sosta sul lato nord (AC_VEI_ZON 05) ma non i cordoli, che la foto Commons «VIterbo Via Garibaldi» (CryptKeeper, CC BY-SA 4.0)
# mostra su entrambi i lati. Presenza: dalla foto. Larghezza: STIMATA (1,45 m a nord, 1,30 a sud, proporzione con l'auto e la persona nella foto).
def _filo(a, b, l): return LineString([a, b]).buffer(l, cap_style='flat')
GARI = []; SOSTE_G = []
for asse, l, su in (([(199.6, 331.9), (186, 328.2)], 1.45, 1), ([(179.6, 327.6), (154, 324.5), (127.4, 322.1)], 1.45, 1), ([(116.4, 320.6), (98.4, 318.7), (79.5, 314.7)], 1.45, 1), ([(200.8, 342), (161.4, 333.6), (129, 330.2)], 1.3, -1), ([(116.4, 329.2), (95.6, 326.5)], 1.3, -1)):
    z = box(min(p[0] for p in asse), 300, max(p[0] for p in asse), 350); e = U([v[0] for v in V if v[0].intersects(z) and v[0].distance(LineString(asse)) < .8])
    GARI += [q for q in solo_poli(LineString(asse).buffer(l + 1.2, cap_style='flat', join_style='mitre').intersection(e.buffer(l, join_style='mitre')).difference(e).intersection(U([p for _, p in CARR]))) if q.area > 2]
# posti in linea nella fascia di sosta, accostati al cordolo; auto viste nell'ortofoto AGEA 2023 lungo tutta la fila. Passo 5,2 m stimato; liberi gli incroci e 5 m prima delle strisce
for r, p in CARR:
    if r['AC_VEI_ZON'] != '05' or not p.intersects(box(80, 312, 184, 332)): continue
    for q in solo_poli(p.intersection(box(80, 312, 184, 332)).buffer(-.05)):
        A = LineString([(80, 314.8), (98.4, 318.7), (116.4, 320.6), (127.4, 322.1), (154, 324.5), (179.6, 327.6), (184, 328.3)]).parallel_offset(1.45 + .2 + .95, 'left'); A = LineString(sorted(A.coords)); A = A.intersection(q.buffer(.4)); A = max(getattr(A, 'geoms', [A]), key=lambda g: g.length)
        if A.length < 8: continue
        n = int((A.length - 2) // 5.2)
        for i in range(n):
            t = (A.length - n * 5.2) / 2 + 5.2 * (i + .5); c, d0, d1 = A.interpolate(t), A.interpolate(t - 1), A.interpolate(t + 1); SOSTE_G.append([c.x, c.y, math.atan2(d1.x - d0.x, d1.y - d0.y), 1])
print('via Garibaldi: posti in linea', len(SOSTE_G))
# ---------- via Cavour: marciapiedi (segnalati da chi ci abita, si vedono come banda chiara nelle ortofoto) larghi 0,9 m STIMATI; fila di auto sul lato sinistro di marcia, riconoscibile nelle ortofoto AGEA 2014, 2017 e 2020
from shapely.ops import substring
FILA_C = []; n_c = 0; CAVM = []; CAV = next((t_[2] for t_ in PUBL if t_[1].get('name') == 'Via Cavour'), None)
if CAV is not None and AREA[0] < 0 < AREA[2]:
    _z = substring(CAV, 37, 263).buffer(5.6, cap_style='flat'); _e = U([v[0] for v in V if v[0].intersects(_z)]); CAVM = [q for q in solo_poli(_e.buffer(.9, join_style='mitre').difference(_e).intersection(_z).intersection(U([p for _, p in CARR]))) if q.area > 2]; GARI += CAVM
    for s0, s1 in ((45, 81), (89, 111), (119, 165), (174, 259)):      # metri dall'inizio della via: fuori strisce e incroci
        n = int((s1 - s0) // 5.2)
        for i in range(n):
            t = s0 + (s1 - s0) * (i + .5) / n; c, d0, d1 = (np.array(CAV.interpolate(t + k).coords[0]) for k in (0, -1.5, 1.5)); d = (d1 - d0) / np.hypot(*(d1 - d0)); nn = np.array([d[1], -d[0]])   # sinistra di marcia
            g = _e.intersection(LineString([c, c + nn * 7]))
            if g.is_empty: continue
            q = c + nn * (Point(c).distance(g) - .9 - .12 - .95); SOSTE_G.append([q[0], q[1], math.atan2(d[0], d[1]), 0]); FILA_C.append(LineString([q - d * 2.6, q + d * 2.6]).buffer(1.05, cap_style='flat')); n_c += 1
print('via Cavour: marciapiedi m2', round(U(CAVM).area), 'posti', n_c); FC = U(FILA_C); CARR = [k for r, p in CARR for k in ([(r, p.difference(FC)), ({**r, 'AC_VEI_ZON': '05'}, p.intersection(FC))] if p.intersects(FC) else [(r, p)])]
GU = U(GARI).buffer(.02); MARC = MARC + GARI; CARR = [(r, p.difference(GU)) if p.intersects(GU) else (r, p) for r, p in CARR]; ROAD = ROAD.difference(GU); shapely.prepare(ROAD); print('marciapiedi aggiunti m2', round(GU.area))
def cod(c, chiuso=True):                       # 5 cm, differenze
    a = np.round(np.asarray(c)[:, :2] * S).astype(int); a = a[:-1] if chiuso else a; k = np.ones(len(a), bool); k[1:] = (a[1:] != a[:-1]).any(1); a = a[k]; d = a.copy(); d[1:] = a[1:] - a[:-1]; return d.ravel().tolist()
def pol(g, tol=.08): return [[cod(r.coords) for r in (p.exterior, *p.interiors) if len(r.coords) > 3] for p in solo_poli(g.simplify(tol) if tol else g) if p.area > .3]
def tessere(g, L=120.):                        # spezza i poligoni enormi, così il gioco disegna solo quelli vicini
    o = []; T = solo_poli(g)
    for p in T:
        a, b, c, d = p.bounds
        if max(c - a, d - b) < L * 1.5: o.append(p); continue
        for i in range(int(a // L), int(c // L) + 1):
            for j in range(int(b // L), int(d // L) + 1): o += solo_poli(p.intersection(box(i * L - .3, j * L - .3, (i + 1) * L + .3, (j + 1) * L + .3)))
    return o
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- pavimentazioni: tipo dalla mappa OSM della via; se manca, dalla stessa via o dalla più vicina
PI = 'sett|paving_stones|cobblestone|unhewn_cobblestone|stone|paved|concrete:plates|bricks'.split('|'); TE = 'unpaved|ground|dirt|gravel|fine_gravel|earth|grass|compacted|sand|pebblestone'.split('|')
def tipo(s): return None if not s else 'b' if s in PI else 'd' if s in TE else 'a'
nome = collections.defaultdict(collections.Counter)
for e, t, l, k, _ in PUBL:
    if tipo(t.get('surface')) and t.get('name'): nome[t['name']][tipo(t['surface'])] += l.length
note = [(l, tipo(t['surface'])) for e, t, l, k, _ in PUBL if tipo(t.get('surface')) and k not in ('steps',)]; NT = STRtree([n[0] for n in note]); dedotte = collections.Counter()
def pavim(t, l, k):
    s = tipo(t.get('surface'))
    if s: return s
    if nome.get(t.get('name')): dedotte['stessa via'] += 1; return nome[t['name']].most_common(1)[0][0]
    c = l.interpolate(.5, True)
    if INT.contains(c): dedotte['via vicina'] += 1; return note[NT.nearest(c)][1]
    dedotte['predefinita'] += 1; return 'd' if k in ('track', 'path') else 'a'
PV = [pavim(t, l, k) for e, t, l, k, _ in PUBL]; PT = STRtree([x[2] for x in PUBL]); SUP = collections.defaultdict(list)
for r, p in vei:
    z = r['AC_VEI_ZON']
    if r['AC_VEI_FON'] == '02': SUP['d'].append(p); continue
    if z == '0307': SUP['c'].append(p); continue
    c = collections.Counter()
    for i in PT.query(p):
        L = PUBL[i][2].intersection(p).length
        if L > .5: c[PV[i]] += L
    if not c: i = PT.nearest(p.representative_point()); c[PV[i] if PUBL[i][2].distance(p) < 12 else 'a'] += 1
    SUP[c.most_common(1)[0][0]].append(p)
cc = {id(x[1]): PV[i] for i, x in enumerate(PUBL)}
SOPRA = collections.defaultdict(list)
SOPRA['a'].append(PKP)
for C, t, k in COR_S: SOPRA[cc.get(id(t)) or pavim(t, C.centroid.buffer(1).exterior, k)].append(C)
parco = U(PARCHI)
for p in PIAZ:                                 # slarghi e piazze: come la via censita più vicina; senza notizie, asfalto
    i = NT.nearest(p); SUP['d' if parco.intersects(p) else note[i][1] if note[i][0].distance(p) < 20 else 'a'].append(p)
SUP['b'] += SCALE
SUP['c'] += aatt; SUP['v'] += verde + bosco + isole + [p for k, p in campi if k == '02' or k == '08'];
print('pavimentazioni dedotte', dict(dedotte))
SMQ = Polygon([(229.96 + .89 * d - .46 * u, -348.62 - .46 * d - .89 * u) for d, u in ((-2, -3.2), (5.5, -3.2), (5.5, 3.2), (-2, 3.2))]); MARC = [p.difference(SMQ) for p in MARC]   # davanti a Porta San Marco il selciato arriva a filo, senza cordolo
# La carta del 2014 a volte stende il marciapiede sopra una via carrabile (tipico sotto i fornici, dove dall'alto non si vede): il cordolo resterebbe in mezzo alla strada.
# Dove l'asse di una via OSM percorribile in auto attraversa un marciapiede per più di 1 m lontano dalla carreggiata rilevata, si toglie quel varco.
_c = [p for _, p in CARR]; _tc = STRtree(_c); _tm = STRtree(MARC); VARCHI = []; VARCO_S = collections.defaultdict(list)
for (_, t, l, k, _), pv_ in zip(PUBL, PV):
    if k in ('footway', 'steps', 'path', 'pedestrian', 'cycleway', 'track', 'bridleway', 'corridor'): continue
    for i in _tm.query(l, 'intersects'):
        x = l.intersection(MARC[i])
        for j in _tc.query(x): x = x.difference(_c[j].buffer(.3))
        if x.length > 1: VARCHI.append(x.buffer(2.6)); VARCO_S[pv_].append(x.buffer(2.7))
VU = U(VARCHI); MARC = [q for p in MARC for q in (solo_poli(p.difference(VU)) if p.intersects(VU) else [p]) if not (q.area < 4 and q.distance(VU) < .1)]; print('varchi liberati dai marciapiedi:', len(VARCHI))
ord_ = ['v', 'c', 'd', 'a', 'b']; sup = [[k, [q for p in Loc(U(SUP[k]).simplify(.08), 120.).t for q in pol(p)]] for k in ord_] + [[k, [q for p in [U(SOPRA[k]).difference(ROAD)] for q in pol(p)]] for k in 'dab'] + [[k, [q for p in [U(VARCO_S[k])] for q in pol(p)]] for k in VARCO_S] + [['a', pol(U(MARC).difference(GU.buffer(.1)))]] + [['b', pol(SMQ.intersection(Polygon([(229.96 + .89 * d - .46 * u, -348.62 - .46 * d - .89 * u) for d, u in ((-2, -4), (4, -4), (4, 4), (-2, 4))])))]]
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- edifici con tipologia da OSM
OT = STRtree([o[0] for o in OB]); ed = []; torri = 0
TW = STRtree([g for g in getattr(W, 'geoms', [W])])
for p, z, q, por in V:
    b = None
    for i in OT.query(p):
        a = OB[i][0].intersection(p).area
        if a > .4 * p.area and (b is None or a > b[0]): b = (a, i)
    t = OB[b[1]][1] if b else {}; k = t.get('building', ''); f = 1 if k in ('church', 'cathedral', 'chapel') or t.get('amenity') == 'place_of_worship' else 0
    if b and 'tower' in (k, t.get('man_made')) or t.get('tower:type'): f = 2
    if b and k == 'yes' and 12 < OB[b[1]][0].area < 75 and OB[b[1]][0].centroid.distance(W) < 4.5 and p.area < 75 and q - z > 6: f = 2; torri += 1
    if por == '04': f |= 8
    ed.append([[cod(r.coords) for r in (p.exterior, *p.interiors)], round(z * 10), round(q * 10), f])
VT = STRtree([v[0] for v in V]); agg = 0
for g, t in OB:                                # torri della cinta mappate in OSM e assenti nella carta regionale (altezza non rilevata: poco sopra le mura)
    if t.get('building') == 'yes' and not t.get('name') and 12 < g.area < 75 and g.centroid.distance(W) < 4.5 and Q.contains(g.centroid) and g.geom_type == 'Polygon':
        if sum(V[i][0].intersection(g).area for i in VT.query(g)) < .3 * g.area and P.intersection(g).area < .35 * g.area: z = float(H([[g.centroid.x, g.centroid.y]])[0]); ed.append([[cod(g.exterior.coords)], round(z * 10), round(z * 10 + 115), 2]); agg += 1
print('edifici', len(ed), 'torri della cinta', torri, '+', agg)
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- scalinate: verso della salita dalle quote, gradini da 16 cm
gr = []
for r, R in [(r, R) for r, R in strato('AC_PED_AC_PED_SUP_SR') if r['AC_PED_ZON'] == '06'] + [(r, R) for r, R in strato('ATTR_SP') if r['ATTR_SP_TY'] == '15'] + list(strato('PAR_AR')):
    g = poli(R).difference(BT)
    if g.is_empty or not Q.contains(g.centroid): continue
    a = np.concatenate(R); a = a[a[:, 2] > 250]
    if len(a) < 4: continue
    c = a.mean(0); m, *_ = np.linalg.lstsq(np.c_[a[:, :2] - c[:2], np.ones(len(a))], a[:, 2], rcond=None); s = math.hypot(m[0], m[1])
    if s < .12 or s > 2: continue
    u = m[:2] / s; t = (a[:, :2] - c[:2]) @ u; L = t.max() - t.min(); n = int(round(L * s / .16))
    if n < 2 or n > 160: continue
    v = np.array([-u[1], u[0]])
    for i in range(n):
        A, B = t.min() + L * i / n, t.min() + L * (i + 1) / n; K = [c[:2] + u * x + v * y for x, y in ((A, -99), (B, -99), (B, 99), (A, 99))]
        for q in solo_poli(Polygon(K).intersection(g)):
            if q.area > .05: gr.append([cod(q.simplify(.04).exterior.coords), round((c[2] + s * (B)) * 50)])
# Porta Fiorita: la scalinata è in OpenStreetMap ma non nella carta; gradini larghi quanto l'arco, uno ogni 16 cm di salita rilevata
FI, FW, FU = np.array([2.63, 709.49]), np.array([.73, .68]), np.array([.68, -.73]); dd = np.arange(5.2, -.3, -.02); hh = np.maximum.accumulate(H(FI + dd[:, None] * FW)); k = max(2, round((hh[-1] - hh[0]) / .16)); ii = [int(np.searchsorted(hh, hh[0] + (hh[-1] - hh[0]) * i / k)) for i in range(k)] + [len(dd) - 1]
for a, b in zip(ii, ii[1:]):
    if b > a: gr.append([cod(np.array([FI + FW * dd[q] + FU * t for q, t in ((a, -1.3), (b, -1.3), (b, 1.3), (a, 1.3), (a, -1.3))])), round(hh[b] * 50)])
print('gradini', len(gr))
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- muri e recinzioni
SMR = Polygon([(229.96 + .89 * d - .46 * u, -348.62 - .46 * d - .89 * u) for d, u in ((.9, -4.5), (4.4, -4.5), (4.4, 17), (.9, 17))])   # Porta San Marco: marciapiede a filo del viale, senza muretto (foto ArteCittà)
via_osm = U([VCU] + [l.buffer(1.1 if k in PIEDI_ or t.get('service') else 1.6, cap_style=2) for e, t, l, k, _ in PUBL if k != 'motorway'] + [SMR]); shapely.prepare(via_osm); mu = []; vicino = P.buffer(1.5); shapely.prepare(vicino); wb = W.buffer(1.7); tagli = 0; shapely.prepare(wb); BTP = BT.buffer(.05); shapely.prepare(BTP); BT_ = Loc(BTP); VO_ = Loc(via_osm); QI = Q; shapely.prepare(QI)
RI_ = ROAD.buffer(-.6); RIL = Loc(RI_); shapely.prepare(RI_)
for k, s in MU:
    l = LineString(s[:, :2]); L0 = l; l = (l if QI.contains(l) else l.intersection(Q)); l = l.difference(wb) if wb.intersects(l) else l; l = l.difference(BT_.a(l.buffer(.5))) if BTP.intersects(l) else l
    if l.is_empty: continue
    if via_osm.intersects(l): a = l.length; l = l.difference(VO_.a(l.buffer(.5))); tagli += a - l.length > .3
    if k in 'RCH' and RI_.intersects(l): l = l.difference(RIL.a(l.buffer(.5)))   # recinzioni mai dentro la carreggiata rilevata
    for g in getattr(l, 'geoms', [l]):
        if g.geom_type != 'LineString' or g.length < .3: continue
        c = np.array(g.coords)[:, :2]; o = [c[0]]
        for a, b in zip(c, c[1:]):
            n = max(1, int(np.hypot(*(b - a)) / 4)); o += [a + (b - a) * i / n for i in range(1, n + 1)]
        c = np.array(o); d = np.array([L0.project(Point(q)) for q in c]); ds = np.r_[0, np.cumsum(np.hypot(*np.diff(s[:, :2], axis=0).T))]; z = np.interp(d, ds, s[:, 2])
        mu.append([k, 1 if vicino.intersects(g) else 0, cod(c, False), np.round((z - H(c)) * 20).astype(int).tolist()])
# giardini e cortili che la carta lascia aperti sulla via: un muretto basso (stimato), mai davanti a un passo carrabile, a un vialetto o a una casa
ORTI = U([poli(R) for r, R in strato('AR_VRD_AR_VRD_SUP')] + [p for p in aatt]).buffer(.6); RIL_ = U([LineString(s[:, :2]).buffer(2.2) for _, s in MU]); PASSI = U([p for r, p in vei if r['AC_VEI_ZON'] == '0307'] + [LineString([pj(q) for q in e['geometry']]).buffer(2) for e in E if e['type'] == 'way' and 'highway' in tg(e) and len(e.get('geometry', [])) > 1]).buffer(.8)
bordo = Loc(P.simplify(.2).boundary); ORTI_ = Loc(ORTI); VIETATO = Loc(U([RIL_, PASSI, BT.buffer(.5), W.buffer(4)])); nb = 0; mb = 0
for i_, t_ in enumerate(bordo.t):
    g = t_.intersection(ORTI_.a(t_)).difference(VIETATO.a(t_)) if not t_.is_empty else t_; g = shapely.line_merge(g) if g.geom_type == 'MultiLineString' else g
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'LineString' or q.length < 3.5: continue
        q = q.simplify(.25); n = max(1, int(q.length / 4)); c = np.array([q.interpolate(x).coords[0] for x in sorted({q.project(Point(k)) for k in q.coords} | {q.length * x / n for x in range(n + 1)})]); mu.append(['B', 1, cod(c, False), [16] * len(np.unique(np.round(c * S), axis=0))]); nb += 1; mb += q.length
        if len(mu[-1][2]) // 2 != len(mu[-1][3]): mu[-1][3] = [16] * (len(mu[-1][2]) // 2)
print('muretti stimati', nb, 'tratti', round(mb), 'm')
print('muri', collections.Counter(m[0] for m in mu), 'interrotti da una via pubblica', tagli)
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- confine dell'area pubblica (dove non ci sono già edifici)
cf = [cod(np.array(g.coords), False) for g in (lambda m: getattr(m, 'geoms', [m]))(shapely.line_merge(P.simplify(.12).boundary.difference(BT.buffer(.3)))) if g.geom_type == 'LineString' and g.length > .2]
pub = pol(U(tessere(P)) if 0 else P, .1); print('confine', len(cf), 'tratti')
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- ponti
# Lo strato PONTE porta la sommità dei parapetti: la quota su cui si passa è quella della carreggiata rilevata sopra (AC_VEI/AC_PED sede 02, o le vie che vi si attaccano)
po = []; PF = []; PQT = [R[0][0] for r, R in strato('PT_QUO') if r['PT_QUO_SED'].startswith('01')]; VZ, VA = [np.concatenate([q for r, R in strato('AC_VEI_AC_VEI_SUP_SR') for q in R if f(r)]) for f in (lambda r: r['AC_VEI_SED'] == '02', lambda r: r['AC_VEI_SED'] == '01' and r['AC_VEI_LIV'] == '02')]
sopra = lambda t: t.get('bridge') not in (None, 'no') or int((t.get('layer') or '0').split(';')[0] or 0) > 0
for r, R in strato('PONTE'):
    g = poli(R)
    if g.distance(Point(-887, -1362)) < 1 and g.area > 2000:     # Circonvallazione Almirante: la carta dà alle due carreggiate quote diverse di 4 m e 70 cm di luce sulla Cassia Nord. STIMATO: piano unico dalla quota rilevata a ovest
        g = g.intersection(box(-1100, -1500, -893, -1200))       # (324,5) al suolo a est, sopra Strada Tuscanese (luce 4,3 m); sulla Cassia Nord le vie restano a raso
        R = [np.array([(px_, pz_, 324.5 + (px_ + 1028) / 135 * -1.15) for px_, pz_ in solo_poli(g)[0].exterior.coords])]
        PF.append(g); ring = R[0][:-1]; t_ = np.round(ring[:, :2] * S).astype(int); ring = ring[np.r_[True, (t_[1:] != t_[:-1]).any(1)]]; po.append([cod(np.r_[ring, ring[:1]]), np.round(ring[:, 2] * 50).astype(int).tolist(), round(float(np.median(ring[:, 2])) * 50)]); print('viadotto Almirante stimato', round(g.area)); continue
    if Q.contains(g.centroid) and g.area > 4:
        x = g.representative_point(); a = np.concatenate(R); a = a[a[:, 2] > 250]; md = float(np.median(a[:, 2])); sotto = H([[x.x, x.y]])[0]
        def su(A): v = A[shapely.contains_xy(g.buffer(1.2), A[:, 0], A[:, 1])]; return v[(v[:, 2] > md - 4.5) & (v[:, 2] < md + .4) & (v[:, 2] > sotto + 1.2)]
        v = su(VZ); v = v if len(v) >= 3 else su(VA); pq = [q for q in PQT if g.contains(Point(q[:2])) and abs(q[2] - md) < 1.2]
        if pq: v = np.array([[*q, pq[0][2]] for q in np.array(g.exterior.coords if g.geom_type == 'Polygon' else solo_poli(g)[0].exterior.coords)[:4, :2]])      # un punto quotato a terra sull'impalcato vale più di tutto
        if len(v) < 3 and (md - sotto < 1.5 or np.ptp(a[:, 2]) > 3.2):
            if md - sotto >= 1.5: print('impalcato con quote incoerenti, escluso', round(x.x), round(x.y))
            continue
        ring = np.array(solo_poli(g)[0].exterior.coords)[:-1]; kd = cKD(a[:, :2]); zr = a[kd.query(ring[:, :2])[1], 2]; t_ = np.round(ring[:, :2] * S).astype(int); k_ = np.r_[True, (t_[1:] != t_[:-1]).any(1)]; ring, zr = ring[k_], zr[k_]      # cod() toglie i vertici doppi: le quote devono seguirli
        if len(v) >= 3:                                                      # piano ai minimi quadrati sulla carreggiata: niente gradini fra un vertice e l'altro
            c = v.mean(0); m, *_ = np.linalg.lstsq(np.r_[np.c_[v[:, :2] - c[:2], np.ones(len(v))], [[1, 0, 0], [0, 1, 0]]], np.r_[v[:, 2] - c[2], 0, 0], rcond=None); z = c[2] + (ring[:, :2] - c[:2]) @ m[:2] + m[2]
        else: z = zr
        # impalcato troppo basso su una via che gli passa sotto: la carta non ha rilevato la trincea o la rampa, e il ponte murerebbe la via. Non si disegna: le due vie restano a raso (limite noto).
        zm = z.mean() if len(v) < 3 else None; franco = [(round(float(((c[2] + (q_ - c[:2]) @ m[:2] + m[2]) if zm is None else zm) - H([q_])[0]), 1), t_.get('name', k_)) for _, t_, l_, k_, _u in PUBL if not sopra(t_) and l_.intersection(g).length > 3 and min(Point(l_.coords[0]).distance(g), Point(l_.coords[-1]).distance(g)) > 1 for q_ in [np.array(l_.intersection(g).centroid.coords[0])]]
        if any(f_ < 3.2 and f_ > .35 for f_, _n in franco): print('impalcato troppo basso su', min(franco), 'non disegnato: vie a raso', round(x.x), round(x.y)); continue
        PF.append(g); po.append([cod(np.r_[ring, ring[:1]]), np.round(z * 50).astype(int).tolist(), round(float(np.median(z)) * 50)]); print('ponte %.0f %.0f mq %.0f parapetto %.1f carreggiata %.1f (%d punti) suolo sotto %.1f' % (x.x, x.y, g.area, md, np.median(z), len(v), sotto), 'quote', z.min().round(1), z.max().round(1))
HA_PONTE = [any(l.intersection(y).length > 3 for _, t, l, k, _ in PUBL if sopra(t)) for y in PF]      # c'è una via che OSM dà sul ponte: le altre passano sotto
def impalcato(t, q):
    if t.get('tunnel') not in (None, 'no') or int((t.get('layer') or '0').split(';')[0] or 0) < 0: return -1
    b = max(((y.intersection(LineString(q)).length, h) for h, y in enumerate(PF) if sopra(t) or not HA_PONTE[h] and (sopra_o := LineString(q).difference(y.buffer(1)).intersection(y.buffer(6)), sopra_o.is_empty or min(abs(H(shapely.get_coordinates(sopra_o)) - po[h][2] / 50)) < 2)[1] or y.area > 2000 and y.intersection(LineString(q)).length > .8 * LineString(q).length), default=(0, -1)); return b[1] if b[0] > 3 else -1
TOL_ = Loc(P.buffer(.9)); ROAD_ = Loc(ROAD); CORS = U([p for r, p in CARR if r['AC_VEI_ZON'] not in ('0301', '04', '05')]).buffer(.05).buffer(-.05); shapely.prepare(CORS); CORS_ = Loc(CORS); STALLI = U([p for r, p in CARR if r['AC_VEI_ZON'] == '0301']); shapely.prepare(STALLI); print('strade…', flush=True)
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- strade per traffico, percorsi e nomi: larghezza e mezzeria misurate sulla carreggiata, marciapiedi veri
MT2 = STRtree(MARC); AGG = P.buffer(-.8); shapely.prepare(AGG); AGG_ = Loc(AGG); st = []; vuote = 0; spost = 0
def dentro_via(p):                             # vertici OSM finiti fuori dall'area rilevata: al punto pubblico più vicino
    q = Point(p)
    if P.contains(q): return p
    k = AGG_.a(q.buffer(4.5)); return p if k.is_empty else nearest_points(k, q)[0].coords[0]
for (e, t, l, k, _), pv in zip(PUBL, PV):
    c = np.array([dentro_via(p) for p in l.coords]); car = k in {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service'} and t.get('motor_vehicle') not in ('no', 'private') and t.get('vehicle') not in ('no', 'private') and t.get('access') not in ('no', 'private')
    ow = -1 if t.get('oneway') == '-1' else 1 if t.get('oneway') in ('yes', '1', 'true') or t.get('junction') == 'roundabout' else 0
    bont = [TOL_.a(LineString([a, b])).length > .93 * np.hypot(*(b - a)) for a, b in zip(c, c[1:])]; i = 0
    while i < len(bont):
        if not bont[i]: i += 1; continue
        j = i
        while j < len(bont) and bont[j]: j += 1
        q = c[i:j + 1]; i = j; w = []; of = []; mk = {1: [], -1: []}; hit = 0; n = 0
        for a, b in zip(q, q[1:]):
            L = np.hypot(*(b - a))
            if L < .5: continue
            nn = np.array([-(b - a)[1], (b - a)[0]]) / L
            for s in np.arange(min(2, L / 2), L, 5.):
                m = a + (b - a) * s / L; n += 1; T = LineString([m - nn * 16, m + nn * 16])
                if STALLI.contains(Point(m)): hit += 1; w.append(3.4); of.append(0)      # corsia interna di un parcheggio
                elif CORS.contains(Point(m)):
                    hit += 1; X = CORS_.a(T); X = shapely.line_merge(X) if X.geom_type == 'MultiLineString' else X; g = [x for x in getattr(X, 'geoms', [X]) if x.distance(Point(m)) < .01]
                    if g: u = sorted((np.array(x) - m) @ nn for x in g[0].coords); w.append(u[-1] - u[0]); of.append((u[-1] + u[0]) / 2)
                for i2 in MT2.query(T):
                    x = MARC[i2].intersection(T)
                    if not x.is_empty and x.distance(Point(m)) < 9: d = (np.array(x.centroid.coords[0]) - m) @ nn; mk[1 if d > 0 else -1].append(d)
        if n == 0: continue
        car2 = car and hit > .8 * n; W2 = float(np.percentile(w, 35)) if w else 1.9; O2 = float(np.median(of)) if of else 0
        if car2 and W2 < 2.2: car2 = False
        f = lambda v: round(float(np.median(v)) * 20) if len(v) > .5 * n else 0
        st.append([t.get('name', ''), k, pv, 1 if car2 else 0, ow, int(float((t.get('lanes') or '0').split(';')[0] or 0)) or (1 if ow else 2), round(min(W2, 14) * 20), round(O2 * 20), f(mk[-1]), f(mk[1]), 1 if t.get('junction') == 'roundabout' else 0, impalcato(t, q), cod(q, False), 0 if t.get('lane_markings') == 'no' else 1 if t.get('lanes') else 2])   # segnaletica: 0 assente per OSM, 1 corsie mappate, 2 da stimare
print('strade', len(st), 'carrabili', sum(s[3] for s in st), 'con marciapiede rilevato', sum(1 for s in st if s[8] or s[9]))
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- arredi: solo nodi mappati, mai in carreggiata
fuori = U([ROAD] + [p for r, p in vei if r['AC_VEI_ZON'] != '0307'] + [C for C, t, k in COR_S if k not in ('footway', 'steps', 'path', 'pedestrian')]).buffer(.35); shapely.prepare(fuori); lib = P.difference(fuori); lbd = Loc(lib.buffer(-.12)); shapely.prepare(lib); shapely.prepare(BT); lbi = lib.buffer(-.12); shapely.prepare(lbi); shapely.prepare(LUCI); arr = collections.defaultdict(list); scart = collections.Counter(); LUX = LUCI.buffer(4)
def lato(p, l, verso, dmax=9):                 # punto pubblico fuori dalla carreggiata, a destra di chi arriva
    s = l.project(p); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); d = np.array([b.x - a.x, b.y - a.y]); d = d / (np.hypot(*d) or 1) * verso; dx = np.array([-d[1], d[0]])   # z a sud: la destra di (dx,dz) è (-dz,dx)
    for r in np.arange(1.2, dmax, .15):
        q = Point(p.x + dx[0] * r, p.y + dx[1] * r)
        if BT.contains(q): return None
        if lbi.contains(q) and not LUX.contains(q): return [round(q.x, 2), round(q.y, 2), round(math.atan2(-d[0], -d[1]), 2)]
ND = {}
for e, t, l, k, _ in PUBL:
    for i, p in enumerate(e['geometry']): ND.setdefault((round(p['lat'], 7), round(p['lon'], 7)), []).append((l, t, k))
CROCI = []
for e in E:
    if e['type'] != 'node': continue
    t = tg(e); p = Point(pj(e)); h = t.get('highway'); vie = [v for v in ND.get((round(e['lat'], 7), round(e['lon'], 7)), []) if v[2] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service', 'living_street')]
    if not Q.contains(p): continue
    if h == 'crossing' and vie:
        CROCI.append((e, t, p, vie)); continue
    if 0:
        m = t.get('crossing:markings') or t.get('crossing')
        if m in (None, 'unmarked', 'no', 'informal') and t.get('crossing') in (None, 'unmarked', 'no', 'informal') or t.get('crossing:markings') == 'no': scart['attraversamenti senza strisce'] += 1; continue
        l = vie[0][0]; s = l.project(p); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); d = np.array([b.x - a.x, b.y - a.y]); d /= np.hypot(*d) or 1; nn = np.array([-d[1], d[0]]); g = ROAD_.a(LineString([(p.x - nn[0] * 12, p.y - nn[1] * 12), (p.x + nn[0] * 12, p.y + nn[1] * 12)])); g = shapely.line_merge(g) if g.geom_type == 'MultiLineString' else g
        g = [x for x in getattr(g, 'geoms', [g]) if x.distance(p) < .3 and x.length > 2]
        if g: u = sorted((np.array(x) - (p.x, p.y)) @ nn for x in g[0].coords); arr['strisce'].append([round(p.x, 2), round(p.y, 2), round(math.atan2(d[0], d[1]), 3), round(u[0], 2), round(u[-1], 2)])
    elif h in ('traffic_signals', 'stop', 'give_way') or t.get('highway') == 'crossing' and t.get('crossing') == 'traffic_signals':
        n = 0
        for l, vt, k in vie[:1]:
            dr = t.get('direction') or t.get('traffic_signals:direction'); ow = vt.get('oneway')
            for v in ([1] if dr == 'forward' or ow == 'yes' else [-1] if dr == 'backward' or ow == '-1' else [1, -1] if h == 'traffic_signals' else []):
                q = lato(p, l, v)
                if q: arr[h].append(q); n += 1
                if h == 'traffic_signals' or l.length < 3: continue
                # linea d'arresto dipinta: sulla carreggiata rilevata, nella metà destra se la via è a doppio senso
                s = l.project(p); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); d = np.array([b.x - a.x, b.y - a.y]); d = d / (np.hypot(*d) or 1) * v; nn = np.array([-d[1], d[0]])
                g = ROAD_.a(LineString([(p.x - nn[0] * 9, p.y - nn[1] * 9), (p.x + nn[0] * 9, p.y + nn[1] * 9)])); g = shapely.line_merge(g) if g.geom_type == 'MultiLineString' else g; g = [x for x in getattr(g, 'geoms', [g]) if x.distance(p) < .3 and x.length > 2]
                if g: u = sorted((np.array(x) - (p.x, p.y)) @ nn for x in g[0].coords); u0, u1 = max(u[0], -7), min(u[-1], 7); arr['arresto'].append([round(p.x, 2), round(p.y, 2), round(math.atan2(d[0], d[1]), 3), round(u0 if ow in ('yes', '-1') else (u0 + u1) / 2, 2), round(u1, 2), 1 if h == 'stop' else 0])
        if not n: scart[h + ' senza posto certo fuori strada'] += 1
    elif t.get('amenity') in ('bench', 'waste_basket') or t.get('barrier') == 'bollard' or h in ('street_lamp', 'bus_stop'):
        k = t.get('amenity') or t.get('barrier') or h
        if k != 'bollard' and fuori.contains(p):
            q = nearest_points(lib.intersection(p.buffer(5)), p)[0] if lib.distance(p) < 4 else Point(1e6, 0)
            if q.distance(p) > 3: scart[k + ' in carreggiata'] += 1; continue
            p = Point(q.x + (q.x - p.x) * .15, q.y + (q.y - p.y) * .15)
        if BT.contains(p) or LUX.contains(p) and k != 'bollard': scart[k + ' in edificio o porta'] += 1; continue
        r = nearest_points(ROAD_.a(p.buffer(40)) if ROAD.distance(p) < 39 else Point(p.x, p.y + 1), p)[0]; arr[k].append([round(p.x, 2), round(p.y, 2), round(math.atan2(r.x - p.x, r.y - p.y), 2)])
arr['bollard'] = [[231.7, -349.52, 0.] if math.hypot(b[0] - 229.96, b[1] + 348.62) < 3 else b for b in arr['bollard']]   # Porta San Marco: il paletto è al centro dell'arco (foto ArteCittà), OSM lo dà 40 cm di lato
# Strisce: una volta sola, larghe quanto la propria carreggiata e non quanto l'incrocio. La larghezza si legge sulla stessa via qualche metro prima e dopo; quelle in mezzo a un incrocio, o che ne coprono un'altra, non si dipingono.
def _sez(l, s):
    p = l.interpolate(s); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); d = np.array([b.x - a.x, b.y - a.y]); d /= np.hypot(*d) or 1; nn = np.array([-d[1], d[0]])
    T = LineString([(p.x - nn[0] * 12, p.y - nn[1] * 12), (p.x + nn[0] * 12, p.y + nn[1] * 12)]); g = ROAD.intersection(T); g = shapely.line_merge(g) if g.geom_type == 'MultiLineString' else g; g = [x for x in getattr(g, 'geoms', [g]) if x.distance(p) < .3 and x.length > 2]
    return (d, *(lambda u: (u[0], u[-1]))(sorted((np.array(x) - (p.x, p.y)) @ nn for x in g[0].coords))) if g else None
fatte = []; cs = collections.Counter(); ordine = lambda q: (q[1].get('crossing:markings') not in (None, 'no'), q[1].get('crossing') in ('marked', 'zebra', 'uncontrolled', 'traffic_signals'))
for e, t, p, vie in sorted(CROCI, key=ordine, reverse=True):
    m = t.get('crossing:markings') or t.get('crossing')
    if m in (None, 'unmarked', 'no', 'informal') and t.get('crossing') in (None, 'unmarked', 'no', 'informal') or t.get('crossing:markings') == 'no': scart['attraversamenti senza strisce'] += 1; continue
    l = vie[0][0]; s = l.project(p); q0 = _sez(l, s)
    if not q0: cs['senza carreggiata'] += 1; continue
    d, u0, u1 = q0; dirs = [(lambda a, b: math.atan2(b.x - a.x, b.y - a.y))(v[0].interpolate(max(0, v[0].project(p) - 1)), v[0].interpolate(min(v[0].length, v[0].project(p) + 1))) for v in vie]
    if any(abs(math.sin(x - dirs[0])) > .45 for x in dirs): cs['nel mezzo di un incrocio'] += 1; continue
    vz = [q for k in (-10, -7, -4.5, 4.5, 7, 10) if 0 <= s + k <= l.length for q in [_sez(l, s + k)] if q]
    if vz: u0, u1 = max(u0, float(np.median([q[1] for q in vz])) - .6), min(u1, float(np.median([q[2] for q in vz])) + .6)
    u0, u1 = max(u0, -8), min(u1, 8)
    if u1 - u0 < 2: cs['troppo stretta'] += 1; continue
    nn = np.array([-d[1], d[0]]); c = np.array([p.x, p.y]); R_ = Polygon([c + nn * u + d * v for u, v in ((u0, -1.5), (u1, -1.5), (u1, 1.5), (u0, 1.5))])
    if any(R_.buffer(.5).intersects(o[0]) or o[0].centroid.distance(R_.centroid) < 7 and abs(math.sin(o[1] - dirs[0])) < .35 and abs((np.array(o[0].centroid.coords[0]) - c) @ nn) < 3 for o in fatte): cs['doppioni'] += 1; continue
    fatte.append((R_, dirs[0])); arr['strisce'].append([round(p.x, 2), round(p.y, 2), round(math.atan2(d[0], d[1]), 3), round(u0, 2), round(u1, 2)])
    if t.get('crossing') != 'traffic_signals' and vie[0][2] not in ('service', 'living_street'):      # il segnale (fig. II 303) è obbligatorio dove non c'è semaforo: posizione STIMATA
        ow = vie[0][1].get('oneway')
        for v in ([1] if ow == 'yes' else [-1] if ow == '-1' else [1, -1]):
            q = lato(Point(p.x - d[0] * v * 1.9, p.y - d[1] * v * 1.9), l, v, 11)
            if q: arr['attraversamento'].append(q)
print('strisce', len(fatte), dict(cs))
# linea d'arresto: mezzo metro prima delle strisce, mai sopra
for a in arr['arresto']:
    dx, dz = math.sin(a[2]), math.cos(a[2]); L_ = lambda: LineString([(a[0] - dz * a[3], a[1] + dx * a[3]), (a[0] - dz * a[4], a[1] + dx * a[4])]).buffer(.35)
    for _i in range(24):
        if not any(o[0].buffer(.4).intersects(L_()) for o in fatte): break
        a[0] = round(a[0] - dx * .25, 2); a[1] = round(a[1] - dz * .25, 2)
# sensi unici: dal dato OSM il verso; il palo sta sul margine destro a inizio (senso unico) e fine (senso vietato) del tratto. Posizione STIMATA.
_OW = [(l, 1 if t.get('oneway') in ('yes', '1', 'true') else -1, t, k) for e, t, l, k, _ in PUBL if t.get('oneway') in ('yes', '1', 'true', '-1') and k in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street') and t.get('junction') != 'roundabout' and l.length > 6 and Q.contains(l)]
_kn = lambda c: (round(c[0], 1), round(c[1], 1)); _gr = collections.Counter(); _in = collections.defaultdict(list); _fu = collections.defaultdict(list)
for e, t, l, k, _ in PUBL:
    if k not in PIEDI_ and k != 'track':
        for i, c in enumerate(l.coords): _gr[_kn(c)] += 1 if i in (0, len(l.coords) - 1) else 2
_or = [(np.array(l.coords)[::v], t, k) for l, v, t, k in _OW]
for c, t, k in _or: _fu[_kn(c[0])].append(c[1] - c[0]); _in[_kn(c[-1])].append(c[-1] - c[-2])
_ang = lambda a, b: float(a @ b / ((np.hypot(*a) * np.hypot(*b)) or 1))
for c, t, k in _or:
    l = LineString(c); a, b = _kn(c[0]), _kn(c[-1])
    if _gr[a] > 2 and not any(_ang(c[1] - c[0], x) > .75 for x in _in[a]) and l.length > 14:
        q = lato(l.interpolate(min(7, l.length / 2)), l, 1)
        if q: arr['senso_unico'].append(q)
    if _gr[b] > 2 and not any(_ang(c[-1] - c[-2], x) > .75 for x in _fu[b]) and l.length > 14:
        q = lato(l.interpolate(l.length - min(6, l.length / 2)), l, -1)
        if q: arr['senso_vietato'].append(q)
# pali veri mai uno sull'altro
_pali = []; 
for k in ('traffic_signals', 'stop', 'give_way', 'bus_stop', 'attraversamento', 'senso_vietato', 'senso_unico'):
    n0 = len(arr[k]); keep = []
    for a in arr[k]:
        if k in ('attraversamento', 'senso_vietato', 'senso_unico') and any(math.dist(a[:2], b) < 1.6 for b in _pali): continue
        _pali.append(a[:2]); keep.append(a)
    arr[k] = keep
print('arredi reali', {k: len(v) for k, v in arr.items()}, 'scartati', dict(scart))
# alberi: carta regionale + OSM, senza doppioni, mai in strada o in un edificio
al = [tuple(R[0][0][:2]) for r, R in strato('ALBERO')] + [pj(e) for e in E if e['type'] == 'node' and tg(e).get('natural') == 'tree']; al = [p for p in al if Q.contains(Point(p))]; ok = []; G = set(); sv = fuori; shapely.prepare(sv); btb = BT.buffer(.4); shapely.prepare(btb); via = 0
for p in al:
    c = (int(p[0] // 2.5), int(p[1] // 2.5)); q = Point(p)
    if any((c[0] + i, c[1] + j) in G for i in (-1, 0, 1) for j in (-1, 0, 1)) or sv.contains(q) or btb.contains(q) or W.distance(q) < 1.5: via += 1; continue
    G.add(c); ok.append([round(p[0] * 20), round(p[1] * 20)])
bs = [q for p in bosco for q in pol(p, .5)]; print('alberi', len(ok), 'scartati', via, 'boschi', len(bs))
# mezzi in sosta: posti di solito occupati nelle foto aeree (soste.py); 1 = dentro le mura
ps = [[round(x * S), round(z * S), round(a * 100), int(INT.contains(Point(x, z)))] for x, z, a, v in json.load(open(f'{FONTI}/soste.json'))] if os.path.exists(f'{FONTI}/soste.json') else []; ps = [q for q in ps if all(math.hypot(q[0] / S - g[0], q[1] / S - g[1]) > 4 for g in SOSTE_G) and all(math.hypot(q[0] / S - x, q[1] / S - z) > r for x, z, r in TOLTE)] + [[round(x * S), round(z * S), round(a * 100), 1 + 2 * b] for x, z, a, b in SOSTE_G]; import sostebuone; ps, _cs = sostebuone.buone([[q[0] / S, q[1] / S, q[2] / 100, q[3]] for q in ps], [(np.cumsum(np.array(r[12]).reshape(-1, 2), 0) / S, r[6] / S, r[4]) for r in st if r[3] and len(r[12]) > 3], ROAD, [(q[0], q[1]) for q in arr['strisce']]); ps = [[round(x * S), round(z * S), round(a * 100), t] for x, z, a, t in ps]; print('posti auto', len(ps), _cs)   # 1 = dentro le mura, 2 = stallo blu (foto)
mr = []                                       # marciapiedi a riquadri di 64 m; i larghi anche a 4 m, perché seguano il terreno (i tagli stanno su multipli di 4)
for p in Loc(U(MARC).simplify(.05).difference(BT).intersection(P.buffer(2)), 64.).t:
    for q in solo_poli(p):
        mr += [k for x in (Loc(q, 4.).t if q.area / q.length > 1.3 else [q]) for k in pol(x, 0)]
pr = [[n, round(p.x, 2), round(p.y, 2)] for n, p in PORTE]; ing = [[round(p.x, 2), round(p.y, 2)] for p in ING]
ch = [[round(x * 10), round(z * 10), round(q * 10), k] for x, z, q, k in json.load(open(f'{FONTI}/chiome.json'))] if os.path.exists(f'{FONTI}/chiome.json') else []; print('chiome nei giardini', len(ch))
doc = dict(chiome=ch, s=S, la=LA, lo=LO, dx=OSM_DX, dz=OSM_DZ, area=AREA, sup=sup, edifici=ed, gradini=gr, muri=mu, confine=cf, pub=pub, marc=mr, ponti=po, strade=st, arredi=arr, alberi=ok, boschi=bs, soste=ps, porte=pr, ingressi=ing, mura=[cod(np.array(g.coords), False) for g in getattr(W, 'geoms', [W]) if not g.is_empty], interno=[] if INT.is_empty else cod(INT.simplify(1).exterior.coords))
f = gzip.compress(json.dumps(doc, separators=(',', ':'), default=float).encode(), 9); open(f'{USCITA}/viterbo-carta.bin', 'wb').write(f); print('KB', len(f) // 1024, {k: len(json.dumps(v, default=float)) // 1024 for k, v in doc.items()})
import time; print("%5.1f" % time.process_time(), flush=True)
# ---------- estratto OSM ridotto: monumenti, nomi, fontane, acqua
NOTI = {n for n, _ in noti}; el = []
for e in E:
    t = tg(e)
    if t.get('building') and t.get('name') or t.get('amenity') == 'fountain' or t.get('natural') == 'water' or t.get('place') or t.get('historic') and t.get('barrier') != 'city_wall' or t.get('tourism') and t.get('name'):
        if e['type'] == 'relation': e = {**e, 'members': [m for m in e['members'] if m['type'] == 'way']}
        t = {k: t[k] for k in t if k in ('name', 'building', 'amenity', 'natural', 'place', 'historic', 'tourism', 'height', 'building:levels', 'man_made', 'tower:type', 'leisure')}
        el.append({k: v for k, v in {**e, 'tags': t}.items() if k not in ('bounds', 'nodes')})
json.dump(dict(version=.6, osm3s=dict(timestamp_osm_base=json.load(open(f'{FONTI}/osm/v.json'))['osm3s']['timestamp_osm_base']), elements=el), open(f'{USCITA}/viterbo-citta.json', 'w'), separators=(',', ':')); print('estratto OSM', len(el), 'elementi')
