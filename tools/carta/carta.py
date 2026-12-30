"""Pianta di gioco dalla carta regionale + OSM. Regola: ciò che non è nei dati non esce da qui.
Uscite: public/data/viterbo-carta.bin (json compresso) e public/data/viterbo-citta.json (solo gli elementi OSM che servono ancora)."""
import gzip, pickle, sys, collections
from base import *
from shapely.ops import nearest_points, linemerge
import shapely
from quote import H
E = osm(); tg = lambda e: e.get('tags') or {}
CAR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service'}
PIEDI = {'pedestrian', 'footway', 'steps', 'path', 'track', 'cycleway'}
NOTI = {'Palazzo dei Priori', 'Rocca Albornoz', 'Loggia', 'Palazzo dei Papi', 'Cattedrale di San Lorenzo', 'Torre dei Priori'}
U = lambda L: unary_union(L) if L else Polygon()
Q = QUADRO

# ---------- edifici: volumi rilevati, con piede e gronda
V = []
for r, R in strato('UN_VOL'):
    if r['UN_VOL_POR'] == '08': continue
    for p in solo_poli(poli(R)):
        if p.intersects(Q) and Q.contains(p.representative_point()): V.append([p, R[0][:, 2].min(), r['UN_VOL_QE'], r['UN_VOL_POR']])
noti = [(tg(e)['name'], forma(e)) for e in E if tg(e).get('building') and tg(e).get('name') in NOTI]; NP = U([p for _, p in noti])
confronto = {n: max([v[2] - v[1] for v in V if v[0].intersection(p).area > .3 * v[0].area] or [0]) for n, p in noti}; print('monumenti, altezza rilevata:', {k: round(v, 1) for k, v in confronto.items()})
V = [v for v in V if v[0].intersection(NP).area < .5 * v[0].area]
# volumetti minimi: si uniscono al vicino con cui condividono più muro, se la gronda è simile
T = STRtree([v[0] for v in V]); morti = set()
for i in sorted(range(len(V)), key=lambda i: V[i][0].area):
    p, z, q, k = V[i]
    if p.area > 30 or k != '01': continue
    b = None
    for j in T.query(p.buffer(.05)):
        if j == i or j in morti or V[j][3] != '01' or abs(V[j][2] - q) > (6 if p.area < 6 else 1.2): continue
        s = V[j][0].boundary.intersection(p.buffer(.05)).length
        if s > 1 and (b is None or s > b[0]): b = (s, j)
    if b:
        u = U([V[b[1]][0], p.buffer(.01)])
        if u.geom_type == 'Polygon': V[b[1]][0] = u; V[b[1]][1] = min(V[b[1]][1], z); morti.add(i)
V = [v for i, v in enumerate(V) if i not in morti]
# passaggi sotto gli edifici: carreggiate rilevate "in sottopasso", vie OSM coperte, porte della cinta
def _pub(t): return t.get('access') not in ('private', 'no', 'customers')
SOTTO = U([poli(R) for r, R in strato('AC_VEI_AC_VEI_SUP_SR') if r['AC_VEI_LIV'] == '01' and poli(R).area < 120] + [LineString([pj(p) for p in e['geometry']]).buffer(1.5, cap_style=2) for e in E if e['type'] == 'way' and 'highway' in tg(e) and _pub(tg(e)) and (tg(e).get('tunnel') == 'building_passage' or tg(e).get('covered') in ('yes', 'arcade'))])
VANO = U([Point(pj(e)).buffer(4) for e in E if e['type'] == 'node' and tg(e).get('historic') == 'city_gate']); nv = []; npass = 0; SOTTO_ = Parti(SOTTO)
for p, z, q, k in V:
    if k == '01' and p.intersects(VANO): p = p.difference(VANO)
    so = SOTTO_.a(p); i = p.intersection(so) if k == '01' else Polygon()
    if i.area > 1: npass += 1; nv += [[x, z, q, '04'] for x in solo_poli(i) if q - z > 4.4]; p = p.difference(so)
    nv += [[x, z, q, k] for x in solo_poli(p) if x.area > .8]
