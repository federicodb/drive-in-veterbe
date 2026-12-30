"""Dopo spiana.py: strade che si scavalcano. In OSM (livelli, ponti, gallerie) e sull'ortofoto 2023 una passa sopra l'altra, ma il rilievo regionale le quota alla stessa altezza e nel gioco diventavano incroci a raso.
La strada bassa scende in trincea fino alla luce necessaria, il terreno si apre fra scarpate a 45 gradi, quella alta resta alla quota rilevata su un impalcato (o sulla volta della galleria). Controllo: livelli.py.
Misurati: tracciati, quale via sta sopra, larghezza della sede, imbocchi. STIMATI: profondità (luce 5 m per le strade extraurbane, 4,5 per via Genova, più la soletta) e pendenza delle rampe; a nord-ovest di viale Trieste la profondità
è confermata dai punti quotati a 362,8 m. Ripartire sempre dai file di prima: non si applica due volte."""
import gzip
import quote
from quote import *; from quote import _g
from scipy.ndimage import gaussian_filter1d
F_ = f'{USCITA}/viterbo-carta.bin'; C = json.loads(gzip.open(F_).read()); s = C['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / s
assert not C.get('sfalsati'), 'già applicato: ripartire dai file di prima'
def cod(a): a = np.round(np.asarray(a) * s).astype(int); a = a[np.r_[True, (a[1:] != a[:-1]).any(1)]]; return np.r_[a[:1], a[1:] - a[:-1]].ravel().tolist()
E = {}
for f in ('v', 'v2', 'v3', 'v4'):
    for e in json.load(open(f'{FONTI}/osm/{f}.json')).get('elements', []):
        if e['type'] == 'way' and e.get('geometry') and 'highway' in e.get('tags', {}): E[e['id']] = e
pj = lambda e: np.array([((p['lon'] - LO) * KX + OSM_DX, -(p['lat'] - LA) * 111132 + OSM_DZ) for p in e['geometry']])
TR = [pj(e) for e in E.values() if e['tags']['highway'] == 'trunk']
def catena(da, verso_, lung):       # segue la carreggiata nel suo senso
    c = da
    while LineString(c).length < lung:
        n = [q for q in TR if np.hypot(*((q[0] - c[-1]) if verso_ > 0 else (q[-1] - c[0]))) < .5 and len(q) > 1]
        if not n: break
        q = max(n, key=len); c = np.r_[c, q[1:]] if verso_ > 0 else np.r_[q[:-1], c]
    return c
ANELLO = catena(catena(pj(E[61011399]), -1, 400), 1, 3400); GENOVA = max((pj(e) for e in E.values() if e['tags'].get('name') == 'Via Genova'), key=lambda q: LineString(q).length)
# OSM ha una linea per senso di marcia: l'asse dello scavo sta in mezzo
_a = LineString(ANELLO); _t = np.arange(0, _a.length, 4.); _p = np.array([_a.interpolate(x).coords[0] for x in _t]); _o = [LineString(q) for q in TR if len(q) > 1]; _v = np.array([_a.interpolate(min(x + 2, _a.length)).coords[0] for x in _t]) - _p; _sc = np.full(len(_t), np.nan)
for i, (p, v) in enumerate(zip(_p, _v)):
    if np.hypot(*v) < .5: continue
    n = np.array([-v[1], v[0]]) / np.hypot(*v); X = [((np.array(c.coords[0]) - p) @ n) for q in _o for c in getattr(q.intersection(LineString([p - n * 16, p + n * 16])), 'geoms', [q.intersection(LineString([p - n * 16, p + n * 16]))]) if c.geom_type == 'Point']; X = [x for x in X if abs(x) > .8]
    _sc[i] = min(X, key=abs) / 2 if X else 0; _v[i] = n
_sc = gaussian_filter1d(np.nan_to_num(_sc), 5); ANELLO = _p + _v * _sc[:, None]; ANELLO = ANELLO[:-1]; print('scarto fra i due sensi di marcia, metà', np.percentile(_sc, [0, 10, 50, 90, 100]).round(1))
def tunnel(*ids): return [pj(E[i]) for i in ids]
# opere: punto, mezza larghezza dell'impalcato lungo la strada bassa (None = galleria: l'intera tratta), luce più soletta
OPERE = [dict(n='anello', linea=ANELLO, m=10.7, g=.047, sc=14, su=[dict(p=(949, -992), hw=10.5, L=5.9), dict(p=(626, -1361), hw=7.6, L=5.7), dict(gal=tunnel(61011399, 61011433), L=6.1), dict(gal=tunnel(61011429, 61011430), L=6.1)], quotati=[((916, -1074), 362.8)]),
         dict(n='via Genova', linea=GENOVA, m=4.6, g=.075, sc=5, su=[dict(p=(966, -644), hw=14., L=5.2)], quotati=[])]
# carreggiate separate a senso unico lungo la trincea: la larghezza calcolata prendeva anche l'altro senso e lo scavo; dall'ortofoto 2023 sono di 7,5 m, centrate sull'asse di OSM
for r in C['strade']:
    if r[1] == 'trunk' and r[6] / s > 9 and len(r[12]) > 3: l = LineString(an(r[12])); q = l.intersection(LineString(ANELLO).buffer(20)).length; r[6:8] = [round(7.6 * s), 0] if q > min(20, .5 * l.length) else r[6:8]
G = np.stack(np.meshgrid(_g['x'] + np.arange(nx) * PASSO, _g['z'] + np.arange(nz) * PASSO), -1).reshape(-1, 2); h0 = h.ravel().copy(); h1 = h0.copy(); H0 = H; VIE = [(r, an(r[12])) for r in C['strade'] if len(r[12]) > 3]; tutti = []; bassi = []
for O in OPERE:
    l = LineString(O['linea']); D = np.arange(0, l.length, 2.); W = np.array([l.interpolate(x).coords[0] for x in D]); surv = gaussian_filter1d(H0(W), 4); z = surv.copy(); piani = []
    for o in O['su']:
        if 'gal' in o: q = [l.project(Point(p)) for t in o['gal'] for p in (t[0], t[-1])]; a, b = min(q) - 4, max(q) + 4     # la via che ci passa sopra, coi suoi margini, resta tutta coperta
        else: c = l.project(Point(o['p'])); a, b = c - o['hw'], c + o['hw']
        k = (D >= a) & (D <= b); zc = surv[k].min() - o['L']; o.update(a=a, b=b); z = np.minimum(z, zc + O['g'] * np.maximum(0, np.maximum(a - 4 - D, D - b - 4)))
    for p, q in O['quotati']: c = l.project(Point(p)); z = np.minimum(z, q + O['g'] * np.maximum(0, abs(D - c) - 25))
    z = np.minimum(gaussian_filter1d(z, O['sc']), surv); sc = surv - z; att = sc > .06; bordi = np.flatnonzero(np.diff(np.r_[0, att, 0]))
    for i, j in zip(bordi[::2], bordi[1::2]):
        if sc[i:j].max() < 1.2: att[i:j] = False; z[i:j] = surv[i:j]      # lontano dalle opere il profilo resta quello rilevato
    sc = surv - z; O['fondo'] = z; pend = abs(np.diff(z)) / 2
    print(O['n'], 'lunga', round(l.length), 'scavata per', int(att.sum() * 2), 'm, fino a', round(float(sc.max()), 1), 'pendenza max %.1f%%' % (pend[att[1:]].max() * 100), 'a', W[1:][att[1:]][pend[att[1:]].argmax()].round(), 'rilievo lì %.1f%%' % (abs(np.diff(surv))[att[1:]][pend[att[1:]].argmax()] * 50)); print('  profilo ogni 40 m:', ' '.join('%.0f:%.1f/%.1f' % (D[i], surv[i], z[i]) for i in range(0, len(D), 20) if att[max(0, i - 12):i + 12].any()))
    # nodi: fondo piano fino a m, poi scarpata a 45 gradi; sotto l'impalcato pareti verticali
    T = STRtree([Point(p) for p in W[att]]); ia = np.where(att)[0]; cor = LineString(W[ia[0]:ia[-1] + 1]); zona = np.where(shapely.contains_xy(cor.buffer(O['m'] + 9), G[:, 0], G[:, 1]))[0]
    pt = shapely.points(G[zona]); dist = shapely.distance(pt, l); pr = shapely.line_locate_point(l, pt); zf = np.interp(pr, D, z); zs = np.interp(pr, D, surv); sotto_ = np.zeros(len(zona), bool)
    for o in O['su']: sotto_ |= (pr > o['a'] - 1) & (pr < o['b'] + 1)
    altra = [LineString(p).buffer(r[6] / s / 2 + 1.5) for r, p in VIE if LineString(p).distance(cor) < 25 and LineString(p).intersection(cor.buffer(6)).length < .5 * LineString(p).length]; altra = unary_union(altra); shapely.prepare(altra)
    prot = shapely.contains_xy(altra, G[zona, 0], G[zona, 1]) & (dist > O['m'] + (.5 if O['m'] < 6 else -.2)) & ~sotto_; fuori = np.maximum(0, dist - O['m'])
    su = np.where(sotto_, np.where(dist <= O['m'] + .2, zf, 1e9), np.where(prot, 1e9, zf + fuori)); n = np.minimum(h0[zona], np.where(zs - zf > .06, su, 1e9)); h1[zona] = np.minimum(h1[zona], n); O['zona'] = cor.buffer(O['m'])
    bassi.append((cor, O['m']))
    # impalcati: coprono lo scavo con un passo di griglia di margine, alla quota che il terreno aveva prima
    for o in O['su']:
        asse = LineString(W[(D >= o['a']) & (D <= o['b'])]); g = max(solo_poli(asse.buffer(O['m'] + 3.4, cap_style='flat')), key=lambda q: q.area); an_ = np.array(shapely.segmentize(g, 3.).exterior.coords)[:-1]; t = np.round(an_ * s).astype(int); an_ = an_[np.r_[True, (t[1:] != t[:-1]).any(1)]]; zz = H0(an_) + .02
        ip = len(C['ponti']); C['ponti'].append([cod(an_), np.round(zz * 50).astype(int).tolist(), round(float(np.median(zz)) * 50)]); tutti.append((ip, g, O['n'])); print('  impalcato', ip, np.round(g.centroid.coords[0]), round(g.area), 'm2, quota', zz.min().round(1), zz.max().round(1), 'fondo', np.interp((o['a'] + o['b']) / 2, D, z).round(1))
h[:] = h1.reshape(nz, nx); scrivi(h)
# vie: chi corre lungo la strada bassa resta sotto; le altre, dove attraversano l'impalcato, si spezzano e il tratto in mezzo ne prende il numero
nuove = []; tagli = 0
def rotta(l, p): d = min(max(l.project(p), 1), l.length - 1) if l.length > 2 else l.length / 2; a, b = (l.interpolate(max(0, d + k)).coords[0] for k in (-1, 1)); return math.atan2(b[1] - a[1], b[0] - a[0])
for r in C['strade']:
    if len(r[12]) < 4: nuove.append(r); continue
    l = LineString(an(r[12])); hit = []
    for ip, g, n in tutti:
        q = l.intersection(g)
        if q.length > 1.5 and not any(q.difference(c.buffer(m)).length < .25 * q.length and abs(math.sin(rotta(l, q.centroid) - rotta(c, q.centroid))) < .5 for c, m in bassi): hit.append((ip, g))
    if not hit: nuove.append(r); continue
    pezzi = [(l, -1)]
    for ip, g in hit:
        out = []
        for q, k in pezzi:
            if k >= 0 or q.intersection(g).length < 1.5: out.append((q, k)); continue
            t = sorted(q.project(Point(p)) for p in shapely.get_coordinates(q.intersection(g.boundary))); t = [0.] + [x for x in t if 1 < x < q.length - 1] + [q.length]
            for a, b in zip(t, t[1:]):
                if b - a > .3: m = shapely.ops.substring(q, a, b); out.append((m, ip if g.contains(m.interpolate(.5, True)) else -1))
        pezzi = out
    tagli += len(pezzi) - 1
    for q, k in pezzi: r2 = list(r); r2[11] = k if k >= 0 else r[11]; r2[12] = cod(np.array(q.coords)); nuove.append(r2)
    print('  sopra:', r[0] or r[1], [(round(q.length), k) for q, k in pezzi])
C['strade'] = nuove
# cose posate sul terreno: via dal fondo della trincea e dagli impalcati (lì il terreno è sceso)
Z = unary_union([O['zona'] for O in OPERE]); I = unary_union([g for _, g, _ in tutti]).buffer(.3); V = unary_union([Z, I]); shapely.prepare(V); shapely.prepare(I); dentro = lambda x, y: bool(shapely.contains_xy(V, x, y)); n0 = {k: len(C[k]) for k in ('soste', 'alberi', 'chiome', 'muri', 'marc')}
C['soste'] = [q for q in C['soste'] if not dentro(q[0] / s, q[1] / s)]; C['alberi'] = [q for q in C['alberi'] if not dentro(q[0] / s, q[1] / s)]; C['chiome'] = [q for q in C['chiome'] if not dentro(q[0] / 10, q[1] / 10)]
C['muri'] = [m for m in C['muri'] if len(m[2]) < 4 or LineString(an(m[2])).intersection(V).length < .4 * LineString(an(m[2])).length]; mr = []
for p in C['marc']:
    g = Polygon(an(p[0]), [an(q) for q in p[1:] if len(q) > 7]).buffer(0)
    if not g.intersects(V): mr.append(p); continue
    mr += [[cod(np.array(q.exterior.coords))] + [cod(np.array(i.coords)) for i in q.interiors] for q in solo_poli(g.difference(V)) if q.area > 1.5]
C['marc'] = mr; print('tolti', {k: n0[k] - len(C[k]) for k in n0}, 'vie spezzate', tagli); ed = [(i, Polygon(an(e[0][0])).buffer(0).intersection(I).area) for i, e in enumerate(C['edifici']) if len(e[0][0]) > 7 and Polygon(an(e[0][0])).buffer(0).intersects(I)]; print('edifici sopra gli impalcati', [(i, round(a)) for i, a in ed if a > 3])
C['sfalsati'] = 1; open(F_, 'wb').write(gzip.compress(json.dumps(C, separators=(',', ':'), ensure_ascii=False).encode(), 9))
