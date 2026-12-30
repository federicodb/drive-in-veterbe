"""Incroci a livelli sfalsati: dove due vie (o una via e la ferrovia) si incrociano in OSM senza avere un nodo in comune, una passa sopra l'altra. Ognuno di questi punti deve avere nel gioco un impalcato con luce sotto, oppure una galleria.
Elenca quelli che nel gioco risultano a raso o con poca luce. uso: python livelli.py [-v]"""
import gzip, sys, glob
from quote import *
C = json.loads(gzip.open(f'{USCITA}/viterbo-carta.bin').read()); s = C['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / s
E = {}
for f in sorted(glob.glob(f'{FONTI}/osm/v*.json')) + glob.glob(f'{FONTI}/ferro/rail.json'):
    for e in json.load(open(f)).get('elements', []):
        if e['type'] == 'way' and e.get('geometry') and any(k in e.get('tags', {}) for k in ('highway', 'railway')): E[e['id']] = e
pj = lambda p: ((p['lon'] - LO) * KX + OSM_DX, -(p['lat'] - LA) * 111132 + OSM_DZ); W = []
for e in E.values():
    t = e['tags']; k = t.get('highway') or t.get('railway')
    if k in ('proposed', 'construction', 'abandoned', 'razed', 'platform', 'disused', 'corridor', 'elevator') or len(e['geometry']) < 2 or any(p is None for p in e['geometry']): continue
    p = [pj(q) for q in e['geometry']]; l = LineString(p)
    if l.intersects(QUADRO): W.append((e, t, k, l, set(e.get('nodes') or [tuple(np.round(q, 2)) for q in p])))
print(len(W), 'tratti OSM')
PO = [(Polygon(an(p[0])).buffer(1.5), p) for p in C['ponti']]; base = 0; liv = lambda t: int(float((t.get('layer') or '0').split(';')[0] or 0)) + (.5 if t.get('bridge') not in (None, 'no') else 0) - (.5 if t.get('tunnel') not in (None, 'no') else 0)
T = STRtree([w[3] for w in W]); L = []
for i, a in enumerate(W):
    for j in T.query(a[3]):
        if j <= i or not a[3].crosses(W[j][3]): continue
        b = W[j]
        for q in getattr(a[3].intersection(b[3]), 'geoms', [a[3].intersection(b[3])]):
            if q.geom_type != 'Point': continue
            if any(min(q.distance(Point(c)) for c in w[3].coords) < .05 for w in (a, b)) and a[4] & b[4]: continue       # nodo comune: incrocio vero, complanare
            x = (q.x, q.y)
            if not QUADRO.contains(q): continue
            su, gi = (a, b) if liv(a[1]) >= liv(b[1]) else (b, a); suolo = float(H([x])[0]); P = [(p[2] / 50 - suolo, n) for n, (g, p) in enumerate(PO) if g.contains(q)]
            L.append((x, su, gi, liv(su[1]), liv(gi[1]), suolo, max(P) if P else None))
nm = lambda w: (w[1].get('name') or w[2]) + ('' if w[2] not in ('rail', 'light_rail') else ' (ferrovia)'); manca = 0; visti = []
for x, su, gi, ls, lg, suolo, p in sorted(L, key=lambda r: (r[6] is not None, r[0])):
    cat = 'ok' if p and p[0] > 3.4 else 'poca luce %.1f' % p[0] if p else 'galleria' if lg < 0 else 'A RASO'
    if ls == lg: cat += ' (OSM senza livelli)'
    if any(math.dist(x, v[0]) < 12 and v[1] == cat for v in visti): continue
    visti.append((x, cat)); manca += cat[:2] != 'ok'
    if cat[:2] != 'ok' or '-v' in sys.argv: print('%-22s (%6d,%6d) sopra: %-34s %-12s sotto: %-34s %-12s %s' % (cat, *x, nm(su), su[2], nm(gi), gi[2], 'lat/lon %.5f %.5f' % (LA - x[1] / 111132, LO + x[0] / KX)))
print('incroci sfalsati', len(visti), 'da sistemare', manca)
