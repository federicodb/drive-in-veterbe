"""Salti di quota lungo le vie carrabili: tratti di 4 m più ripidi del 22% (fuori dai ponti). Di solito sono punti sbagliati nel rilievo."""
import gzip, collections
from quote import *
d = json.loads(gzip.open(f'{USCITA}/viterbo-carta.bin').read()); s = d['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / s
PF = [Polygon(an(p[0])).buffer(3) for p in d['ponti']]; o = []
for r in d['strade']:
    p = an(r[12])
    if not r[3] or len(p) < 2: continue
    l = LineString(p); t = np.arange(0, l.length, 1.); q = np.array([l.interpolate(x).coords[0] for x in t]); h_ = H(q); g = abs(h_[4:] - h_[:-4]) / 4
    for k in np.where(g > .22)[0]:
        c = Point(q[k + 2])
        if not any(f.contains(c) for f in PF) or r[11] < 0 and False: o.append((r[0] or r[1], round(c.x), round(c.y), round(float(g[k]) * 100)))
G = collections.defaultdict(list)
for n, x, z, g in o: G[(n, x // 40, z // 40)].append((g, x, z))
for k, v in sorted(G.items(), key=lambda q: -max(q[1])[0]): print(k[0], 'max %d%% a (%d, %d), %d m' % (*max(v), len(v)))
