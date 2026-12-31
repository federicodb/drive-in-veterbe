"""Cuce le vie della città con quelle di una zona: uscite.py ferma ogni via all'ultimo vertice dentro il proprio foglio, quindi al confine manca un tratto.
Il tratto si prende da OpenStreetMap (vertici veri), larghezza e fondo dalla via a cui si attacca. uso: cuci.py zona x|z valore   (FONTI della zona; scrive public/data/viterbo-ZONA-carta.bin)"""
import gzip, json, sys, os
from base import *
from scipy.spatial import cKDTree
zona, asse, val = sys.argv[1], sys.argv[2], float(sys.argv[3]); D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/data/'); K = 0 if asse == 'x' else 1
C, Z = [json.loads(gzip.open(D + f).read()) for f in ('viterbo-carta.bin', f'viterbo-{zona}-carta.bin')]; S = Z['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
Z['strade'] = [r for r in Z['strade'] if not (len(r) > 14 and r[14] == 'cucita')]
def vertici(c): return [(p, r, i) for r in c['strade'] for i, p in enumerate(an(r[12])) if abs(p[K] - val) < 260]
A, B = vertici(C), vertici(Z); TA, TB = (cKDTree([p for p, _, _ in v]) for v in (A, B)); fatte = []; viste = set(); senza = []
W = [e for e in {(e['type'], e['id']): e for d in (FONTI, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets-src/carta')) for f in ('v', 'v2', 'v3', 'v4') if os.path.exists(f'{d}/osm/{f}.json') for e in json.load(open(f'{d}/osm/{f}.json'))['elements'] if e['type'] == 'way' and e.get('geometry') and 'highway' in (e.get('tags') or {})}.values()]
x0, z0, x1, z1 = Z['area']; dentro = lambda p: (z0 - 5 < p[1] < z1 + 5) if K == 0 else (x0 - 5 < p[0] < x1 + 5)
for e in W:
    h = e['tags']['highway']
    if h in ('proposed', 'construction', 'track', 'path') or e['tags'].get('access') in ('private', 'no'): continue
    g = np.array([pj(p) for p in e['geometry']]); s = g[:, K] > val if K == 0 else g[:, K] < val
    for i in np.where(s[1:] != s[:-1])[0]:
        if not dentro(g[i]): continue
        a, b = (i, i + 1) if not s[i] else (i + 1, i); d = 1 if b > a else -1; da = db = None
        for k in range(12):                                # risale fino al vertice che la città conosce, poi a quello della zona
            if da is None and 0 <= a - d * k < len(g) and TA.query(g[a - d * k])[0] < 1.2: da = a - d * k
            if db is None and 0 <= b + d * k < len(g) and TB.query(g[b + d * k])[0] < 1.2: db = b + d * k
        if da is None or db is None: senza.append((e['tags'].get('name') or h, [round(v) for v in g[a]], da is not None, db is not None)); continue
        q = g[da:db + d if db + d >= 0 else None:d].copy(); pa, ra, _ = A[TA.query(q[0])[1]]; pb, rb, _ = B[TB.query(q[-1])[1]]; q[0], q[-1] = pa, pb; k = tuple(np.round([*q[0], *q[-1]]).astype(int))
        if k in viste: continue
        viste.add(k); n = e['tags'].get('name'); m = next((r for r in [*(r for p, r, i in B if np.hypot(*(p - pb)) < .5), *(r for p, r, i in A if np.hypot(*(p - pa)) < .5)] if (r[0] or '') == (n or '') and r[1].split('_')[0] == h.split('_')[0]), None) or rb
        r = list(m); r[0], r[1], r[11] = n or '', h, -1; ow = e['tags'].get('oneway'); r[4] = (1 if ow in ('yes', '1') else -1 if ow == '-1' else 0) * (1 if d > 0 else -1)
        c = np.round(q * S).astype(int); r[12] = np.r_[c[:1], c[1:] - c[:-1]].ravel().tolist(); r += [0] * (14 - len(r)); fatte.append(r[:14] + ['cucita'])
Z['strade'] += fatte; gzip.open(D + f'viterbo-{zona}-carta.bin', 'wb', 9).write(json.dumps(Z, separators=(',', ':'), ensure_ascii=False).encode()); print(zona, 'cucite', [(r[0] or r[1], round(LineString(an(r[12])).length), 'auto' if r[3] else 'piedi') for r in fatte]); print('non trovate', senza)
