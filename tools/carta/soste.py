"""Posti di solito occupati dalle auto, dalle ortofoto AGEA 2014-2023 (probabilità per anno in ORTO/p_ANNO.npy, 0,25 m/px).
Ogni anno è riallineato alla carta; un posto vale se nella media degli anni è occupato e se sta su suolo pubblico, fuori da
edifici, marciapiedi e corsia di marcia. Scrive FONTI/soste.json: [x, z, direzione, frequenza]."""
import sys, gzip
from base import *
from shapely import contains_xy
import shapely
B = os.environ['ORTO'] + '/'; ANNI = (2023, 2020, 2017, 2014); PX = .25; LARGHE = bool(os.environ.get('LARGHE'))    # LARGHE=1: anche i posti visti occupati in una sola annata, per soste_piu.py
x0, z0, x1, z1 = AREA
m = np.load(B + 'maschere.npz'); pub, ed, marc = [m[k].astype(np.float32) for k in ('pub', 'edif', 'marc')]; H_, W_ = pub.shape
import time; T0 = time.time(); dice = lambda *a: print(f'{time.time() - T0:5.1f}', *a, flush=True)
meta = lambda a: a[:H_ // 2 * 2, :W_ // 2 * 2].reshape(H_ // 2, 2, W_ // 2, 2).mean((1, 3))
def media(a, k):                              # media mobile quadrata; in singola precisione, perché con tutta la città le somme cumulate prendevano oltre 6 GB
    from scipy.ndimage import uniform_filter; return uniform_filter(a.astype(np.float32), k, mode='nearest')
libero = pub * (1 - ed) * (1 - marc); valore = libero - 1.2 * ed - .3 * marc - .5 * (1 - pub) * (1 - ed)
V2 = meta(valore); del valore, pub, ed, marc; P = []; G_ = []
for a in ANNI:
    p = np.load(f'{B}p_{a}.npy').astype(np.float32) / 255; p[p < .15] = 0
    best = (-1e9, 0, 0); q = meta(p); jj, ii = np.where(q > .3); w = q[jj, ii]
    for passo, c in ((2, 6), (1, 1)):         # traslazione dell'annata (mezzo metro)
        o = best
        for dr in range(o[1] - c, o[1] + c + 1, passo):
            for dc in range(o[2] - c, o[2] + c + 1, passo):
                s = float((V2[np.clip(jj + dr, 0, V2.shape[0] - 1), np.clip(ii + dc, 0, V2.shape[1] - 1)] * w).sum()); best = max(best, (s, dr, dc))
    p = np.roll(p, (best[1] * 2, best[2] * 2), (0, 1)); dice(a, 'spostamento m (sud, est)', best[1] * .5, best[2] * .5, 'px auto', int((p * libero > .5).sum())); P.append((p * 255).astype(np.uint8))
    lu = np.load(f'{B}m_{a}.npy', mmap_mode='r').max(2)[::4, ::4].astype(np.float32); vis = np.repeat(np.repeat(media(np.clip((lu - 26) / 22, 0, 1), 5), 4, 0), 4, 1)[:H_, :W_]   # ombra nera: l'anno non testimonia
    vis = np.pad(vis, ((0, H_ - vis.shape[0]), (0, W_ - vis.shape[1])), mode='edge'); G_.append((np.roll(np.maximum(vis, p), (best[1] * 2, best[2] * 2), (0, 1)) * 255).astype(np.uint8))
def somma(L):
    o = np.zeros(L[0].shape, np.float32)
    for g in L: o += g
    return o
PS = somma(G_); G_.clear(); PS /= 255; O = somma(P); O /= 255; O /= np.maximum(PS, 1.6, out=PS); del PS; S = media(O * libero, 5); np.save(B + 'occ.npy', (O * 255).astype(np.uint8))
# assi di marcia: metà carreggiata utile da tenere sgombra
c = json.loads(gzip.open(USCITA + '/viterbo-carta.bin').read()); s = c['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / s; C = []; VIE = []
ASSI = []
for n, kind, sf, car, ow, lanes, w, o, mL, mR, rot, ponte, l, _segn in c['strade']:
    p = an(l)
    if not car or len(p) < 2 or kind in ('service', 'pedestrian', 'track'): continue
    g = LineString(p); of = o / s; g = g.parallel_offset(abs(of), 'left' if of < 0 else 'right') if abs(of) > .1 else g; largo = w / s
    # vie larghe: due corsie libere; vie strette: la fila può arrivare quasi in mezzeria, purché accanto resti un varco (controllato sotto)
    C.append(g.buffer(1.7 if largo > 7.5 and not (ow and (lanes or 1) < 2) else .2, cap_style='flat')); VIE.append(g); ASSI.append(LineString(p))
strisce = [Point(pj(e)) for e in osm() if e['type'] == 'node' and (e.get('tags') or {}).get('highway') == 'crossing']; print('attraversamenti', len(strisce)); C += [p.buffer(4.2) for p in strisce]
C += [Point(pj(e)).buffer(6) for e in osm() if e['type'] == 'node' and (e.get('tags') or {}).get('historic') == 'city_gate']   # davanti alle porte non si sosta
C = unary_union([g for g in C if not g.is_empty]); shapely.prepare(C); lib = lambda x, z: (lambda i, j: libero[np.clip(j, 0, H_ - 1), np.clip(i, 0, W_ - 1)])(((x - x0) / PX).astype(int), ((z - z0) / PX).astype(int))
leg = lambda M, x, z: M[np.clip(((z - z0) / PX).astype(int), 0, H_ - 1), np.clip(((x - x0) / PX).astype(int), 0, W_ - 1)]
yy, xx = np.mgrid[2:H_:3, 2:W_:3]; k = S[yy, xx] > (.13 if LARGHE else .27); X = x0 + (xx[k] + .5) * PX; Z = z0 + (yy[k] + .5) * PX; dice('candidati', len(X))
# direzione della fila: il segmento di 11 m più pieno; larghezza della fila di traverso
A = np.radians(np.arange(0, 180, 6)); t = np.linspace(-5.5, 5.5, 23); L = np.stack([leg(S, X[:, None] + np.sin(a) * t, Z[:, None] + np.cos(a) * t).mean(1) for a in A], 1); ia = L.argmax(1); th = A[ia]
u = np.linspace(-5, 5, 41); tt = np.linspace(-4, 4, 9); prof = np.zeros((len(X), 41), np.float32)
for d in tt: prof += leg(O, X[:, None] + np.sin(th)[:, None] * d + np.cos(th)[:, None] * u, Z[:, None] + np.cos(th)[:, None] * d - np.sin(th)[:, None] * u)
prof /= len(tt); so = prof > np.maximum(.09 if LARGHE else .17, .45 * prof[:, 16:25].max(1))[:, None]
def tratto(r):                                # tratto pieno che contiene il centro
    i = 20 if r[20] else (np.abs(np.where(r)[0] - 20).argmin() if False else 20); a = b = 20
    while a > 0 and r[a - 1]: a -= 1
    while b < 40 and r[b + 1]: b += 1
    return (b - a + 1) * .25, (a + b) / 2 * .25 - 5
WL = np.array([tratto(r) for r in so]); trav = WL[:, 0] > 3.3
# rettangoli d'auto 4,3 x 1,85: lungo la fila, oppure di traverso
g1, g2 = np.meshgrid(np.linspace(-1.95, 1.95, 9), np.linspace(-.8, .8, 4)); g1, g2 = g1.ravel(), g2.ravel()
def punti(x, z, a, f=1, h=1): return x[:, None] + np.sin(a)[:, None] * g1 * f + np.cos(a)[:, None] * g2 * h, z[:, None] + np.cos(a)[:, None] * g1 * f - np.sin(a)[:, None] * g2 * h
cand = []
for modo in (0, 1):
    q = trav if modo else ~trav
    for dl in np.arange(-.75, .76, .375):     # piccolo aggiustamento sull'asse più lungo dell'auto
        a = th[q] + (np.pi / 2 if modo else 0); off = (WL[q, 1] if not modo else 0) ; x = X[q] + np.sin(a) * dl; z = Z[q] + np.cos(a) * dl
        if not modo: x = x + np.cos(a) * np.clip(off, -.8, .8); z = z - np.sin(a) * np.clip(off, -.8, .8)
        px, pz = punti(x, z, a); ex, ez = punti(x, z, a, 1 if modo else 1.9, 1.9 if modo else 1); vy = np.sort(np.stack([leg(q_, ex, ez).mean(1) / 255 for q_ in P], 1), 1); v = .5 * leg(O, px, pz).mean(1) + .5 * leg(O, ex, ez).mean(1); ok = lib(px, pz).min(1) > 0; cand.append(np.c_[x, z, a, v, L.max(1)[q]][ok & (vy[:, 3 if LARGHE else 2] > (.42 if LARGHE else .3))])  # occupato in almeno due annate
cand = np.concatenate(cand); cand = cand[cand[:, 3] > (.15 if LARGHE else .33)]; fuori = ~contains_xy(C, *[r.ravel() for r in punti(cand[:, 0], cand[:, 1], cand[:, 2])]).reshape(len(cand), -1).any(1); dice('rettangoli', len(cand), 'fuori corsia', int(fuori.sum())); cand = cand[fuori]
cand = cand[np.argsort(-(cand[:, 3] + .25 * cand[:, 4]))]; occ = np.zeros((H_, W_), bool); out = []; VT = STRtree(VIE); stretti = 0
for x, z, a, v, _ in cand:                    # dal più sicuro al meno; ingombro con lo spazio per le portiere
    px, pz = punti(np.array([x]), np.array([z]), np.array([a])); i = ((px[0] - x0) / PX).astype(int); j = ((pz[0] - z0) / PX).astype(int)
    if i.min() < 0 or j.min() < 0 or i.max() >= W_ or j.max() >= H_ or occ[j, i].any(): continue
    # varco: dal fianco dell'auto verso la mezzeria e oltre, fino a muro, marciapiede o altra auto
    k = VT.query(Point(x, z).buffer(9)); c_ = min((VIE[q].interpolate(VIE[q].project(Point(x, z))) for q in k), key=lambda t: t.distance(Point(x, z)), default=None)
    if c_ is not None and .2 < (dc := math.hypot(c_.x - x, c_.y - z)) < 8:
        ux, uz = (c_.x - x) / dc, (c_.y - z) / dc; mezzo = abs(ux * math.sin(a) + uz * math.cos(a)) * 2.1 + abs(ux * math.cos(a) - uz * math.sin(a)) * .9; peggio = 9
        for l_ in (-1.8, 0, 1.8):
            t_ = np.arange(mezzo + .25, mezzo + 7, .25); xx = x + ux * t_ - uz * l_; zz = z + uz * t_ + ux * l_; pieno = (lib(xx, zz) < .5) | leg(occ, xx, zz); peggio = min(peggio, t_[pieno.argmax()] - mezzo if pieno.any() else 9)
        if peggio < 2.6: stretti += 1; continue
    e, f = np.meshgrid(np.arange(-2.45, 2.46, .2), np.arange(-1.12, 1.13, .2)); xx = x + math.sin(a) * e + math.cos(a) * f; zz = z + math.cos(a) * e - math.sin(a) * f; occ[np.clip(((zz - z0) / PX).astype(int), 0, H_ - 1), np.clip(((xx - x0) / PX).astype(int), 0, W_ - 1)] = 1; out.append([round(x, 2), round(z, 2), round(a % (2 * math.pi), 3), round(float(v), 2)])
# chi sta sulla mezzeria era in transito, non in sosta
T2 = STRtree(ASSI); n0 = len(out); out = [o for o in out if ASSI[T2.nearest(Point(o[0], o[1]))].distance(Point(o[0], o[1])) >= 1]; dice('in transito', n0 - len(out))
json.dump(out, open(f'{FONTI}/soste{"_larghe" if LARGHE else ""}.json', 'w')); W, INT = cinta(osm()); d = [INT.contains(Point(p[:2])) for p in out]; dice('scartati per il varco', stretti, 'posti', len(out), 'in centro', sum(d))