V = nv
# banchi di mercato rilevati nel 2014 dove oggi OSM (e l'ortofoto 2023) mostrano un parcheggio
PKG = U([forma(e) for e in E if tg(e).get('amenity') == 'parking' and e['type'] == 'way' and tg(e).get('access') not in ('private', 'no', 'customers') and tg(e).get('parking') in (None, 'surface')]); COR_P = U([LineString([pj(p) for p in e['geometry']]).buffer(7) for e in E if e['type'] == 'way' and tg(e).get('service') == 'parking_aisle' and tg(e).get('access') not in ('private', 'no', 'customers')]); _ob = U([forma(e) for e in E if tg(e).get('building')]); _n = len(V)
PC_ = Parti(PKG.union(COR_P)); OB_ = Parti(_ob); V = [v for v in V if not (v[2] - v[1] < 5 and v[0].intersection(PC_.a(v[0])).area > .5 * v[0].area and v[0].intersection(OB_.a(v[0])).area < .3 * v[0].area)]; print('banchi tolti dai parcheggi', _n - len(V))
print('passaggi aperti sotto edifici', npass)
BT = U([v[0] for v in V if v[3] != '04'] + [NP]).buffer(0); ARCHI = [v for v in V if v[3] == '04']; print('volumi', len(V), 'archi con passaggio', len(ARCHI))
BTL = Parti(BT); OB = [(forma(e), tg(e)) for e in E if tg(e).get('building')]; OT = STRtree([o[0] for o in OB])

# ---------- strade OSM
def privata(t): return any(t.get(k) in ('private', 'no', 'customers', 'delivery', 'permit') for k in ('access', 'foot')) and t.get('foot') not in ('yes', 'designated', 'permissive') and t.get('motorcar') != 'yes' or t.get('service') == 'driveway' or t.get('highway') in ('proposed', 'construction', 'elevator', 'corridor') or t.get('tunnel') == 'yes' and t['highway'] in PIEDI or t.get('indoor') == 'yes'
LS = []
for e in E:
    t = tg(e)
    if e['type'] == 'way' and 'highway' in t and t.get('area') != 'yes' and len(e['geometry']) > 1:
        l = LineString([pj(p) for p in e['geometry']])
        if l.intersects(Q): LS.append((e, t, l, t['highway'].replace('_link', ''), not privata(t)))
# un vialetto che passa sotto una porta della cinta aperta a tutti: pubblico a piedi solo fra i due incroci con vie pubbliche ai lati della porta
_k = lambda p: (round(p['lat'], 6), round(p['lon'], 6)); _pn = {_k(p) for e, t, l, k, u in LS if u for p in e['geometry']}
_po = {_k(e) for e in E if e['type'] == 'node' and tg(e).get('historic') == 'city_gate' and tg(e).get('foot') == 'yes' and tg(e).get('access') not in ('private', 'no')}
for e, t, l, k, u in list(LS):
    if u or t.get('service') != 'driveway' or t.get('access') or t.get('foot'): continue
    g = [_k(p) for p in e['geometry']]
    for i in [i for i, p in enumerate(g) if p in _po]:
        a = [j for j in range(i) if g[j] in _pn]; b = [j for j in range(i + 1, len(g)) if g[j] in _pn]
        if a and b: LS.append((e, {'highway': 'pedestrian'}, LineString([pj(p) for p in e['geometry'][a[-1]:b[0] + 1]]), 'pedestrian', True)); print('porta raggiunta da un vialetto, aperta a piedi', pj(e['geometry'][i]))
PUBL = [x for x in LS if x[4] and x[3] in CAR | PIEDI]; PRIV = U([x[2] for x in LS if not x[4]]); PL = [x[2] for x in PUBL]; PT = STRtree(PL); print('vie pubbliche che ancora sbattono contro un edificio:', [(t.get('name', ''), k, round(l.intersection(BTL.a(l)).length), {a: t[a] for a in ('tunnel', 'covered', 'layer', 'indoor') if a in t}, tuple(round(v) for v in l.intersection(BT).centroid.coords[0])) for _, t, l, k, _ in PUBL if l.intersection(BT).length > 5][:40]); print('vie OSM pubbliche', len(PUBL), 'private o chiuse', len(LS) - len(PUBL))
dentro = lambda p, g=0: any(PL[i].intersection(p).length > g for i in PT.query(p))

