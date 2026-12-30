"""Ultimo passo della carta: ferrovia. Tracciati, gallerie, ponti, banchine, passaggi a livello e fermate da OpenStreetMap (ferro/rail.json); quota del binario ricavata dal terreno
e lisciata (pendenza massima 3%, STIMATA); il terreno accanto al binario si porta sotto la massicciata. Riscrive viterbo-terreno.bin e scrive viterbo-trasporti.json."""
import quote, heapq, sys
from scipy.spatial import cKDTree
from quote import *; from quote import _g, _t
F = f'{FONTI}/ferro'; R = json.load(open(f'{F}/rail.json'))['elements']; ND = {e['id']: e for e in R if e['type'] == 'node'}; C = json.loads(gzip.open(f'{USCITA}/viterbo-carta.bin').read())
XZ = lambda a, b: np.array(pj(dict(lat=a, lon=b))); A = AREA
W = {}
for e in R:
    if e['type'] != 'way': continue
    q = np.array([XZ(ND[n]['lat'], ND[n]['lon']) for n in e['nodes'] if n in ND]) if not e.get('geometry') else np.array([XZ(g['lat'], g['lon']) for g in e['geometry']])
    W[e['id']] = (e.get('tags', {}), [tuple(p.round(1)) for p in q], q)
G = {}
for i, (t, n, q) in W.items():
    if t.get('railway') != 'rail': continue
    for a, b, p, r in zip(n, n[1:], q, q[1:]):
        L = float(np.hypot(*(r - p))) * (1 if t.get('usage') else 1.6)
        G.setdefault(a, []).append((b, L, t)); G.setdefault(b, []).append((a, L, t))
POS = {n: p for t, ns, q in W.values() for n, p in zip(ns, q)}
def rotta(a, b):
    d = {a: 0}; da = {}; Q = [(0, a)]
    while Q:
        c, n = heapq.heappop(Q)
        if n == b: break
        if c > d[n]: continue
        for m, L, t in G[n]:
            if c + L < d.get(m, 1e9): d[m] = c + L; da[m] = (n, t); heapq.heappush(Q, (c + L, m))
    o = [b]; T = []
    while o[-1] != a: n, t = da[o[-1]]; T.append(t); o.append(n)
    return o[::-1], T[::-1]
stop = {(e['tags'].get('name'), e['tags'].get('ref')): tuple(XZ(e['lat'], e['lon']).round(1)) for e in R if e['type'] == 'node' and e.get('tags', {}).get('railway') == 'stop'}
def piu(x, z, solo): return min((n for n in G if solo in str([t.get('name') for _, _, t in G[n]])), key=lambda n: np.hypot(*(POS[n] - (x, z))))
print(stop); 

