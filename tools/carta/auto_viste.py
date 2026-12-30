"""Ogni auto riconosciuta in una singola ortofoto, con posizione e angolo: rettangolo d'auto (4,2 x 1,8 m) che meglio riempie la mappa di probabilità ORTO/p_ANNO.npy, meno il contorno. Scrive FONTI/viste_ANNO.json [x, z, angolo, punteggio]. uso: auto_viste.py ANNO"""
import sys; from base import *
from scipy.signal import oaconvolve
B = os.environ['ORTO'] + '/'; anno = sys.argv[1]; p = np.load(f'{B}p_{anno}.npy').astype(np.float32) / 255; H_, W_ = p.shape; q = p[:H_ // 2 * 2, :W_ // 2 * 2].reshape(H_ // 2, 2, W_ // 2, 2).mean((1, 3)); del p; PX = .5
y, x = np.mgrid[-6:7, -6:7] * PX; best = np.full(q.shape, -9, np.float32); ang = np.zeros(q.shape, np.uint8); NA = 18
for k in range(NA):
    a = math.pi * k / NA; l = x * math.sin(a) + y * math.cos(a); m = x * math.cos(a) - y * math.sin(a); d = np.maximum(np.abs(l) - 2.1, np.abs(m) - .9); K = (np.clip(.5 - d / PX, 0, 1)).astype(np.float32); K /= K.sum(); fianco = ((np.abs(l) < 2.1) & (np.abs(m) > 1.05) & (np.abs(m) < 1.6)).astype(np.float32); fianco /= fianco.sum(); testa = ((np.abs(m) < .9) & (np.abs(l) > 2.3) & (np.abs(l) < 2.9)).astype(np.float32); testa /= testa.sum()
    v = oaconvolve(q, (K - .3 * fianco - .15 * testa)[::-1, ::-1], mode='same'); g = v > best; best[g] = v[g]; ang[g] = k
from scipy.ndimage import maximum_filter
pic = (best > .33) & (best >= maximum_filter(best, 3)); J, I = np.where(pic); o = np.argsort(-best[J, I]); J, I = J[o], I[o]; occ = np.zeros(q.shape, bool); out = []; e, f = [t.ravel() for t in np.meshgrid(np.arange(-2.1, 2.2, .3), np.arange(-.85, .9, .28))]
for j, i in zip(J, I):
    a = math.pi * ang[j, i] / NA; ii = np.clip((i + (e * math.sin(a) + f * math.cos(a)) / PX).round().astype(int), 0, q.shape[1] - 1); jj = np.clip((j + (e * math.cos(a) - f * math.sin(a)) / PX).round().astype(int), 0, q.shape[0] - 1)
    if occ[jj, ii].mean() > .08: continue
    occ[jj, ii] = 1; out.append([round(AREA[0] + (i + .5) * PX, 2), round(AREA[1] + (j + .5) * PX, 2), round(a, 3), round(float(best[j, i]), 2)])
json.dump(out, open(f'{FONTI}/viste_{anno}.json', 'w')); print(anno, len(out))
