# Raddrizza l'avantreno di una moto fotografata col manubrio girato: trova il piano della ruota, ruota forcella/manubrio attorno all'asse di sterzo e specchia il manubrio dal lato buono.
# uso: python3 sterzo.py ingresso_m.npz uscita_m.npz
import sys, numpy as np
q = np.load(sys.argv[1]); P, F = q['P'].astype(float), q['F']; x, y, z = P.T.copy()
d = np.array([0, 1, -.50]); d /= np.linalg.norm(d); o = np.array([0, .95, .205])
def giro(P, t):
    k = P - o; c, s = np.cos(t), np.sin(t); return o + k * c + np.cross(np.broadcast_to(d, k.shape), k) * s + np.outer(k @ d, d) * (1 - c)
r = np.hypot(z - .6225, y - .31); w = P[(r > .19) & (r < .29) & (z > .38) & (y < .55)]; c = w.mean(0); n = np.linalg.svd(w - c, full_matrices=False)[2][2]; n *= np.sign(n[0]); W0 = np.flatnonzero((r > .19) & (r < .29) & (z > .38) & (y < .55)); W0 = W0[abs((P[W0] - c) @ n) < .045]
B = min(np.linspace(-.7, .7, 281), key=lambda t: abs(giro(n[None] + o, t)[0] - o)[2]); 
g = (y > .895) | ((z > .335) & (y < .70)) | ((z > .262) & (y > .825) & (abs(x) < .10)) | ((z > .39 - (y - .70) * .8) & (y < .83))
print('normale', n.round(3), 'giro', round(np.degrees(B), 1), 'punti', g.sum())
P[g] = giro(P[g], B); m = (giro(n[None] + o, B)[0] - o); c = P[W0].mean(0); k = np.where(g, np.clip((.80 - P[:, 1]) / (.80 - c[1]), 0, 1.6), 0); P[:, 0] -= c[0] * k; P[:, 2] += (.6225 - c[2]) * np.minimum(k, 1.1); P[:, 1] += (.279 - c[1]) * np.minimum(k, 1); x = P[:, 0]; w = P[W0]; print('normale poi', (giro(n[None] + o, B)[0] - o).round(3)); print('ruota', w.mean(0).round(3), 'x', np.percentile(w[:, 0], [2, 98]).round(3))
# manubrio: si tiene il lato con lo specchio e si riflette
C = P[F].mean(1); su = C[:, 1] > .955; F1 = F[~(su & (C[:, 0] < 0))]; F2 = F[su & (C[:, 0] >= 0)]; Q = P.copy(); Q[:, 0] *= -1
F = np.concatenate([F1, F2[:, ::-1] + len(P)]); P = np.concatenate([P, Q]); np.savez(sys.argv[2], P=P.astype(np.float32), F=F)
