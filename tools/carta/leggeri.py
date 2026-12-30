"""Manufatti leggeri. La carta regionale disegna chioschi, edicole, dehors, tettoie e baracche come volumi uguali alle case: senza altro il gioco li costruisce in pietra o intonaco.
La tabella EDI_MIN dice però quali sono precari (EDI_MIN_PR = 1) e quali tettoie (tipo 14). Qui il dato passa ai volumi, nei bit alti di edifici[i][3]:
 16 precario · 32·k genere (0 baracca o box, 1 edicola, 2 dehors, 3 chiosco) · 128 tettoia aperta.
Che un volume sia precario, dove sta e quanto è alto è rilevato; il genere è STIMATO da ciò che OpenStreetMap ha accanto. L'aspetto (tinte, teli, pannelli) è STIMATO.
Prima si tolgono i precari su suolo pubblico che l'ortofoto del 2023 non mostra più (palchi, gazebo di eventi, cantieri del 2014): si rappresenta la città di tutti i giorni.
Dopo marciapiedi.py; non cambia né l'ordine né la forma degli altri edifici. Si può rilanciare."""
import collections, gzip, json, os, pickle, sys
import numpy as np, shapefile, shapely
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union as U
from shapely.strtree import STRtree
from base import *
F_ = f"{os.environ['USCITA']}/viterbo-carta.bin"; C = json.loads(gzip.open(F_).read()); S = C['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
D = pickle.load(open(f"{os.environ['FONTI']}/pianta.pkl", 'rb'))
T = {r['CLASSID']: r for r in (x.as_dict() for x in shapefile.Reader(dbf=open(f"{os.environ['FONTI']}/s345/EDI_MIN.dbf", 'rb')).iterRecords())}
M = [(T[r['CLASSREF']], p) for r, R in strato('EDI_MIN_CR_EDF_IS') for p in solo_poli(poli(R)) if QUADRO.contains(p.centroid) and T[r['CLASSREF']]['EDI_MIN_PR'] in (1, '1', '01')]; TM = STRtree([p for _, p in M])
CIBO = {'cafe', 'bar', 'restaurant', 'fast_food', 'ice_cream', 'pub'}; bar = []; edi = []
for e in osm():
    t = e.get('tags') or {}; q = pj(e) if 'lon' in e else None
    if q is None and e.get('geometry'): g = [pj(p) for p in e['geometry']]; q = np.mean(g, 0)
    if q is None: continue
    if t.get('amenity') in CIBO: bar.append(Point(*q))
    if t.get('shop') == 'newsagent' or t.get('kiosk') == 'newsagent': edi.append(Point(*q))
TB, TE = STRtree(bar), STRtree(edi); dist = lambda T_, G, p: p.distance(G[T_.nearest(p)])
PZ = U([p for r, p in D['ped']] + [p for r, p in D['CARR']] + D['MARC']).buffer(.3); shapely.prepare(PZ); conta = collections.defaultdict(list)
# guardati uno per uno sull'ortofoto 2023 (vista dall'alto a 22 m di lato): qui non c'è nulla, oppure l'albero sopra impedisce di confermarlo
SPARITI = [(-451, 237), (-453, 276), (-57, 1), (-77, 5), (-79, 9), (-157, -119), (-241, 482), (-532, -746), (-361, -448), (-376, -458), (-377, -436), (-378, -427), (-369, -422), (714, 108), (1038, -51), (280, 102), (288, 67),
           (91, -1268), (-84, -817), (-380, -1039), (-139, 794), (-392, -44), (-110, 575), (-173, -144), (-417, -337), (-220, 622)]
def spianta(g):                                                              # il suolo pubblico torna intero dove il volume lo bucava
    n = 0; z = g.buffer(.8)
    for L in [l for _, l in C['sup']] + [C['pub']]:
        for p in L:
            if len(p) < 2: continue
            t = [p[0]] + [r for r in p[1:] if len(r) < 6 or not (z.contains(Polygon(an(r)).centroid) and Polygon(an(r)).area < 1.8 * g.area + 1)]; n += len(p) - len(t); p[:] = t
    prima = len(C['confine']); C['confine'] = [l for l in C['confine'] if len(l) < 4 or not z.buffer(.6).contains(shapely.LineString(an(l)))]; return n, prima - len(C['confine'])
resta = []
for b in C['edifici']:
    g = Polygon(an(b[0][0])).buffer(0); c = g.centroid
    if g.area < 60 and any(math.hypot(c.x - x, c.y - y) < 1.5 for x, y in SPARITI): print('tolto', round(c.x), round(c.y), round(g.area), 'fori e recinti chiusi', spianta(g))
    else: resta.append(b)
C['edifici'] = resta
# Piazza San Lorenzo: la carta la dà «cortile», ma è la piazza lastricata del Duomo (OSM Piazza San Lorenzo, ortofoto 2023)
K = dict(C['sup']); PSL = Point(-453, 262); q = [p for p in K.get('c', []) if Polygon(an(p[0])).contains(PSL)]
for p in q: K['c'].remove(p); K['b'].append(p); print('piazza San Lorenzo pavimentata, m2', round(Polygon(an(p[0])).area))
# muri alti niente (sotto i 12 cm a entrambi i capi): bordi di pedane e palchi. Il muro resta solo dove si alza davvero
def pezzi(k, v, l, z):
    n = len(z); a = np.array(l).reshape(-1, 2); q = np.cumsum(a, 0); si = [max(z[i], z[i + 1]) / 20 > .12 for i in range(n - 1)]; i = 0
    while i < n - 1:
        if not si[i]: i += 1; continue
        j = i
        while j < n - 1 and si[j]: j += 1
        d = q[i:j + 1].copy(); d[1:] = q[i + 1:j + 1] - q[i:j]; yield [k, v, d.ravel().tolist(), z[i:j + 1]]; i = j
def lungo(M): return sum(shapely.LineString(an(m[2])).length for m in M if len(m[2]) > 3)
prima = lungo(C['muri']); per = collections.Counter(m[0] for m in C['muri']); C['muri'] = [q for m in C['muri'] for q in (pezzi(*m) if m[0] in 'SB' and len(m[3]) * 2 == len(m[2]) else [m])]; print('muri alti niente tolti, m', round(prima - lungo(C['muri'])), 'su', round(prima), dict(per))
ZS = shapely.box(-459.5, 237.5, -443.8, 251); n = len(C['muri']); C['muri'] = [m for m in C['muri'] if not ZS.contains(shapely.LineString(an(m[2])))]; print('bordi del palco in piazza San Lorenzo', n - len(C['muri']))
for b in C['edifici']:
    b[3] &= 15
    if b[3]: continue                                                        # chiese, torri, archi: mai leggeri
    g = Polygon(an(b[0][0])).buffer(0); r, m = next((M[i] for i in TM.query(g) if M[i][1].intersection(g).area > .5 * g.area), (None, None))
    if r is None: continue
    pub = m.exterior.intersection(PZ).length / m.exterior.length;                # il giro rilevato: i volumi del gioco sono rientrati di qualche decimetro
    db, de = dist(TB, bar, g), dist(TE, edi, g)
    k = 1 if de < 4 else 2 if db < (17 if pub > .5 else 4 if pub > .25 else -1) else 3 if pub > .5 else 0
    b[3] = 16 | k << 5 | (128 if str(r['EDI_MIN_TY']) == '14' else 0); c = g.centroid; conta[('baracca', 'edicola', 'dehors', 'chiosco')[k] + (' aperto' if b[3] & 128 else '')].append((round(c.x), round(c.y), round(g.area), round((b[2] - b[1]) / 10, 1)))
for k, v in conta.items(): print(k, len(v), v if len(v) < 60 else '')
open(F_, 'wb').write(gzip.compress(json.dumps(C, separators=(',', ':'), ensure_ascii=False).encode(), 9))
