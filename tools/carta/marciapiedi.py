"""Marciapiedi mai in mezzo alla strada. uscite.py rialza come «isole» anche i vuoti che restano fra la carreggiata rilevata e l'asse OSM quando i due non coincidono: fusi inventati
in piena corsia (Strada Signorino, del Salamaro, San Quirico). Qui un marciapiede resta rialzato solo se ha una prova: la carta regionale (anche come vuoto chiuso da superfici rilevate), un tracciato o un'etichetta OSM, i rilievi
di via Cavour e via Garibaldi. Gli altri tornano a filo della strada. Sotto e sopra i ponti si toglie il marciapiede dell'altro livello caduto sulla carreggiata.
Dopo vie.py e prima di trasporti.py (che aggiunge le banchine). Si può rilanciare."""
import collections, gzip, json, os, pickle
import numpy as np, shapely
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union as U
from shapely.strtree import STRtree
from base import *
from quote import H
F_ = f"{os.environ['USCITA']}/viterbo-carta.bin"; C = json.loads(gzip.open(F_).read()); S = C['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
D = pickle.load(open(f"{os.environ['FONTI']}/pianta.pkl", 'rb')); SI = {'left', 'right', 'both', 'yes'}
def cod(c): a = np.round(np.asarray(c)[:, :2] * S).astype(int)[:-1]; d = a.copy(); d[1:] = a[1:] - a[:-1]; return d.ravel().tolist()
def poligono(p): return Polygon(an(p[0]), [an(r) for r in p[1:] if len(r) >= 6]).buffer(0)
E_ = [(LineString([pj(q) for q in e['geometry']]), e['tags']) for e in osm() if e['type'] == 'way' and len(e.get('geometry') or []) > 1 and (e.get('tags') or {}).get('highway')]
prove = [('carta', [p.buffer(.06) for p in D['MARC']], .4), ('isola rilevata', [p.buffer(.06) for p in D['isole']], .4), ('tracciato OSM', [l.buffer(1.3) for l, t in E_ if t.get('footway') in ('sidewalk', 'traffic_island')], .4),
         ('etichetta OSM', [l.buffer(11) for l, t in E_ if t.get('sidewalk') in SI or any(t.get('sidewalk:' + k) == 'yes' for k in ('left', 'right', 'both'))], .6), ('rilievo', [box(75, 308, 205, 348), box(-142, 98, 12, 282)], .6)]
prove = [(n, g, k, STRtree(g)) for n, g, k in prove]; conta = collections.defaultdict(lambda: [0, 0.]); via = []; tieni = []
RIL = [p.buffer(.05) for _, p in D['vei'] + D['ped']]; TR = STRtree(RIL)
def vuoto(g): b = g.exterior.buffer(.7).difference(g); return U([RIL[i].intersection(b) for i in TR.query(b)] or [Polygon()]).area > .85 * b.area      # isola che la carta stessa lascia dentro la carreggiata
for p in C['marc']:
    if len(p[0]) < 6: continue
    g = poligono(p)
    chi = next((n for n, G, k, T in prove if U([G[i].intersection(g) for i in T.query(g)] or [Polygon()]).area > k * g.area), None) or ('vuoto nella carreggiata rilevata' if vuoto(g) else None); conta[chi or 'SENZA PROVA'][0] += 1; conta[chi or 'SENZA PROVA'][1] += g.area
    (tieni if chi else via).append((p, g))
print({k: (n, round(a)) for k, (n, a) in conta.items()}); u = U([g.buffer(.05) for _, g in via] or [Polygon()]); print('tornati a filo', [(round(q.centroid.x), round(q.centroid.y), round(q.area)) for q in solo_poli(u)])
# ponti: la carta disegna sovrapposti i marciapiedi dei due livelli, il gioco li posa tutti sul terreno
PO = [Polygon(an(p[0])).buffer(1.5) for p in C['ponti']]; TP = STRtree(PO); CORS = [p for r, p in D['CARR'] if r['AC_VEI_ZON'] not in ('0301', '04', '05')]; TC = STRtree(CORS)
alti = [poli(R) for r, R in strato('AC_PED_AC_PED_SUP_SR') if r['AC_PED_ZON'] == '01' for a in [np.concatenate(R)] for a in [a[a[:, 2] > 200]] if len(a) and len(TP.query(poli(R), 'intersects')) and np.median(a[:, 2] - H(a[:, :2])) > 1.5]; TA = STRtree(alti); fuori = []; tolti = 0
for p, g in tieni:
    k = TP.query(g, 'intersects')
    if not len(k): fuori.append(p); continue
    z = U([PO[i] for i in k]); via_ = U([CORS[i] for i in TC.query(g)] + [alti[i] for i in TA.query(g)] or [Polygon()]).intersection(z); r = g.difference(via_.buffer(.02))
    if g.area - r.area < .05: fuori.append(p); continue
    tolti += g.area - r.area; fuori += [[cod(q.exterior.coords)] + [cod(w.coords) for w in q.interiors] for q in solo_poli(r) if q.area > .6]
C['marc'] = fuori; print('marciapiedi dell\'altro livello tolti dai ponti, m2', round(tolti), 'alti', len(alti), 'pezzi', len(fuori))
open(F_, 'wb').write(gzip.compress(json.dumps(C, separators=(',', ':'), ensure_ascii=False).encode(), 9))
