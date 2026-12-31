"""Dalla forma di TripoSG alla scocca in misura: toglie i pezzi staccati, trova il piano di simmetria, mette in piano e in scala vera, ritrova da dove era scattata la foto e tiene il lato fotografato, specchiato.
Esce una tavola quotata (fianco, muso, coda) su cui leggere vetri, fari e giunti: la fotografia ci è proiettata sopra solo per misurare, nel gioco non entra.
uso: python raddrizza.py <cartella forme> <cartella ritagli> nome …   → <cartella forme>/<nome>_m.npz e <nome>_t.jpg"""
import sys, os, json, glob, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd, optimize as op
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
D, FO = sys.argv[1:3]; MIS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'misure.json')))
def campioni(P, F, n=2600000):                       # punti sparsi in proporzione all'area, con la faccia d'origine
    T = P[F]; a = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); g = np.random.default_rng(0); k = g.choice(len(F), n, p=a / a.sum()); r, s = np.sqrt(g.random(n)), g.random(n); w = np.c_[1 - r, r * (1 - s), r * s]; return (T[k] * w[:, :, None]).sum(1), k
def norm(P, F): T = P[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def simmetria(Q):
    rng = np.random.default_rng(1); q = Q[rng.choice(len(Q), 5000, replace=False)][:, [0, 2]]; y = Q[rng.choice(len(Q), 5000, replace=False)]; A = Q[rng.choice(len(Q), 60000)]
    t = cKDTree(A); B = A[:5000]
    def c(p):
        a, d = p; n = np.array([np.cos(a), 0, np.sin(a)]); R = B - 2 * ((B @ n) - d)[:, None] * n; e = np.sort(t.query(R, distance_upper_bound=.2)[0]); e[~np.isfinite(e)] = .2; return e[:int(len(e) * .75)].mean()
    b = min((op.minimize(c, [a, d], method='Nelder-Mead', options=dict(xatol=1e-4, fatol=1e-6, initial_simplex=[[a, d], [a + .04, d], [a, d + .02]])) for a in (-.08, 0, .08) for d in (-.02, .02)), key=lambda r: r.fun); return b.x, b.fun
def proietta(P, p):
    az, el, ro, dist = p; ca, sa, ce, se, cr, sr = np.cos(az), np.sin(az), np.cos(el), np.sin(el), np.cos(ro), np.sin(ro)
    x, y, z = P[:, 0] * ca - P[:, 2] * sa, P[:, 1], P[:, 0] * sa + P[:, 2] * ca; y, z = y * ce - z * se, y * se + z * ce; x, y = x * cr - y * sr, x * sr + y * cr; k = dist / (dist - z); return x * k, -y * k, z
def posa(P, mask, N=160):
    y, x = np.where(mask); bb = (x.min(), x.max() + 1, y.min(), y.max() + 1); s = (N - 8) / max(bb[1] - bb[0], bb[3] - bb[2]); M = np.zeros((N, N), bool); m = np.asarray(Image.fromarray(mask[bb[2]:bb[3], bb[0]:bb[1]]).resize((round((bb[1] - bb[0]) * s), round((bb[3] - bb[2]) * s)))); M[4:4 + m.shape[0], 4:4 + m.shape[1]] = m; q = P[::max(1, len(P) // 60000)]
    def adatta(u, v): w, h = np.ptp(u), np.ptp(v); k = ((bb[1] - bb[0]) / w + (bb[3] - bb[2]) / h) / 2 * s; return k, (bb[1] - bb[0]) * s / 2 + 4 - k * (u.min() + u.max()) / 2, (bb[3] - bb[2]) * s / 2 + 4 - k * (v.min() + v.max()) / 2
    def c(p):
        if not 1.2 < p[3] < 9 or abs(p[1]) > .9: return 1
        u, v, _ = proietta(q, p); k, a, b = adatta(u, v); I = np.zeros((N, N), bool); i, j = np.clip((v * k + b).astype(int), 0, N - 1), np.clip((u * k + a).astype(int), 0, N - 1); I[i, j] = 1; I = nd.binary_closing(I, iterations=2); return 1 - (I & M).sum() / (I | M).sum()
    G = sorted((c((a, e, 0, d)), a, e, d) for a in np.radians(np.arange(-85, 86, 10)) for e in (.05, .2, .4) for d in (2., 4.))[:4]; r = min((op.minimize(c, (a, e, 0, d), method='Nelder-Mead', options=dict(maxiter=260, initial_simplex=[(a, e, 0, d), (a + .15, e, 0, d), (a, e + .1, 0, d), (a, e, .05, d), (a, e, 0, d * 1.4)])) for _, a, e, d in G), key=lambda r: r.fun)
    u, v, _ = proietta(q, r.x); k, a, b = adatta(u, v); return r.x, 1 - r.fun, (k / s, bb[0] + (a - 4) / s, bb[2] + (b - 4) / s)
def zbuf(i, j, z, c, H, W):
    o = np.argsort(z); I = np.full((H, W, 3), 235, np.uint8); g = (i >= 0) & (i < H) & (j >= 0) & (j < W); o = o[g[o]]; I[i[o], j[o]] = c[o]; B = np.full((H, W), -9e9); B[i[o], j[o]] = z[o]; return I, B
def tavola(nm, Q, Nn, C, vis, S):
    k = 330; L, H, W = S['L'], S['H'], S['W']; w1, w2, h = round((L + .3) * k), round((W + .5) * k), round((H + .2) * k); T = Image.new('RGB', (w1 + w2, h * 2), 'white'); d = ImageDraw.Draw(T); sh = lambda n: np.clip(120 + 110 * (n @ np.array([.35, .8, .5])) , 20, 250)
    # fianco: muso a destra; muso visto da davanti: x a destra
    V = [((Q[:, 2] + L / 2 + .15), Q[:, 0], Nn[:, 0] > .05, w1, 0, 0, 'z', L / 2 + .15), ((Q[:, 0] + W / 2 + .25), Q[:, 2], Nn[:, 2] > .02, w2, w1, 0, 'x', W / 2 + .25), ((Q[:, 0] + W / 2 + .25), -Q[:, 2], Nn[:, 2] < -.02, w2, w1, h, 'x coda', W / 2 + .25)]
    for a, z, f, w, X, Y, n, o0 in V + [(V[0][0], V[0][1], V[0][2], w1, 0, h, 'z', L / 2 + .15)]:
        foto = Y == 0; c = np.where(vis[:, None], C, 190).astype(np.uint8) if foto else np.repeat(np.clip(125 + 150 * (Nn[:, 1] * .75 + .35 * Nn[:, 2 if n == 'z' else 0]), 10, 250)[:, None], 3, 1).astype(np.uint8)
        I, _ = zbuf(((H + .1 - Q[:, 1][f]) * k).astype(int), (a[f] * k).astype(int), z[f], c[f], h, w); T.paste(Image.fromarray(I), (X, Y))
        for t in np.arange(-3, 3.01, .1):
            x = X + (t + o0) * k; 
            if X < x < X + w: m = abs(t * 2 - round(t * 2)) < 1e-6; d.line([(x, Y), (x, Y + h)], fill=(255, 0, 0) if m else (150, 150, 170), width=1); (m or abs(t*10-round(t*10))<1e-6 and round(t*10)%2==0) and d.text((x + 1, Y), f'{t:.1f}', fill=(200, 0, 0))
        for t in np.arange(0, H + .1, .1):
            y = Y + (H + .1 - t) * k; m = abs(t * 2 - round(t * 2)) < 1e-6; d.line([(X, y), (X + w, y)], fill=(255, 0, 0) if m else (150, 150, 170), width=1); d.text((X + 1, y - 10), f'{t:.1f}', fill=(200, 0, 0))
    T.save(f'{D}/{nm}_t.jpg', quality=88)
for nm in sys.argv[3:]:
    Z = np.load(f'{D}/{nm}_0.npz'); P, F = Z['P'].astype(float), Z['F']; S = dict(MIS[nm]); P = P[:, [2, 1, 0]] * [S['svolta'], 1, -S['svolta']] if S.get('svolta') else P; L, W, H, R = S['L'], S['W'], S['H'], S['R']
    n, l = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(P),) * 2), directed=False); T = P[F]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); A = np.bincount(l[F[:, 0]], ar, n); g = A > A.max() * S.get('briciole', .004); F = F[g[l[F[:, 0]]]]
    Q, KF = campioni(P, F); (a, d0), es = simmetria(Q)
    ri = glob.glob(f'{FO}/**/{nm}_ritaglio.jpg', recursive=True)      # senza ritaglio si va a occhio sulla sola forma: tavola grigia, lato buono da misure.json
    if ri: im = np.asarray(Image.open(glob.glob(f'{FO}/**/{nm}_ritaglio.jpg', recursive=True)[0]).convert('RGB')); mk = nd.binary_fill_holes(nd.binary_opening((im.min(2) < 238), iterations=2)); lb, _ = nd.label(mk); mk = lb == 1 + np.argmax(np.bincount(lb.ravel())[1:]); c0 = (Q.max(0) + Q.min(0)) / 2; p, iou, (k, sx, sy) = posa(Q - c0, mk)
    # colori dalla foto, solo dove si vede
    N1 = norm(P, F); N4 = N1[KF]
    if not ri: p, iou, C, vis = np.zeros(4), 0, np.zeros((len(Q), 3), np.uint8), np.zeros(len(Q), bool); S.setdefault('lato', 1)
    else: u, v, z = proietta(Q - c0, p); X, Y = (u * k + sx), (v * k + sy); i, j = np.clip(Y.astype(int), 0, im.shape[0] - 1), np.clip(X.astype(int), 0, im.shape[1] - 1); C = im[i, j]; q = 4; B = np.full((im.shape[0] // q + 1, im.shape[1] // q + 1), -9e9); np.maximum.at(B, (i // q, j // q), z); vis = z > nd.maximum_filter(B, 3)[i // q, j // q] - .03
    if S.get('gira'): P[:, [0, 2]] *= -1; Q[:, [0, 2]] *= -1; N4[:, [0, 2]] *= -1; d0 = -d0      # foto da dietro: il muso va in avanti
    # raddrizza: normale del piano di simmetria → x
    def R1(V): x, z = V[:, 0], V[:, 2]; return np.c_[x * np.cos(a) + z * np.sin(a), V[:, 1], -x * np.sin(a) + z * np.cos(a)]
    P, Q, N4 = R1(P), R1(Q), R1(N4); P[:, 0] -= d0; Q[:, 0] -= d0; lato = 1 if S.get('lato') is None and np.sin(-p[0]) > 0 else -1; lato = S.get('lato', lato)
    if lato < 0: P[:, 0] *= -1; Q[:, 0] *= -1; N4[:, 0] *= -1; F = F[:, ::-1]
    e = np.percentile(Q[:, 2], [.02, 99.98]); kz = L / (e[1] - e[0]); P[:, 2] = (P[:, 2] - e.mean()) * kz; Q[:, 2] = (Q[:, 2] - e.mean()) * kz
    # assetto: i due punti più bassi, davanti e dietro, stanno a terra
    b = [np.percentile(Q[(Q[:, 0] > 0) & (np.abs(Q[:, 2] - zz) < R)][:, 1], .15) for zz in (S['wf'], S['wr'])]; m = (b[0] - b[1]) / (S['wf'] - S['wr']); q0 = b[0] - m * S['wf']
    for V in (P, Q): V[:, 1] -= m * V[:, 2] + q0
    ky = H / np.percentile(Q[(np.abs(Q[:, 0]) < .12 * W / kz * 1) & (np.abs(Q[:, 2]) < L * .3)][:, 1], 99.2); fas = Q[(Q[:, 1] * ky > .35) & (Q[:, 1] * ky < S.get('cint', .85)) & (Q[:, 0] > 0) & (np.abs(Q[:, 2]) < L * .36)]; kx = W / 2 / np.percentile(fas[:, 0], 99.5)
    for V in (P, Q): V[:, 1] *= ky; V[:, 0] *= kx
    N4 = N4 / [kx, ky, kz]; N4 /= np.linalg.norm(N4, axis=1, keepdims=True); bs = Q[(Q[:, 1] < .035) & (Q[:, 0] > .3)]; w = [float(np.median(bs[bs[:, 2] * s > .4][:, 2])) if (bs[:, 2] * s > .4).any() else None for s in (1, -1)]
    print(nm, 'simmetria', round(es, 4), 'gradi', round(np.degrees(a), 1), 'posa', np.degrees(p[:3]).round(0), round(p[3], 1), 'IoU', round(iou, 3), 'lato', lato, 'scale', *(np.array([kx, ky]) / kz).round(3), 'ruote', *[w_ and round(w_, 2) for w_ in w], 'vere', S['wf'], S['wr'], flush=True)
    np.savez_compressed(f'{D}/{nm}_m.npz', P=P.astype(np.float32), F=F.astype(np.int32)); tavola(nm, Q, N4, C, vis, S)