# ---------- superfici rilevate
vei = [(r, p) for r, R in strato('AC_VEI_AC_VEI_SUP_SR') for p in solo_poli(poli(R)) if p.intersects(Q)]
ped = [(r, p) for r, R in strato('AC_PED_AC_PED_SUP_SR') for p in solo_poli(poli(R)) if p.intersects(Q)]
aatt = [p for r, R in strato('AATT') for p in solo_poli(poli(R)) if p.intersects(Q)]
verde = [p for n in ('AR_VRD_AR_VRD_SUP', 'CL_AGR_CL_AGR_SUP', 'PS_INC') for r, R in strato(n) for p in solo_poli(poli(R)) if p.intersects(Q)]
bosco = [p for r, R in strato('BOSCO') for p in solo_poli(poli(R)) if p.intersects(Q)]
campi = [(r['ATTR_SP_TY'], p) for r, R in strato('ATTR_SP') for p in solo_poli(poli(R)) if p.intersects(Q)]
isole = [p for r, R in strato('MAN_TR_MAN_TR_SUP') for p in solo_poli(poli(R)) if p.intersects(Q)]
park_osm = [(forma(e), tg(e)) for e in E if tg(e).get('amenity') == 'parking' and e['type'] == 'way']
W, INT = cinta(E); INT = INT.buffer(0)

import time; print('strati letti', round(time.process_time()), flush=True)
# carreggiate pubbliche: tutto tranne pertinenze (0307), parcheggi non riconosciuti come pubblici e tratti serviti solo da vie private
PRIV_ = Parti(PRIV)
def pubblica(r, p):
    z = r['AC_VEI_ZON']
    if z == '0307' or (r['AC_VEI_SED'] == '03' and p.area > 100): return False
    if z == '0301': return dentro(p, 3) or any(o.intersection(p).area > .3 * p.area and t.get('access') not in ('private', 'customers', 'no') for o, t in park_osm)
    if PRIV_.a(p).intersection(p).length > 6 and not dentro(p, 3): return False
    return True
CARR = [(r, p) for r, p in vei if pubblica(r, p)]; ROAD = U([p for _, p in CARR]).buffer(.05).buffer(-.05)
MARC = [p for r, p in ped if r['AC_PED_ZON'] == '01' and r['AC_PED_SED'] == '01']; SCALE = [p for r, p in ped if r['AC_PED_ZON'] == '06']; PIAZ = [p for r, p in ped if r['AC_PED_ZON'] == '09']

# muri e recinzioni rilevati (la quota è quella di sommità)
MU = []
for n, k in (('MU_SOS_MSOS_SUP_L', 'S'), ('MU_DIV_MU_DIV_SUP_L', 'M')): MU += [(k, s) for r, R in strato(n) for s in R if len(s) > 1 and LineString(s[:, :2]).intersects(Q)]
MU += [({'13': 'R', '02': 'C', '19': 'H', '95': 'R'}.get(r['EL_DIV_TY'], 'R'), s) for r, R in strato('EL_DIV') for s in R if len(s) > 1 and LineString(s[:, :2]).intersects(Q)]
ML = [LineString(s[:, :2]) for _, s in MU]; MT = STRtree(ML)

print('corridoi', round(time.process_time()), flush=True)
# corridoi per le vie OSM che la carta non disegna come strada (vicoli, passaggi, viali dei parchi)
AA = STRtree(aatt); NV = [p for p in verde if p.area / max(p.length, 1) < 2.2]; NVT = STRtree(NV); COR = []; COR_S = []; ROAD_ = Loc(ROAD); BT_ = Parti(BT)
for e, t, l, k, _ in PUBL:
    f = l.intersection(Q)
    resto = f.difference(U([ROAD_.a(f.buffer(1)), U([p for p in MARC + PIAZ + SCALE if p.intersects(f)])]).buffer(.3)) if not f.is_empty else f
    if resto.is_empty or resto.length < 1: continue
    r = 1.3 if k in PIEDI else 1.9; C = resto.buffer(r, cap_style=2)
    for A, tr in ((aatt, AA), (NV, NVT)):
        for i in tr.query(resto): C = C.union(resto.buffer(3.6).intersection(A[i])) if A[i].intersection(resto).length > 2 else C
    sb = [ML[i].buffer(.12) for i in MT.query(C) if not ML[i].crosses(resto)]; C = C.difference(BT_.a(C)).difference(U(sb))
    C = U([p for p in solo_poli(C) if p.distance(resto) < .05]); COR.append(C); COR_S.append((C, t, k))
