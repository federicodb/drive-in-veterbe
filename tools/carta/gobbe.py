"""Dossi, buche e gradini lungo tutte le vie pubbliche (scalinate, ponti e gallerie esclusi): quanto la quota si scosta dalla corda di 8 m, pendenze oltre il 22% e pendenza di traverso. uso: python gobbe.py [-v]"""
import sys, pickle, collections
import quote
from quote import *
D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); AUTO = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service'}
NO = unary_union([poli(R) for r, R in strato('PONTE')] + D['SCALE']).buffer(4); shapely.prepare(NO)
def campioni():
    for e, t, l, k, _ in D['PUBL']:
        if k == 'steps' or t.get('bridge') not in (None, 'no') or t.get('tunnel') not in (None, 'no'): continue
        l = l.intersection(QUADRO.buffer(-12))
        for g in getattr(l, 'geoms', [l]):
            if g.geom_type != 'LineString' or g.length < 12: continue
            q = np.array([g.interpolate(x).coords[0] for x in np.arange(0, g.length, 1.)]); yield t.get('name') or k, k in AUTO, q
def misura(C):
    o = []
    for n, a, q in C:
        z = quote.H(q); c = q[4:-4]; ok = ~shapely.contains_xy(NO, c[:, 0], c[:, 1]); b = abs(z[4:-4] - (z[8:] + z[:-8]) / 2); s = abs(z[6:-2] - z[2:-6]) / 4; u = q[8:] - q[:-8]; u /= np.hypot(*u.T)[:, None] + 1e-9; w = np.c_[-u[:, 1], u[:, 0]] * 1.2; t = abs(quote.H(c + w) - quote.H(c - w)) / 2.4
        o += [(n, a, *c[i], b[i], s[i], t[i]) for i in np.where(ok)[0]]
    return o
def riga(o):
    b, s, t = (np.array([r[i] for r in o]) for i in (4, 5, 6)); a = np.array([r[1] for r in o])
    return ' · '.join(f'{n}: {m.sum()/1000:.0f} km, dossi >15 cm {int((b[m]>.15).sum())} m, >30 cm {int((b[m]>.3).sum())} m, >22% {int((s[m]>.22).sum())} m, traverso >12% {int((t[m]>.12).sum())} m' for n, m in (('auto', a), ('a piedi', ~a)))
if __name__ == '__main__':
    o = misura(campioni()); print(riga(o)); G = {}
    for r in o:
        v = max(r[4] / .3, r[5] / .22); k = (r[0], r[2] // 40, r[3] // 40)
        if v > 1 and v > G.get(k, (0,))[0]: G[k] = (v, r)
    print(len(G), 'punti')
    for v, r in sorted(G.values(), key=lambda q: -q[0])[:60 if '-v' in sys.argv else 25]: print(f'  {r[0]} ({r[2]:.0f}, {r[3]:.0f}) dosso {r[4]*100:.0f} cm, pendenza {r[5]*100:.0f}%, traverso {r[6]*100:.0f}%')
