"""Posti «preferiti»: le auto viste in una sola delle quattro ortofoto (auto_viste.py), nella posizione e con l'angolo della foto, anche fuori dagli stalli. Si tolgono: chi è in transito, le ombre e i cespugli presi per auto, i giardini, chi toglierebbe il passo.
Va lanciato prima di soste_fila.py. uso: soste_viste.py carta.bin [scrivi]"""
import gzip, pickle, sys, collections
from base import *
from sostebuone import buone
from scipy.spatial import cKDTree
f = sys.argv[1]; d = json.loads(gzip.open(f).read()); S = d['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S; D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); ROAD, INT = D['ROAD'], D['INT']; shapely.prepare(INT); shapely.prepare(ROAD); B = os.environ['ORTO'] + '/'
PED = ('Corso Italia', 'Via Roma', 'Via San Pellegrino', 'Piazza San Pellegrino', 'Piazza San Lorenzo', 'Piazza del Plebiscito', 'Piazza del Gesù'); tg = lambda e: e.get('tags') or {}
R = [r for r in d['strade'] if len(r[12]) > 3]; vie = [(an(r[12]), r[6] / S, r[4]) for r in R if r[3]]; L = [LineString(v[0]) for v in vie]; TL = STRtree(L)
ped = unary_union([LineString(an(r[12])).buffer(r[6] / S / 2 + 2) for r in R if r[0] in PED or not r[3] and r[1] in ('pedestrian', 'steps', 'footway')]); shapely.prepare(ped)
ED = [Polygon(an(e[0][0] if isinstance(e[0][0], list) else e[0])).buffer(.1) for e in d['edifici']]; TE = STRtree(ED); GR = [Polygon(an(g[0])).buffer(1) for g in d['gradini'] if len(g[0]) > 5]; TG = STRtree(GR); MU = [LineString(an(m[2])).buffer(.15) for m in d['muri'] if len(m[2]) > 3]; TM = STRtree(MU)
OS = list(osm()); strisce = [pj(e) for e in OS if e['type'] == 'node' and tg(e).get('highway') == 'crossing']; KV = cKDTree(np.array([pj(e) for e in OS if e['type'] == 'node' and (tg(e).get('highway') == 'bus_stop' or tg(e).get('historic') == 'city_gate')], float))
verde = []
for e in OS:      # prati, giardini, boschi e campi: lì il rilevatore prende i cespugli per auto
    if e['type'] == 'way' and len(e.get('geometry') or []) > 3 and (tg(e).get('landuse') in ('forest', 'farmland', 'orchard', 'vineyard', 'cemetery', 'meadow') or tg(e).get('leisure') in ('garden', 'park', 'pitch', 'swimming_pool') or tg(e).get('natural') in ('wood', 'scrub')):
        try: verde.append(make_valid(Polygon([pj(g) for g in e['geometry']])))
        except Exception: pass
verde = unary_union(verde); shapely.prepare(verde)
base = [[q[0] / S, q[1] / S, q[2] / 100, q[3]] for q in d['soste']]; KB = cKDTree([q[:2] for q in base]); rett = lambda q, l=2.2, w=.95: Polygon([(q[0] + math.sin(q[2]) * a + math.cos(q[2]) * b, q[1] + math.cos(q[2]) * a - math.sin(q[2]) * b) for a, b in ((-l, -w), (l, -w), (l, w), (-l, w))])
C = collections.Counter(); cand = []
for anno in (2023, 2020, 2017, 2014):
    v = json.load(open(f'{FONTI}/viste_{anno}.json')); M = np.load(f'{B}m_{anno}.npy', mmap_mode='r'); C[f'viste {anno}'] = len(v)
    for x, z, a, p in v:
        if p < .5: C['incerte'] += 1; continue
        i, j = int((x - AREA[0]) * 4), int((z - AREA[1]) * 4); T = np.asarray(M[max(0, j - 11):j + 12, max(0, i - 11):i + 12]).astype(float).reshape(-1, 3)
        if not len(T) or np.mean(T[:, 1] - (T[:, 0] + T[:, 2]) / 2 > 9) > .45: C['nel verde (colore)'] += 1; continue
        cand.append([x, z, a, 0, p])
print(len(cand), dict(C), flush=True); cand.sort(key=lambda q: -q[4]); liberi = []; pr = {}
for q in cand:         # una sola volta per posto, e non dove ce n'è già uno
    b = rett(q, 2.2, .95); k = (int(q[0] // 6), int(q[1] // 6))
    if any(rett(base[i], 2.2, .95).intersection(b).area > .4 for i in KB.query_ball_point(q[:2], 5)): C['già posto'] += 1; continue
    if any(g.intersection(b).area > .4 for u in (-1, 0, 1) for w in (-1, 0, 1) for g in pr.get((k[0] + u, k[1] + w), [])): C['doppia'] += 1; continue
    p = Point(*q[:2])
    if ped.intersects(b) or verde.contains(p) or any(ED[i].intersects(b) for i in TE.query(b)) or any(GR[i].intersects(b) for i in TG.query(b)) or any(MU[i].intersects(b) for i in TM.query(b)): C['verde, casa, muro, pedonale'] += 1; continue
    if len(TE.query(p.buffer(45))) == 0: C['fuori abitato'] += 1; continue
    if not ROAD.contains(p) and L[TL.nearest(p)].distance(p) > 45: C['lontano dalle vie'] += 1; continue
    if q[4] < .62 and not ROAD.contains(p) and L[TL.nearest(p)].distance(p) > 14: C['incerte, in cortile'] += 1; continue
    if KV.query(q[:2])[0] < 9: C['fermata, porta'] += 1; continue
    pr.setdefault(k, []).append(b); liberi.append(q)
T0 = [[*q[:4]] for q in liberi]; O, conto = buone(T0, vie, ROAD, strisce); K0 = cKDTree([q[:2] for q in T0]); nuovi = []; pr = {}
for q in O:
    if K0.query(q[:2])[0] > .8: C['troppo lontana dal ciglio: in transito'] += 1; continue
    b = rett(q); k = (int(q[0] // 6), int(q[1] // 6))
    if any(rett(base[i]).intersects(b) for i in KB.query_ball_point(q[:2], 5.5)) or any(g.intersects(b) for u in (-1, 0, 1) for w in (-1, 0, 1) for g in pr.get((k[0] + u, k[1] + w), [])): C['accostata su un altro posto'] += 1; continue
    if any(L[i].distance(b) < min(1.3, vie[i][1] / 2) for i in TL.query(b.buffer(2))): C['corsia'] += 1; continue
    pr.setdefault(k, []).append(b); nuovi.append([*q[:3], int(INT.contains(Point(*q[:2])))])
print(dict(C)); print(conto); print(len(base), '+', len(nuovi), 'in centro +', sum(q[3] for q in nuovi))
if len(sys.argv) > 2: d['soste'] += [[round(x * S), round(z * S), round(a * 100), t] for x, z, a, t in nuovi]; open(f, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':')).encode(), 9)); print('scritta', f)
