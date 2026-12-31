"""Dalla forma di TripoSG (forme.py) a uno scooter dritto e in misura: piano di simmetria, manubrio compreso, ruote a terra, lunghezza vera. Esce <nome>_m.npz e una tavola quotata su cui leggere le zone dei materiali.
uso: due_ruote.py <cartella> <forma> <nome> <passo in m> <raggio ant> <raggio post> <verso +1|-1> [zA yA rA zP yP rP xA xP]
gli ultimi otto, letti sulla prima tavola, correggono i centri ruota e la prospettiva della foto (la parte lontana esce più piccola): la scala cresce in proporzione fra le due ruote"""
import os, sys, numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
from scipy import optimize as op
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
D, FO, NM, PASSO, RA, RP, VERSO = sys.argv[1], sys.argv[2], sys.argv[3], *map(float, sys.argv[4:8])
Z = np.load(f'{D}/{FO}.npz'); P, F = Z['P'].astype(float), Z['F']
n, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(P),) * 2), directed=False); c = np.bincount(l[F[:, 0]], minlength=n); F = F[c[l[F[:, 0]]] > len(F) * .004]
u = np.unique(F); m = np.zeros(len(P), int); m[u] = np.arange(len(u)); P, F = P[u], m[F]
rng = np.random.default_rng(1); y0, y1 = P[:, 1].min(), P[:, 1].max(); q = P[P[:, 1] < y0 + (y1 - y0) * .72]; A = q[rng.choice(len(q), min(len(q), 60000), replace=False)]; B = A[:4000]; t = cKDTree(A)
w, v = np.linalg.eigh(np.cov(A[:, [0, 2]].T)); a0 = np.arctan2(v[1, 0], v[0, 0])
def costo(p): N = np.array([np.cos(p[0]), 0, np.sin(p[0])]); R = B - 2 * (B @ N - p[1])[:, None] * N; e = np.sort(t.query(R, distance_upper_bound=.1)[0]); e[~np.isfinite(e)] = .1; return e[:int(len(e) * .8)].mean()
r = min((op.minimize(costo, [a0 + d, A.mean(0) @ [np.cos(a0 + d), 0, np.sin(a0 + d)]], method='Nelder-Mead', options=dict(xatol=1e-4, fatol=1e-6)) for d in (-.12, -.05, 0, .05, .12)), key=lambda r: r.fun); a, d = r.x
P = np.c_[P[:, 0] * np.cos(a) + P[:, 2] * np.sin(a) - d, P[:, 1], -P[:, 0] * np.sin(a) + P[:, 2] * np.cos(a)]
if VERSO < 0: P[:, [0, 2]] *= -1
# ruote: cerchi adattati ai punti più esterni davanti e dietro
def cerchio(fr):
    z0, z1 = P[:, 2].min(), P[:, 2].max(); L = z1 - z0; h = P[:, 1].max() - P[:, 1].min(); c0 = [z1 - .16 * L if fr else z0 + .17 * L, P[:, 1].min() + .15 * L, .15 * L]; g = P[(np.abs(P[:, 0]) < .03 * L)]
    for k in range(40):
        e = np.hypot(g[:, 2] - c0[0], g[:, 1] - c0[1]); an = np.arctan2(g[:, 1] - c0[1], (g[:, 2] - c0[0]) * (1 if fr else -1)); s = (np.abs(e - c0[2]) < .022 * L) & (an < .45) & (an > -2.2)
        q = g[s]; M = np.c_[2 * q[:, 2], 2 * q[:, 1], np.ones(len(q))]; x = np.linalg.lstsq(M, q[:, 2] ** 2 + q[:, 1] ** 2, rcond=None)[0]; c0 = [x[0], x[1], np.sqrt(x[2] + x[0] ** 2 + x[1] ** 2)]
    return c0
def cerchio_r(fr):      # ruote a raggi sottili: si provano terne di punti del battistrada e vince il cerchio esterno più toccato
    z0, z1 = P[:, 2].min(), P[:, 2].max(); L = z1 - z0; b = P[:, 1].min(); s = (P[:, 2] > z1 - .40 * L) if fr else (P[:, 2] < z0 + .42 * L); g = P[s & (P[:, 1] < b + .36 * L)][:, [2, 1]]; k = np.round(np.degrees(np.arctan2(g[:, 1] - b - .15 * L, g[:, 0] - (z1 - .17 * L if fr else z0 + .18 * L)))).astype(int); e = np.hypot(g[:, 1] - b - .15 * L, g[:, 0] - (z1 - .17 * L if fr else z0 + .18 * L)); m = []
    for q in range(-180, 181): i = np.where(k == q)[0]; m += list(i[np.argsort(-e[i])[:12]])
    g = g[m]; best = (0, None); r_ = np.random.default_rng(2)
    for _ in range(30000):
        t = g[r_.choice(len(g), 3, replace=False)]; M = np.c_[2 * t, np.ones(3)]
        if abs(np.linalg.det(M)) < 1e-6: continue
        x = np.linalg.solve(M, (t ** 2).sum(1)); R = np.sqrt(max(0, x[2] + x[0] ** 2 + x[1] ** 2))
        if not .115 * L < R < .185 * L or x[1] - R < b - .03 * L: continue
        n = (np.abs(np.hypot(g[:, 0] - x[0], g[:, 1] - x[1]) - R) < .004 * L).sum()
        if n > best[0]: best = (n, (x[0], x[1], R))
    return best[1]