# parchi, giardini pubblici, piazze
PARCHI = [forma(e) for e in E if e['type'] != 'node' and (tg(e).get('leisure') in ('park', 'playground') and tg(e).get('access') not in ('private', 'no') or tg(e).get('leisure') == 'garden' and tg(e).get('name') and tg(e).get('access') not in ('private', 'no'))]
PZ = [forma(e) for e in E if e['type'] != 'node' and (tg(e).get('place') == 'square' or 'highway' in tg(e) and (tg(e).get('area') == 'yes' or e['type'] == 'relation')) and tg(e).get('access') not in ('private', 'no')]
print('parchi', [(round(p.centroid.x), round(p.centroid.y), round(p.area)) for p in PARCHI if not p.is_empty], 'piazze', len(PZ))
PRV = U([p for r, p in vei if r['AC_VEI_ZON'] == '0307']); PZ = [p.difference(PRV) for p in PZ]

# ---------- cinta: passaggi reali
porte = [e for e in E if e['type'] == 'node' and tg(e).get('historic') == 'city_gate']; ing = [e for e in E if e['type'] == 'node' and tg(e).get('barrier') == 'entrance' and Point(pj(e)).distance(W) < 1]
SM = U([l for (k, _), l in zip(MU, ML) if k in 'SM' and l.distance(W) < 3])
import time; print('cinta', round(time.process_time()), flush=True)
def aggancia(l):
    n = max(1, int(l.length / 2.5)); o = []; v = [l.project(Point(c)) for c in l.coords]; ts = sorted(set(v) | {l.length * i / n for i in range(n + 1)})
    for t in ts:
        p = l.interpolate(t); q = nearest_points(SM, p)[0]
        if q.distance(p) < 2.4: p = q
        r = nearest_points(ROAD, p)[0]; d = r.distance(p)              # la faccia, non l'asse, sta sul filo della strada
        if .01 < d < .85: p = Point(p.x + (p.x - r.x) / d * (.85 - d), p.y + (p.y - r.y) / d * (.85 - d))
        if not o or Point(o[-1]).distance(p) > .3 or t == l.length: o.append((p.x, p.y))
    while len(o) > 3:                                                  # punte dovute all'aggancio (assenti nel tracciato OSM): via
        k = [(LineString([o[i - 1], o[i + 1]]).distance(Point(o[i])), i) for i in range(1, len(o) - 1) if math.dist(o[i - 1], o[i + 1]) < 7 and min(math.dist(o[i], l.coords[j]) for j in range(len(l.coords))) > .9]
        if not k or max(k)[0] < .9: break
        o.pop(max(k)[1])
    return LineString(o).simplify(.12) if len(o) > 1 else l
WO = W; W = U([aggancia(l) for l in getattr(W, 'geoms', [W])])
PORTE = [(tg(e).get('name', ''), Point(pj(e))) for e in porte]; sc = [l.intersection(WO.buffer(.1)).centroid for _, t, l, k, _ in PUBL if k == 'steps' and 'Porta Fiorita' in dict(PORTE) and l.distance(dict(PORTE)['Porta Fiorita']) < 6 and l.crosses(WO)]
print('Porta Fiorita, scalinata a', sc); PORTE = [(n, nearest_points(W, sc[0] if n == 'Porta Fiorita' and sc else p)[0]) for n, p in PORTE if not W.is_empty]
LUCI = U([p.buffer(1.4 if n == 'Porta Fiorita' else 3.2) for n, p in PORTE] + [nearest_points(W, Point(pj(e)))[0].buffer(1.3) for e in ing if not W.is_empty])
MURA = W.buffer(.85, cap_style=2).difference(LUCI)

