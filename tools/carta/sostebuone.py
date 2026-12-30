"""Posti in sosta credibili: contro il ciglio, mai in mezzo alla carreggiata, con il passo libero per chi transita, lontani da incroci e strisce. Un posto che la foto aerea mette a meno di 1,6 m dal ciglio
si accosta (spostamento STIMATO: le ortofoto non dicono l'ultimo metro), gli altri si tolgono."""
import math, numpy as np, shapely
from shapely.geometry import LineString, Point
from shapely.ops import unary_union
def buone(P, vie, ROAD, strisce=(), PASSO=3.0):
    """P: [x, z, yaw, tipo]; vie: [(punti, larghezza, senso unico)] solo carrabili; ROAD: carreggiate. Ritorna i posti tenuti e il conto dei motivi."""
    L = [LineString(p) for p, w, o in vie]; T = shapely.STRtree(L); shapely.prepare(ROAD); C = {}; conta = lambda k: C.__setitem__(k, C.get(k, 0) + 1); O = []
    nodi = {}
    for p, w, o in vie:
        for i, q in enumerate(p): nodi.setdefault((round(q[0] * 4), round(q[1] * 4)), []).append(2 if 0 < i < len(p) - 1 else 1)
    N = np.array([(a / 4, b / 4) for (a, b), l in nodi.items() if sum(l) > 2]); from scipy.spatial import cKDTree; KN = cKDTree(N); ks = cKDTree(np.array(strisce, float).reshape(-1, 2)) if len(strisce) else None
    for x, z, a, t in P:
        i = T.nearest(Point(x, z)); l = L[i]; d = l.distance(Point(x, z)); w = vie[i][1]; uni = vie[i][2]
        def corsia(m):      # nei piazzali e sulle rientranze: mai sull'asse su cui si transita né in un incrocio
            A, B = l.interpolate(max(0, l.project(Point(x, z)) - 1)), l.interpolate(min(l.length, l.project(Point(x, z)) + 1)); q = math.hypot(B.x - A.x, B.y - A.y) or 1; k = abs(math.sin(a) * (B.x - A.x) + math.cos(a) * (B.y - A.y)) / q
            return d - .9 * k - 2.1 * math.sqrt(max(0, 1 - k * k)) < m or float(KN.query((x, z))[0]) < 5.5
        if d > w / 2 + 3.2 or not ROAD.contains(Point(x, z)):
            if corsia(1.3): conta('sulla corsia: tolta'); continue
            O.append([x, z, a, t]); conta('fuori strada'); continue      # piazzale, parcheggio, rientranza
        s = l.project(Point(x, z)); A, B = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); ux, uz = B.x - A.x, B.y - A.y; n = math.hypot(ux, uz) or 1; ux /= n; uz /= n; nx, nz = -uz, ux
        k = abs(math.sin(a) * ux + math.cos(a) * uz); hw = .9 * k + 2.1 * math.sqrt(max(0, 1 - k * k))
        g = LineString([(x - nx * 18, z - nz * 18), (x + nx * 18, z + nz * 18)]).intersection(ROAD); g = next((q for q in getattr(g, 'geoms', [g]) if q.distance(Point(x, z)) < .05), None)
        if g is None: O.append([x, z, a, t]); conta('fuori strada'); continue
        e = sorted((c[0] - x) * nx + (c[1] - z) * nz for c in (g.coords[0], g.coords[-1])); lato = 1 if e[1] < -e[0] else -1; vicino = min(e[1], -e[0]); lontano = max(e[1], -e[0])
        if vicino + lontano > 17:
            if corsia(min(w / 2, 2.75) - .3): conta('sulla corsia: tolta'); continue
            O.append([x, z, a, t]); conta('piazzale'); continue
        if k > .5 and abs(math.sin(a) * uz - math.cos(a) * ux) > .5: conta('di traverso: tolta'); continue
        if k > .9: v = math.atan2(ux, uz); a = v if math.cos(a - v) > 0 else v + math.pi      # in linea: parallela al ciglio, come nelle foto; di traverso un'auto ruba metà della via
        dn = float(KN.query((x, z))[0])
        if dn < 6: conta('incrocio: tolta'); continue
        if ks is not None and ks.query((x, z))[0] < 5: conta('strisce: tolta'); continue
        sp = vicino - hw - .15; 
        if sp > 1.6: conta('in mezzo: tolta'); continue
        libero = vicino + lontano - 2 * hw - .15
        if libero < (PASSO if uni or w < 5.5 else 3.4): conta('non si passa: tolta'); continue
        if abs(sp) > .25: conta('accostata'); x += nx * lato * sp; z += nz * lato * sp
        else: conta('buona')
        O.append([x, z, a, t, i, s, lato, hw, vicino + lontano])
    # due file affacciate: se insieme strozzano il passo resta la più lunga
    R = {}
    for q in O:
        if len(q) > 4: R.setdefault(q[4], []).append(q)
    via = set()
    for i, q in R.items():
        for b in q:
            for c in q:
                if b[6] < c[6] and abs(b[5] - c[5]) < 5.5 and b[8] - 2 * b[7] - 2 * c[7] - .3 < PASSO: via.add(id(b) if sum(v[6] < 0 for v in q) <= sum(v[6] > 0 for v in q) else id(c))
    C['affacciate: tolta'] = len(via); return [q[:4] for q in O if id(q) not in via], C
if __name__ == '__main__':
    import gzip, json, os, pickle, sys
    d = json.loads(gzip.open(sys.argv[1]).read()); S = d['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
    vie = [(an(r[12]), r[6] / S, r[4]) for r in d['strade'] if r[3] and len(r[12]) > 3]; D = pickle.load(open(os.environ['FONTI'] + '/pianta.pkl', 'rb')); ROAD = D['ROAD']; print(type(ROAD))
    O, C = buone([[q[0] / S, q[1] / S, q[2] / 100, q[3]] for q in d['soste']], vie, ROAD); print(len(d['soste']), '→', len(O), C)
