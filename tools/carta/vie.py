"""Vie carrabili perse: uscite.py dà per pedonale una via se il suo asse OSM cade fuori dalla carreggiata rilevata in più di un quinto dei punti. Qui le vie carrabili
per OSM e senza divieti si rimisurano sulla carreggiata più vicina (entro 4,5 m dall'asse) e, se c'è per almeno il 60% della lunghezza ed è larga 2,6 m, tornano al traffico."""
import gzip, json, math, os, pickle, sys
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union, nearest_points
from shapely.strtree import STRtree
from base import *
U = unary_union
FONTI, USCITA = os.environ['FONTI'], os.environ['USCITA']; D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); F_ = f'{USCITA}/viterbo-carta.bin'; C = json.loads(gzip.open(F_).read()); S = C['s']
CARR = D['CARR'] if 'CARR' in D else None
if CARR is None: sys.exit('pianta.pkl senza CARR: ' + ' '.join(k for k in D if k.isupper()))
CORS = U([p for r, p in CARR if r['AC_VEI_ZON'] not in ('0301', '04', '05')]).buffer(.05).buffer(-.05); parti = list(getattr(CORS, 'geoms', [CORS])); dentro = [p.buffer(-.6) for p in parti]; T = STRtree(dentro); TP = STRtree(parti)
MAR = [p for p in (D.get('MARC') or [])]; no = ('no', 'private'); AMM = {'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street'}
VIET = [LineString([pj(p) for p in e['geometry']]) for e in osm() if e['type'] == 'way' and len(e.get('geometry') or []) > 1 and (e.get('tags') or {}).get('highway') and any((e['tags']).get(k) in no for k in ('motor_vehicle', 'vehicle', 'access'))]; TV = STRtree(VIET)
TUTTA = U([p for r, p in CARR]).buffer(.3).buffer(-.3); shapely.prepare(TUTTA); TUTTA_ = Loc(TUTTA)
CORRIDOI = []
fatte = 0; km = 0; lasciate = []
for r in C['strade']:
    if r[3] or r[1] not in AMM: continue
    q = np.cumsum(np.array(r[12]).reshape(-1, 2), 0) / S; l = LineString(q)
    if any(VIET[i].buffer(2).intersection(l).length > .5 * l.length for i in TV.query(l.buffer(2))): lasciate.append((r[0] or r[1], 'divieto')); continue
    n = 0; w = []; of = []
    for a, b in zip(q, q[1:]):
        L = np.hypot(*(b - a))
        if L < .5: continue
        nn = np.array([-(b - a)[1], (b - a)[0]]) / L
        for s in np.arange(min(2, L / 2), L, 5.):
            m = Point(a + (b - a) * s / L); n += 1; i = T.query_nearest(m, max_distance=4.5)
            if not len(i): continue
            v = np.array(nearest_points(dentro[i[0]], m)[0].coords[0]); X = parti[i[0]].intersection(LineString([v - nn * 14, v + nn * 14])); g = [x for x in getattr(X, 'geoms', [X]) if x.length > 0 and x.distance(Point(v)) < .05]
            if g: u = sorted((np.array(x) - np.array(m.coords[0])) @ nn for x in g[0].coords); w.append(u[-1] - u[0]); of.append((u[-1] + u[0]) / 2)
    if n and len(w) < .6 * n:      # slargo o piazza: la carta non la dà come carreggiata, ma è pavimentata e OSM ci fa passare le auto. Corsia sull'asse OSM, larga quanto c'è fino a 5,5 m (STIMATO)
        v = [];
        for s in np.arange(1, l.length, 4.):
            m = l.interpolate(s); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); d = math.hypot(b.x - a.x, b.y - a.y) or 1; nx, ny = -(b.y - a.y) / d, (b.x - a.x) / d
            if TUTTA.contains(m): X = TUTTA_.a(LineString([(m.x - nx * 6, m.y - ny * 6), (m.x + nx * 6, m.y + ny * 6)])); g = min(getattr(X, 'geoms', [X]), key=m.distance); u = sorted((p[0] - m.x) * nx + (p[1] - m.y) * ny for p in g.coords); v.append(2 * min(-u[0], u[-1]) if u else 0)
        if len(v) >= .75 * len(np.arange(1, l.length, 4.)) and v and np.percentile(v, 35) >= 2.8: r[3] = 1; r[6] = round(min(5.5, float(np.percentile(v, 35))) * 20); r[7] = 0; fatte += 1; km += l.length; print('  riaperta in piazza', r[0] or r[1], round(l.length), 'm'); continue
    if not n or len(w) < .6 * n: lasciate.append((r[0] or r[1], 'carreggiata %d%%' % (100 * len(w) / max(n, 1)))); continue
    W = float(np.percentile(w, 35))
    if W < 2.6: lasciate.append((r[0] or r[1], 'larga %.1f' % W)); continue
    r[3] = 1; r[6] = round(min(W, 14) * 20); r[7] = round(float(np.median(of)) * 20); m_ = min(2.75, W / 2 - .1); CORRIDOI += [LineString([p_ + n_ * o_, q_ + n_ * o_]).buffer(m_, cap_style='flat') for p_, q_ in zip(q, q[1:]) if np.hypot(*(q_ - p_)) > .5 for n_, o_ in [(np.array([-(q_ - p_)[1], (q_ - p_)[0]]) / np.hypot(*(q_ - p_)), float(np.median(of)))]]; fatte += 1; km += l.length; print('  riaperta', r[0] or r[1], round(l.length), 'm, larga %.1f, asse %.1f' % (W, np.median(of)))
# le soste di queste vie non erano mai passate dal filtro «in mezzo alla corsia»
def cassa(s): x, z, a = s[0] / S, s[1] / S, s[2] / 100; c, n = np.array([np.sin(a), np.cos(a)]), np.array([np.cos(a), -np.sin(a)]); return Polygon([np.array([x, z]) + c * i + n * j for i, j in ((2, .85), (2, -.85), (-2, -.85), (-2, .85))])
TC = STRtree(CORRIDOI); prima = len(C['soste']); C['soste'] = [s for s in C['soste'] if not len(TC.query(cassa(s), predicate='intersects'))]; print('soste tolte dalla corsia', prima - len(C['soste']))
open(F_, 'wb').write(gzip.compress(json.dumps(C, separators=(',', ':'), ensure_ascii=False).encode(), 9)); print('riaperte', fatte, 'vie,', round(km), 'm; restano', len(lasciate), lasciate)
