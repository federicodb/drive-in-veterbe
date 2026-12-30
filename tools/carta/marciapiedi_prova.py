"""Prova: quali marciapiedi cadono dentro la corsia di una via carrabile. Uso: marciapiedi_prova.py [viterbo-carta.bin]. Elenca vie, metri quadri e punti."""
import collections, gzip, json, os, sys
import numpy as np, shapely
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
C = json.loads(gzip.open(sys.argv[1] if len(sys.argv) > 1 else f"{os.environ['USCITA']}/viterbo-carta.bin").read()); S = C['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
M = [Polygon(an(p[0]), [an(r) for r in p[1:] if len(r) >= 6]).buffer(0) for p in C['marc'] if len(p[0]) >= 6]; T = STRtree(M)
o = []; per = collections.Counter(); km = 0; dentro = 0
for i, r in enumerate(C['strade']):
    if not r[3] or len(r[12]) < 4 or r[11] >= 0: continue
    a = an(r[12]); W, O = r[6] / S, r[7] / S; m = min(W / 2 - .25, 2.6); km += LineString(a).length
    for p, q in zip(a, a[1:]):
        L = np.hypot(*(q - p))
        if L < .5: continue
        n = np.array([-(q - p)[1], (q - p)[0]]) / L; l = LineString([p + n * O, q + n * O]); c = l.buffer(m, cap_style='flat')
        for j in T.query(c, 'intersects'):
            x = M[j].intersection(c)
            if x.area < .15: continue
            s = M[j].intersection(l).length; y = x.centroid; o.append((x.area, s, r[0] or r[1], round(y.x), round(y.y), i)); per[(r[0] or r[1], i)] += x.area; dentro += s
print('km carrabili', round(km / 1000, 1), 'punti', len(o), 'm2 in corsia', round(sum(x[0] for x in o)), 'm di mezzeria sopra un marciapiede', round(dentro))
V = collections.defaultdict(list)
for x in o: V[(x[2], x[5])].append(x)
for (n, i), v in sorted(V.items(), key=lambda q: -sum(x[0] + 4 * x[1] for x in q[1]))[:int(os.environ.get('N', 60))]: b = max(v); print(f'{sum(x[0] for x in v):7.1f} m2 {sum(x[1] for x in v):6.1f} m  {n} [{i}] w={C["strade"][i][6]/S} o={C["strade"][i][7]/S} ({b[3]},{b[4]})')
