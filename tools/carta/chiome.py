"""Alberi e siepi dei giardini privati, dalle chiome visibili nell'ortofoto AGEA 2023 (ORTO/m_2023.npy, 0,25 m/px).
La carta regionale segna solo gli alberi isolati più grandi. Qui posizione e larghezza della chioma sono rilevate; specie e altezza sono dedotte (stimato).
Scrive FONTI/chiome.json: [x, z, raggio, tipo] — tipo 0 latifoglia, 1 sempreverde scuro, 2 chioma chiara (olivo, frutto), 3 cespuglio."""
import pickle, sys
from base import *
import shapely
from scipy.ndimage import gaussian_filter, maximum_filter, distance_transform_edt, uniform_filter, zoom
from scipy.spatial import cKDTree
D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); PX = .5
a = np.load(os.environ['ORTO'] + '/m_2023.npy', mmap_mode='r'); h, w = a.shape[0] // 2, a.shape[1] // 2
a = a[:h * 2, :w * 2].astype(np.float32).reshape(h, 2, w, 2, 3).mean((1, 3)); s = a.sum(2) + 1; lum = s / 3
exg = (2 * a[..., 1] - a[..., 0] - a[..., 2]) / s; r_g = (a[..., 0] - a[..., 1]) / s                                         # eccesso di verde, rossiccio
med = uniform_filter(lum, 5); ruv = np.sqrt(np.maximum(uniform_filter(lum * lum, 5) - med * med, 0)) / (med + 8)             # le chiome sono mosse, il prato è liscio
e = gaussian_filter(exg, 1.2); l = gaussian_filter(lum, 1.2)
chioma = (e > .018) & (r_g < .02) & (l < 105) & ((ruv > .085) | (l < 72)) & (l > 14)
x0, z0 = AREA[0], AREA[1]
def T(g):
    from PIL import Image, ImageDraw; im = Image.new('L', (w, h)); dr = ImageDraw.Draw(im); q = lambda r: [((x - x0) / PX, (z - z0) / PX) for x, z in r.coords]
    for p in sorted(solo_poli(g), key=lambda p: -p.area):
        dr.polygon(q(p.exterior), fill=1)
        for b in p.interiors: dr.polygon(q(b), fill=0)
    return np.asarray(im) > 0
vie_ = shapely.union_all([l.buffer(1.3) for e_, t_, l, k_, _ in D['PUBL'] if k_ != 'motorway']); strada = T(D['ROAD'].buffer(.7)) | T(vie_)                       # qui un tronco non può stare
casa = T(D['BT'].buffer(.5)); libero = ~strada & ~casa & ~T(D['MURA'].buffer(.3)); priv = libero & ~T(D['P'].buffer(.6));
print('pubblico fuori strada ha', (libero & ~priv).sum() * PX * PX / 1e4, 'sotto chioma', (chioma & libero & ~priv).sum() * PX * PX / 1e4); print('privato scoperto ha', libero.sum() * PX * PX / 1e4, 'di cui sotto chioma', (chioma & libero).sum() * PX * PX / 1e4)
from scipy.ndimage import binary_opening, binary_closing
m = binary_opening(binary_closing(chioma, iterations=1), iterations=1); d = distance_transform_edt(m) * PX
# centro della chioma: massimo della distanza dal bordo, corretto dalla luce (la cima è più chiara dei fianchi)
f = gaussian_filter(d, 1.6) + .012 * (gaussian_filter(lum, 3) - gaussian_filter(lum, 12)); pk = (f == maximum_filter(f, size=9)) & (d > .7) & ~casa; j, i = np.where(pk); r = d[j, i]
# secondo e terzo passaggio: la chioma rimasta scoperta fra i cerchi già messi (macchie fitte e filari) riceve i suoi alberi
yy, xx = np.mgrid[-14:15, -14:15]
for giro in range(1):
    im = np.zeros_like(m); 
    for a_, b_, c_ in zip(j, i, r):
        k = int(min(14, (c_ * 1.15 + .35) / PX)); s0, s1 = slice(max(0, a_ - k), a_ + k + 1), slice(max(0, b_ - k), b_ + k + 1); v = im[s0, s1]; v |= ((yy ** 2 + xx ** 2) <= k * k)[14 - min(k, a_):14 - min(k, a_) + v.shape[0], 14 - min(k, b_):14 - min(k, b_) + v.shape[1]]
    d2 = distance_transform_edt(m & ~im) * PX; f2 = gaussian_filter(d2, 1.2); p2 = (f2 == maximum_filter(f2, size=7)) & (d2 > 1.4) & ~casa; j2, i2 = np.where(p2); print('passaggio', giro + 2, 'alberi', len(j2)); j, i, r = np.r_[j, j2], np.r_[i, i2], np.r_[r, d2[j2, i2] * 1.25]
# il tronco di una chioma che sporge sulla via sta sul margine: si sposta sul suolo libero più vicino, al massimo di 3 m
dl, (jl, il) = distance_transform_edt(~libero, return_indices=True); ok_ = dl[j, i] * PX < 3; j, i, r = j[ok_], i[ok_], r[ok_]; j, i = jl[j, i], il[j, i]; o = np.argsort(-r); j, i, r = j[o], i[o], r[o]
P = np.c_[x0 + (i + .5) * PX, z0 + (j + .5) * PX]; tk = cKDTree(P); vivo = np.ones(len(P), bool)
for k in range(len(P)):                                                                                                         # una chioma sola dove i massimi si toccano
    if vivo[k]:
        for q in tk.query_ball_point(P[k], max(2.2, min(4.2, r[k] * 1.25))):
            if q > k: vivo[q] = False
R_ = np.array([R[0][0][:2] for _, R in strato('ALBERO')]); vivo &= cKDTree(R_).query(P)[0] > 2.8                                # già rilevati dalla carta
P, r, jj, ii = P[vivo], r[vivo], j[vivo], i[vivo]; L = l[jj, ii]; E_ = e[jj, ii]; tipo = np.where(r < 1.15, 3, np.where(L < 46, 1, np.where((E_ < .045) & (L > 74), 2, 0)))
r = np.clip(r * 1.15 + .35, .8, 6.5); json.dump([[round(float(p[0]), 1), round(float(p[1]), 1), round(float(q), 1), int(t)] for p, q, t in zip(P, r, tipo)], open(f'{FONTI}/chiome.json', 'w'))
print('chiome', len(P), 'tipi', np.bincount(tipo), 'raggi', np.percentile(r, [5, 50, 95]))
if '-v' in sys.argv:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; fig, ax = plt.subplots(1, 2, figsize=(24, 12))
    for q, (X, Z) in zip(ax, ((290, 40), (-560, 560))):
        A, B = int((Z - z0) / PX), int((X - x0) / PX); q.imshow(a[A:A + 280, B:B + 280].astype(np.uint8), extent=(X, X + 140, Z + 140, Z)); k = (P[:, 0] > X) & (P[:, 0] < X + 140) & (P[:, 1] > Z) & (P[:, 1] < Z + 140)
        for p, c, t in zip(P[k], r[k], tipo[k]): q.add_patch(plt.Circle(p, c, fill=False, color='rcym'[t], lw=1.3))
    plt.tight_layout(); plt.savefig(os.path.dirname(__file__) + '/../out/chiome.jpg', dpi=60)
