"""Aggiunge alla carta i posti visti occupati in almeno una delle quattro annate (soste_larghe.json, da LARGHE=1 soste.py) e i vuoti dentro le file già riconosciute. I posti che ci sono già non si toccano.
Ogni aggiunta passa gli stessi controlli di sostebuone.py (ciglio, corsia, incroci, strisce, passo libero) e sta lontana da fermate, porte della città e vie pedonali. Il completamento delle file è STIMATO. uso: soste_piu.py carta.bin [scrivi]"""
import gzip, pickle, sys
from base import *
from sostebuone import buone
f = sys.argv[1]; d = json.loads(gzip.open(f).read()); S = d['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S; D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); ROAD, INT = D['ROAD'], D['INT']; shapely.prepare(INT)
PED = ('Corso Italia', 'Via Roma', 'Via San Pellegrino', 'Piazza San Pellegrino', 'Piazza San Lorenzo', 'Piazza del Plebiscito')
vie = [(an(r[12]), r[6] / S, r[4]) for r in d['strade'] if r[3] and len(r[12]) > 3]; ped = unary_union([LineString(an(r[12])).buffer(r[6] / S / 2 + 3) for r in d['strade'] if len(r[12]) > 3 and (r[0] in PED or not r[3] and r[1] in ('pedestrian', 'steps', 'footway'))]); shapely.prepare(ped)
ED = [Polygon(an(e[0][0] if isinstance(e[0][0], list) else e[0])).buffer(.25) for e in d['edifici']]; TE = STRtree(ED); GR = [Polygon(an(g[0])).buffer(1.2) for g in d['gradini'] if len(g[0]) > 5]; TG = STRtree(GR); MU = [LineString(an(m[2])).buffer(.3) for m in d['muri'] if len(m[2]) > 3]; TM = STRtree(MU)
nodi = [e for e in osm() if e['type'] == 'node']; strisce = [pj(e) for e in nodi if (e.get('tags') or {}).get('highway') == 'crossing']; via_da = [pj(e) for e in nodi if (e.get('tags') or {}).get('highway') == 'bus_stop' or (e.get('tags') or {}).get('historic') == 'city_gate']
try: via_da += [q[1:3] for q in json.load(open(f.replace('carta.bin', 'trasporti.json')))['fermate']]
except Exception as e: print('fermate', e)
from scipy.spatial import cKDTree; KV = cKDTree(np.array(via_da, float))
base = [[q[0] / S, q[1] / S, q[2] / 100, q[3]] for q in d['soste']]
rett = lambda q, l=2.3, w=1.05: Polygon([(q[0] + math.sin(q[2]) * a + math.cos(q[2]) * b, q[1] + math.cos(q[2]) * a - math.sin(q[2]) * b) for a, b in ((-l, -w), (l, -w), (l, w), (-l, w))])
def vuoti(P):
    """fra due auto della stessa fila (in linea o a pettine) con un buco lungo quanto altre auto"""
    K = cKDTree([p[:2] for p in P]); o = []
    for i, p in enumerate(P):
        ux, uz = math.sin(p[2]), math.cos(p[2])
        for asse, passo, tol, mx in (((ux, uz), 5.3, .7, 22), ((uz, -ux), 2.55, .7, 13)):
            m = None
            for j in K.query_ball_point(p[:2], mx):
                q = P[j]; dx, dz = q[0] - p[0], q[1] - p[1]; l = dx * asse[0] + dz * asse[1]; t = abs(dx * asse[1] - dz * asse[0])
                if l > 1 and t < tol + l * .03 and abs(math.sin(q[2] - p[2])) < .2 and (m is None or l < m[0]): m = (l, q)
            if m and m[0] > 2 * passo - .35:
                n = int((m[0] + .35) / passo); o += [[p[0] + (m[1][0] - p[0]) * k / n, p[1] + (m[1][1] - p[1]) * k / n, p[2], 0] for k in range(1, n)]
    return o
def aggiungi(P, C, nome):
    C, conto = buone(C, vie, ROAD, strisce); T = [rett(p) for p in P]; K = cKDTree([p[:2] for p in P]); n = []; NP = []
    for q in C:
        r = rett(q); c = r.centroid
        if not (AREA[0] < q[0] < AREA[2] and AREA[1] < q[1] < AREA[3]) or KV.query(q[:2])[0] < 9 or ped.intersects(r): continue
        if any(ED[i].intersects(r) for i in TE.query(r)) or any(GR[i].intersects(r) for i in TG.query(r)) or any(MU[i].intersects(r) for i in TM.query(r)): continue
        if any(T[i].intersects(r) for i in K.query_ball_point(q[:2], 5.5)) or any(b.distance(c) < 5.5 and b.intersects(r) for b in NP[-400:]) or any(math.dist(q[:2], m[:2]) < 5.5 and rett(m).intersects(r) for m in n): continue
        n.append([*q[:3], int(INT.contains(Point(q[0], q[1])))])
    print(nome, len(C), '→', len(n), conto, flush=True); return P + n
P = aggiungi(base, [[x, z, a, 0] for x, z, a, v in sorted(json.load(open(f'{FONTI}/soste_larghe.json')), key=lambda r: -r[3])], 'una annata'); P = aggiungi(P, vuoti(P), 'vuoti nelle file'); P = aggiungi(P, vuoti(P), 'ancora')
print(len(base), '→', len(P), 'posti; in centro', sum(p[3] == 1 for p in base), '→', sum(p[3] == 1 for p in P))
if len(sys.argv) > 2:
    d['soste'] = d['soste'] + [[round(x * S), round(z * S), round(a * 100), t] for x, z, a, t in P[len(base):]]; open(f, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':')).encode(), 9)); print('scritta', f)