from scipy.ndimage import grey_closing, grey_opening, gaussian_filter1d
from shapely.ops import nearest_points
S = C['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
def cod(a): q = np.round(np.asarray(a) * S).astype(int); return np.r_[q[:1], np.diff(q, axis=0)].ravel().tolist()
PAS = 4.; PL = [(XZ(e['lat'], e['lon'])) for e in R if e['type'] == 'node' and e.get('tags', {}).get('crossing:barrier') == 'double_half']
PO = [Polygon(an(p[0])) for p in C['ponti']]
def linea(nome, a, b):
    n, T = rotta(a, b); p = np.array([POS[k] for k in n]); l = LineString(p); s0 = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    x = np.arange(0, l.length, PAS); q = np.array([l.interpolate(v).coords[0] for v in x]); ok = (q[:, 0] > A[0] + 3) & (q[:, 0] < A[2] - 3) & (q[:, 1] > A[1] + 3) & (q[:, 1] < A[3] - 3); x, q = x[ok], q[ok]
    gal = np.zeros(len(x), bool)
    for t, u, v in zip(T, s0, s0[1:]): gal |= (x >= u - 1) & (x <= v + 1) & bool(t.get('tunnel'))
    z = H(q)
    ll = LineString(q)
    for r in C['strade']:                                          # una via carrabile più alta del binario lo scavalca: lì il terreno resta della via
        if not r[3]: continue
        g_ = LineString(an(r[12])).intersection(ll)
        for p_ in getattr(g_, 'geoms', [g_]):
            if p_.is_empty or p_.geom_type != 'Point': continue
            c_ = np.array(p_.coords[0]); e_ = np.hypot(*(q - c_).T); vic = (e_ > 14) & (e_ < 34); 
            if vic.any() and float(H(c_[None])[0]) - np.nanmedian(z[vic]) > 1.6 and not gal[e_.argmin()]: gal |= e_ < r[6] / S / 2 + 3; print('  sotto la via', r[0] or r[1], c_.round().tolist())
    larg = np.convolve(np.pad(gal, 3, 'edge'), np.ones(7), 'valid') > 0; z[larg] = np.nan; sp = shapely.union_all(PO).buffer(1); sotto = shapely.contains_xy(sp, q[:, 0], q[:, 1])
    g = np.isnan(z); z[g] = np.interp(x[g], x[~g], z[~g])
    c = grey_closing(np.pad(z, 30, 'edge'), 23)[30:-30]            # sottovia: il binario passa sopra
    o = grey_opening(np.pad(c, 30, 'edge'), 13)[30:-30]; y = gaussian_filter1d(o, 6, mode='nearest')
    D_ = np.abs(x[:, None] - x[None]) * .03; y = gaussian_filter1d(((y[None] + D_).min(1) + (y[None] - D_).max(1)) / 2, 4, mode='nearest')      # non oltre il 3%
    for pl in PL:                                                  # al passaggio a livello la rotaia sta alla quota della strada
        d = np.hypot(*(q - pl).T); k = d.argmin()
        if d[k] < 6: e = float(H(pl[None])[0]) - y[k]; y += e * np.exp(-(d / 60) ** 2); print('  passaggio a livello', pl.round(1), 'scarto', round(e, 2))
    pen = np.abs(np.diff(y)) / PAS; print(nome, 'dove', q[np.abs(np.diff(y)).argmax()].round().tolist(), 'galleria-terreno minimo', round(float((H(q) - y)[gal].min()), 1) if gal.any() else '', len(x), 'punti, pendenza massima', round(float(pen.max()) * 100, 1), '%, scarto dal terreno', np.percentile(np.abs(y - z)[~gal], [50, 90, 99]).round(2))
    return dict(q=q, y=y, gal=gal, x=x - x[0], z=z, nome=nome)
LI = {k: linea(k, a, b) for k, a, b in [('FL3', piu(150, 2000, 'Capranica'), stop[('Viterbo Porta Fiorentina', '2')]), ('VA', stop[('Viterbo Porta Fiorentina', '2')], piu(-650, -2300, 'Attigliano')), ('RV', piu(1900, -1870, 'Civita'), piu(110, -710, 'Civita'))]}
# ---- strade che incrociano il binario: chi sta sopra e chi sotto
for r in C['strade']:
    if not r[3]: continue
    l = LineString(an(r[12]))
    for k, L in LI.items():
        g = l.intersection(LineString(L['q']))
        for p in getattr(g, 'geoms', [g]):
            if p.is_empty or p.geom_type != 'Point': continue
            i = np.hypot(*(L['q'] - p.coords[0]).T).argmin(); print('  incrocio', k, r[0] or r[1], np.round(p.coords[0]).tolist(), 'galleria' if L['gal'][i] else '', 'ponte stradale' if r[11] >= 0 else '', 'binario - strada', round(float(L['y'][i] - H(np.array(p.coords))[0]), 1))
# ---- terreno sotto la massicciata: entro 2,4 m non supera il binario meno 25 cm, poi torna al rilievo entro 5 m. Mai in galleria, sui ponti o al passaggio a livello
GX = np.stack(np.meshgrid(_g['x'] + np.arange(nx) * PASSO, _g['z'] + np.arange(nz) * PASSO), -1).reshape(-1, 2); h1 = h.ravel().copy(); K = cKDTree(GX)
def scava(q, y, prof=.25, largo=2.4):
    v = K.query_ball_point(q, 5.5); n = 0
    for c, z, ks in zip(q, y, v):
        ks = np.array(ks); d = np.hypot(*(GX[ks] - c).T); t = np.clip((d - largo) / 2.6, 0, 1); m = z - prof + 1.6 * t; b = h1[ks] > m; h1[ks[b]] = m[b]; n += int(b.sum())
    return n
for L in LI.values():
    b = ~L['gal'] & (np.min([np.hypot(*(L['q'] - p).T) for p in PL], 0) > 5.5); w = np.interp(np.arange(0, L['x'][-1], 1.), L['x'], np.arange(len(b))); qq = np.stack([np.interp(w, np.arange(len(b)), L['q'][:, i]) for i in (0, 1)], 1); yy = np.interp(w, np.arange(len(b)), L['y']); bb = b[np.round(w).astype(int)]
    print('scavo', L['nome'], scava(qq[bb], yy[bb]), 'nodi')
# ---- banchine: pubbliche e rialzate come un marciapiede (altezza STIMATA)
BA = []
for i, (t, n, q) in W.items():
    if t.get('railway') != 'platform' or not (A[0] < q[0, 0] < A[2] and A[1] < q[0, 1] < A[3]) or q[0, 0] > 60 and q[0, 1] < -650: continue          # la stazione della Roma Nord non ha un accesso rilevato: si vede e basta
    BA.append(Polygon(q) if np.hypot(*(q[0] - q[-1])) < .5 else LineString(q).buffer(1.5, cap_style='flat'))
B = shapely.union_all([b.buffer(0) for b in BA]).buffer(1.9).buffer(-1.9)                                # i due cigli della stessa banchina si uniscono
rot = shapely.union_all([LineString(L['q'][~L['gal']]) for L in LI.values()] + [LineString(q) for t, n, q in W.values() if t.get('railway') == 'rail' and len(q) > 1 and not t.get('tunnel')]).buffer(1.55); B = B.difference(rot).buffer(-.3).buffer(.3)
ED = shapely.union_all([Polygon(an(e[0][0])).buffer(0) for e in C['edifici'] if B.distance(shapely.Point(an(e[0][0])[0])) < 80]); B = B.difference(ED.buffer(.05)); B = [b.simplify(.1) for b in getattr(B, 'geoms', [B]) if b.area > 6]; print('banchine', [round(b.area) for b in B])
PU = [Polygon(an(p[0]), [an(q) for q in p[1:] if len(q) >= 8]).buffer(0) for p in C['pub']]; U = shapely.union_all(B)
k0 = [i for i, p in enumerate(PU) if p.intersects(U.buffer(.5))]; vecchio = shapely.union_all([PU[i] for i in k0]); nuovo = shapely.union_all([vecchio, U.buffer(.4)]); nuovo = [g for g in getattr(nuovo, 'geoms', [nuovo]) if g.area > 1]
if '--gia' not in sys.argv:
    C['pub'] = [p for i, p in enumerate(C['pub']) if i not in k0] + [[cod(g.exterior.coords)[:-2]] + [cod(r.coords) for r in g.interiors if Polygon(r).area > .5] for g in nuovo]
    zona = U.buffer(.9); nb = shapely.union_all([g.boundary for g in nuovo]).intersection(zona).difference(vecchio.boundary.buffer(.15)); CF = []
    for l in C['confine']:
        if len(l) < 4: CF.append(l); continue
        q = LineString(an(l)); 
        if not q.intersects(U.buffer(.4)): CF.append(l); continue
        g = q.difference(U.buffer(.4)); CF += [cod(w.coords) for w in getattr(g, 'geoms', [g]) if w.length > .2]
    CF += [cod(w.simplify(.05).coords) for w in getattr(shapely.ops.linemerge(nb) if nb.geom_type == 'MultiLineString' else nb, 'geoms', [nb]) if w.length > .3]; C['confine'] = CF
    MA = [Polygon(an(p[0])).buffer(0) for p in C['marc'] if len(p[0]) >= 8]; esist = shapely.union_all([m for m in MA if m.intersects(U)])
    for b in B:
        g = b.difference(esist.buffer(.02)); C['marc'] += [[cod(w.exterior.coords)] + [cod(r.coords) for r in w.interiors] for w in getattr(g, 'geoms', [g]) if w.area > 2 and w.geom_type == 'Polygon']
    open(f'{USCITA}/viterbo-carta.bin', 'wb').write(gzip.compress(json.dumps(C, separators=(',', ':'), ensure_ascii=False).encode(), 9))
scrivi(h1.reshape(nz, nx))
# ---- uscita
sec = [q.round(1).tolist() for t, n, q in W.values() if t.get('railway') == 'rail' and not t.get('usage') and ((q > A[:2]) & (q < A[2:])).all()]
base_ = _t['base']; FE = {k: [dict(n=r, q=[round(float(v), 1) for v in p]) for (nm, r), p in stop.items() if nm.endswith(k)] for k in ('Porta Romana', 'Porta Fiorentina')}
json.dump(dict(linee={k: dict(p=[[round(float(a), 2), round(float(b), 2), round(float(c) - base_, 2)] for (a, b), c in zip(L['q'], L['y'])], g=[int(v) for v in L['gal']]) for k, L in LI.items()}, secondari=sec, stazioni=FE, pl=[[round(float(v), 1) for v in p] for p in PL if A[0] < p[0] < A[2] and A[1] < p[1] < A[3]], banchine=[np.round(b.exterior.coords, 1).tolist() for b in B] + [q.round(1).tolist() for t, n, q in W.values() if t.get('railway') == 'platform' and q[0, 0] > 60 and -900 < q[0, 1] < -650]), open(f'{USCITA}/viterbo-trasporti.json', 'w'), separators=(',', ':')); import os; print('KB', os.path.getsize(f'{USCITA}/viterbo-trasporti.json') // 1024)
# ---- fermate degli autobus: nodi di OpenStreetMap e paline Cotral (viterbo-orari.json), una sola per punto
FM = [((e['tags'].get('name') or '').strip(), *pj(e)) for e in osm() if e['type'] == 'node' and e.get('tags', {}).get('highway') == 'bus_stop']
OR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/data/viterbo-orari.json'))); n0 = len(FM)
FM += [(f[0].split('|')[-1].split('#')[0].strip(), f[1], f[2]) for b in OR['bus'] for f in b['f']]; out = []
for n, x, z in FM:
    if not (A[0] < x < A[2] and A[1] < z < A[3]): continue
    v = [f for f in out if np.hypot(f[1] - x, f[2] - z) < 9]
    if v: v[0][0] = v[0][0] or n
    else: out.append([n, round(float(x), 1), round(float(z), 1)])
o = json.load(open(f'{USCITA}/viterbo-trasporti.json')); o['fermate'] = out; json.dump(o, open(f'{USCITA}/viterbo-trasporti.json', 'w'), separators=(',', ':'), ensure_ascii=False); print('fermate', len(out), 'da OSM', n0, 'senza nome', sum(not f[0] for f in out))