if os.environ.get('RAGGI'): cerchio = cerchio_r
fa, fp = cerchio(1), cerchio(0); k = PASSO / np.hypot(fa[0] - fp[0], fa[1] - fp[1]); print('simmetria', round(r.fun, 4), 'gradi', round(np.degrees(a), 1), 'scala', round(k, 3), 'raggi trovati', round(fa[2] * k, 3), round(fp[2] * k, 3))
an = np.arctan2((fa[1] - fp[1]) * k - (RA - RP), PASSO); cs, sn = np.cos(an), np.sin(an); y, z = (P[:, 1] - fp[1]) * k, (P[:, 2] - fp[0]) * k; P = np.c_[P[:, 0] * k, y * cs - z * sn + RP, y * sn + z * cs - PASSO / 2]
if len(sys.argv) > 8:
    zA, yA, rA, zP, yP, rP, xA, xP = map(float, sys.argv[8:16]); t = (P[:, 2] - zP) / (zA - zP); sA, sP = RA / rA, RP / rP; s_ = sP + (sA - sP) * np.clip(t, -.35, 1.35); terra = (yP - rP) + ((yA - rA) - (yP - rP)) * t
    zz = (sP * t + (sA - sP) * t * t / 2) / ((sA + sP) / 2); P = np.c_[(P[:, 0] - xP - (xA - xP) * t) * s_, (P[:, 1] - terra) * s_, (zz - .5) * PASSO]; print('scala davanti', round(sA, 3), 'dietro', round(sP, 3), 'lungo z', round(PASSO / abs(zA - zP), 3))
print('misure', (P.max(0) - P.min(0)).round(3), 'min', P.min(0).round(3), 'max', P.max(0).round(3), 'tri', len(F)); np.savez_compressed(f'{D}/{NM}_m.npz', P=P.astype(np.float32), F=F.astype(np.int32))
T = P[F]; N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ar = np.linalg.norm(N, axis=1); N /= ar[:, None] + 1e-12; i = rng.choice(len(F), 1500000, p=ar / ar.sum()); rr, s = np.sqrt(rng.random(len(i))), rng.random(len(i)); Q = (T[i] * np.c_[1 - rr, rr * (1 - s), rr * s][:, :, None]).sum(1); N = N[i]
kk = 430; W, H = int(2.4 * kk), int(1.6 * kk); I = Image.new('RGB', (W * 2, H * 2), 'white'); dr = ImageDraw.Draw(I)
for j, (h, vv, dp, lu, nome) in enumerate([(Q[:, 2], Q[:, 1], Q[:, 0], N[:, 0], 'fianco +x (z a destra)'), (Q[:, 2], Q[:, 1], -Q[:, 0], -N[:, 0], 'fianco -x (z a destra)'), (Q[:, 0], Q[:, 1], Q[:, 2], N[:, 2], 'muso (x a destra)'), (Q[:, 0] - .9 * 0, Q[:, 1], -Q[:, 2], -N[:, 2], 'coda (x a destra)')]):
    X, Y = (j % 2) * W, (j // 2) * H; px, py = ((h + 1.2) * kk).astype(int), ((1.5 - vv) * kk).astype(int); g = (px >= 0) & (px < W) & (py >= 0) & (py < H); o = np.argsort(dp[g]); im = np.full((H, W), 255, np.uint8); im[py[g][o], px[g][o]] = np.clip(60 + 100 * np.abs(lu) + 70 * N[:, 1], 10, 245)[g][o]; I.paste(Image.fromarray(im).convert('RGB'), (X, Y)); dr.text((X + 40, Y + 4), nome, fill='blue')
    for t_ in np.arange(-1.2, 1.21, .1): x = X + (t_ + 1.2) * kk; dr.line([(x, Y), (x, Y + H)], fill=(255, 90, 90) if abs(t_) < 1e-6 or abs(abs(t_) - .5) < 1e-6 or abs(abs(t_) - 1) < 1e-6 else (190, 190, 215)); dr.text((x + 1, Y + H - 12), f'{t_:.1f}', fill=(200, 0, 0))
    for t_ in np.arange(0, 1.5, .1): y = Y + (1.5 - t_) * kk; dr.line([(X, y), (X + W, y)], fill=(255, 90, 90) if abs(t_ - .5) < 1e-6 or abs(t_ - 1) < 1e-6 or t_ == 0 else (190, 190, 215)); dr.text((X + 1, y - 11), f'{t_:.1f}', fill=(200, 0, 0))
I.save(f'{D}/{NM}_t.png')
