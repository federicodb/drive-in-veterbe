"""Posizione esatta di chi ha scattato, dagli spigoli noti della carta. Serve a misurare quote e luci delle aperture; i pixel delle immagini non si riusano.
P: foto -> [(px, py|None, x, y, z)]; una o più foto dallo stesso punto. Rende camera e funzione misura(foto, px, py, a, b) -> (s lungo il fronte a→b, quota)."""
import numpy as np
from scipy.optimize import least_squares
def risolvi(P, dim=(1400, 731), eye=None, f0=700, x0=None, f_uguale=True, cx=None, giri=160):
    F = list(P); n = len(F); W, H = dim; cx = W / 2 if cx is None else cx; cy = H / 2
    def smonta(p): return p[:3], [(p[3 + 2 * i], p[4 + 2 * i]) for i in range(n)], (np.full(n, p[3 + 2 * n]) if f_uguale else p[3 + 2 * n:])
    def proietta(C, yp, f, X):
        d = np.array(X) - C; yaw, pit = yp; r = np.array([np.cos(yaw), 0, np.sin(yaw)]); h = np.array([np.sin(yaw), 0, -np.cos(yaw)]); fw = h * np.cos(pit) + np.array([0, np.sin(pit), 0]); up = -h * np.sin(pit) + np.array([0, np.cos(pit), 0])
        z = d @ fw; return cx + f * (d @ r) / z, cy - f * (d @ up) / z, z
    def res(p):
        C, Y, f = smonta(p); o = []
        for i, k in enumerate(F):
            for q in P[k]:
                u, v, z = proietta(C, Y[i], f[i], q[2:5]); o.append((u - q[0]) if z > .3 else 1e3 + abs(z) * 50)
                if q[1] is not None: o.append((v - q[1]) if z > .3 else 1e3)
        if eye is not None: o.append((C[1] - eye) * 40)
        return np.array(o)
    best = None; c = np.array(x0, float); rng = np.random.default_rng(1)
    for t in range(giri):
        p = [c[0] + rng.normal(0, 8), c[1], c[2] + rng.normal(0, 8)]
        for k in F: m = np.mean([q[2:5] for q in P[k]], 0); p += [np.arctan2(m[0] - p[0], -(m[2] - p[2])) + rng.normal(0, .15), .1]
        p += [f0 * np.exp(rng.normal(0, .25))] * (1 if f_uguale else n)
        try: r = least_squares(res, p, loss='soft_l1', f_scale=6, max_nfev=300)
        except Exception: continue
        if best is None or r.cost < best.cost: best = r
    C, Y, f = smonta(best.x)
    def misura(k, px, py, a, b):
        i = F.index(k); yaw, pit = Y[i]; r = np.array([np.cos(yaw), 0, np.sin(yaw)]); h = np.array([np.sin(yaw), 0, -np.cos(yaw)]); fw = h * np.cos(pit) + np.array([0, np.sin(pit), 0]); up = -h * np.sin(pit) + np.array([0, np.cos(pit), 0])
        d = fw + r * (px - cx) / f[i] + up * (cy - py) / f[i]; a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); nn = np.array([u[1], -u[0]]); t = ((a - C[[0, 2]]) @ nn) / (d[[0, 2]] @ nn); X = C + d * t; return float((X[[0, 2]] - a) @ u), float(X[1])
    return dict(C=C, Y=Y, f=f, costo=best.cost, res=np.round(best.fun, 1), misura=misura)