print('area pubblica', round(time.process_time()), flush=True)
PKP = U([p for p in solo_poli(PKG) if dentro(p, 8)]).difference(PRV)
P = U([ROAD] + MARC + PIAZ + SCALE + COR + PARCHI + PZ + isole + [PKP]).buffer(.3).buffer(-.3).difference(BT).difference(MURA).intersection(Q)
P = P.buffer(-.25).buffer(.25).difference(BT).difference(MURA); pz = solo_poli(P); pz.sort(key=lambda p: -p.area); print('area pubblica: pezzi', len(pz), [round(p.area) for p in pz[:8]], 'usati solo quelli collegati')
P = pz[0]; altri = [p for p in pz[1:] if p.area > 150 and dentro(p, 25)]; print('pezzi staccati ma percorsi da vie pubbliche:', [(round(p.area), round(p.centroid.x), round(p.centroid.y)) for p in altri]); P = U([P] + altri)
rit = [q for g in solo_poli(P) for q in (Polygon(r) for r in g.interiors) if q.area < 4 and q.intersection(BT).area + q.intersection(MURA).area < .05]; P = U([P] + [q.buffer(.05) for q in rit]).difference(BT).difference(MURA); print('ritagli sotto 4 mq chiusi nel suolo pubblico:', len(rit))   # avanzi tra due rilievi, non giardini
# ---------- filo del muro: il rilievo dall'alto segue la gronda, non il muro. Verso il suolo pubblico il muro arretra di GRONDA (STIMATO, sporto corrente di un tetto a coppi), e la striscia torna alla via.
# Fermi i monumenti e i palazzi con facciata propria, che hanno misure loro; i muri fra due case non si muovono.
GRONDA = .35; import re, json as _js, os as _os
_pal = list(_js.loads(re.search(r'\{.*\}', open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '../../src/palazzi.dati.js')).read()).group(0)).values())
fermo = lambda v: v[3] == '04' or any(v[0].centroid.distance(Point(c)) < .6 for c in _pal) or v[0].distance(Point(-173, 59)) < 9 or v[0].distance(NP) < .3
PB = Loc(P.buffer(GRONDA, join_style="mitre", mitre_limit=1.6)); nv = []; strisce_ = []; _n = 0
for v in V:
    g = v[0] if fermo(v) else v[0].difference(PB.a(v[0])); g = [x.simplify(.03) for x in solo_poli(g) if x.area > .8]
    if sum(x.area for x in g) < .6 * v[0].area: nv.append(v); continue                    # troppo piccola: resta com'è
    if g[0].area < v[0].area - .05: _n += 1; strisce_.append(v[0].difference(U(g)))
    nv += [[x, *v[1:]] for x in g]
V = nv; BT = U([v[0] for v in V if v[3] != '04'] + [NP]).buffer(0); ST = U(strisce_).difference(BT).difference(MURA).intersection(P.buffer(GRONDA + .1)); ST_ = Parti(ST)
def allarga(p):
    q = ST_.a(p.buffer(.5)).intersection(p.buffer(GRONDA + .1, join_style='mitre')); return p if q.is_empty else U([p, q]).buffer(.02).buffer(-.02).difference(BT)
MARC = [x for p in MARC for x in solo_poli(allarga(p))]; _m = U(MARC); CARR = [(k, x) for k, p in CARR for x in solo_poli(allarga(p).difference(_m) if ST_.a(p.buffer(.5)).area > .01 else p)]; ROAD = U([ROAD] + [p for _, p in CARR]).difference(_m.intersection(ST)).buffer(0)
_r = ST.difference(ROAD).difference(_m); _l = [x[2] for x in PUBL]; _tl = STRtree(_l); COR_S += [(x.buffer(.03), PUBL[i][1], PUBL[i][3]) for x in solo_poli(_r) if x.area > .05 for i in [_tl.nearest(x)]]
P = U([P, ST.buffer(.02)]).difference(BT).difference(MURA).buffer(0); pz = solo_poli(P); P = U([p for p in pz if p.area > 3]); print('muri arretrati al filo vero: edifici', _n, 'di', len(V), 'suolo restituito alle vie', round(ST.area), 'mq, di cui marciapiede e carreggiata', round(ST.area - _r.area))
totale = Q.area; print('pubblico %.0f mq = %.1f%% della zona; edifici %.1f%%; privato %.1f%%' % (P.area, P.area / totale * 100, BT.intersection(Q).area / totale * 100, 100 - (P.area + BT.intersection(Q).area) / totale * 100))
inroad = W.difference(LUCI).intersection(ROAD.buffer(-.4)); print('cinta che cade dentro una carreggiata (m):', round(inroad.length, 1), [(round(g.centroid.x), round(g.centroid.y), round(g.length, 1)) for g in getattr(inroad, 'geoms', [inroad]) if g.length > .5])
pickle.dump(dict(P=P, BT=BT, ROAD=ROAD, MURA=MURA, INT=INT, V=V, NP=NP, noti=noti, CARR=CARR, ped=ped, MARC=MARC, SCALE=SCALE, PIAZ=PIAZ, aatt=aatt, verde=verde, bosco=bosco, campi=campi, isole=isole, vei=vei, MU=MU, PUBL=PUBL, COR_S=COR_S, PARCHI=PARCHI, PZ=PZ, W=W, LUCI=LUCI, OB=OB, park_osm=park_osm, PORTE=PORTE, ING=[nearest_points(W, Point(pj(e)))[0] for e in ing], ARCHI=ARCHI, PRV=PRV, PKP=PKP), open(f'{FONTI}/pianta.pkl', 'wb'))
