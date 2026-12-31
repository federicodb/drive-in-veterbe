"""Misura vera delle chiome. chiome.py e viali.py allargavano il raggio (x1,15 + 0,35 m), il modello 3D aggiungeva il 12% e gli alberi della carta regionale avevano una misura a caso.
Qui ogni albero riceve il verde che gli sta più vicino nell'ortofoto 2023: il raggio è quello del cerchio di pari superficie, mai oltre il cerchio inscritto più il 10%. Dove l'ortofoto non arriva (frazioni) si toglie solo l'allargamento.
Scrive nella carta le chiome come scala del modello e alberiR (decimetri) per gli alberi della carta. Una volta sola per file; si ferma se è già fatto. Le altezze seguono il raggio (STIMATE).
uso: ORTO=cartella misura_alberi.py viterbo-carta.bin …"""
import sys, os, json, gzip, numpy as np
from scipy.ndimage import gaussian_filter, uniform_filter, binary_opening
from scipy.spatial import cKDTree
MODELLO = 1.12; X0, Z0 = -1700, -1900       # raggio della maglia, gusci di foglie compresi; angolo dell'ortofoto
a = np.load(os.environ['ORTO'] + '/m_2023.npy', mmap_mode='r'); h, w = a.shape[0] // 2, a.shape[1] // 2
a = np.concatenate([np.asarray(a[k * 2:min(h, k + 500) * 2, :w * 2], np.float32).reshape(-1, 2, w, 2, 3).mean((1, 3)) for k in range(0, h, 500)]); s = a.sum(2) + 1; lum = s / 3
e = gaussian_filter((2 * a[..., 1] - a[..., 0] - a[..., 2]) / s, .7); rg = (a[..., 0] - a[..., 1]) / s; l = gaussian_filter(lum, .7); med = uniform_filter(lum, 5); ruv = np.sqrt(np.maximum(uniform_filter(lum * lum, 5) - med * med, 0)) / (med + 8)
j, i = np.where(binary_opening((e > .018) & (rg < .02) & (l < 105) & ((ruv > .085) | (l < 72)) & (l > 14))); V = np.c_[X0 + (i + .5) * .5, Z0 + (j + .5) * .5]
for F in sys.argv[1:]:
    c = json.loads(gzip.decompress(open(F, 'rb').read()))
    if 'alberiR' in c: print(F, 'già misurata'); continue
    n = len(c['chiome']); T = np.array([[x / 10, z / 10] for x, z, *_ in c['chiome']] + [[p[0] / c['s'], p[1] / c['s']] for p in c['alberi']]); r0 = np.array([q[2] / 10 for q in c['chiome']]); tipo = np.array([q[3] for q in c['chiome']])
    dentro = (T[:, 0] > X0 + 8) & (T[:, 1] > Z0 + 8) & (T[:, 0] < X0 + w * .5 - 8) & (T[:, 1] < Z0 + h * .5 - 8); D, q = cKDTree(T).query(V, workers=6, distance_upper_bound=7.5); k = np.isfinite(D); r = np.sqrt(np.bincount(q[k], minlength=len(T)) * .25 / np.pi)
    ins = (r0 - .35) / 1.15 * 1.1 + .1; nuovo = np.where(dentro[:n], np.clip(r[:n], .6 * ins, ins), ins); caso = np.modf(np.abs(np.sin(T[n:, 0] * 12.9898 + T[n:, 1] * 78.233)) * 43758.5453)[0]; ra = np.where(dentro[n:], np.clip(r[n:], 1, 6), 1.2 + 1.6 * caso)
    basso = (tipo == 0) & (nuovo < 1.2); tipo = np.where(basso, 3, tipo)
    c['chiome'] = [[p[0], p[1], max(5, int(round(v / MODELLO * 10))), int(t)] for p, v, t in zip(c['chiome'], nuovo, tipo)]; c['alberiR'] = [max(8, int(round(v / MODELLO * 10))) for v in ra]
    open(F, 'wb').write(gzip.compress(json.dumps(c, separators=(',', ':')).encode(), 9)); print(os.path.basename(F), 'alberi', len(T), 'nell’ortofoto', round(dentro.mean(), 2), '· raggio mediano', round(float(np.median(r0 * MODELLO)), 2), '→', round(float(np.median(nuovo)), 2), '· carta', np.round(np.percentile(ra, [10, 50, 90]), 1), '· diventati cespugli', int(basso.sum()))
