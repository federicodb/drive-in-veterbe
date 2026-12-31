"""Dalla forma raddrizzata (raddrizza.py) a una scocca pulita: corregge la prospettiva della foto, chiude i finestrini aperti, tiene il lato fotografato e lo specchia, liscia i bozzi.
Ne esce una pelle sola e chiusa, su cui Blender ritaglia vetri, fanali e giunti (tools/blender/nuove.py). Le correzioni stanno in misure.json sotto «pelle».
  ruote: [z davanti, y, raggio, z dietro, y, raggio] letti sulla tavola    vetri: [poligono (z,y) …] visti di fianco    fronte: [z0, z1, y0, y1] dove il parabrezza va chiuso
uso: python pelle.py <cartella forme> nome …   → <nome>_p.npz e <nome>_p.jpg"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D = sys.argv[1]; MIS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'misure.json'))); h = .0115
def superficie(f):                                   # reti di superficie: un vertice per cella attraversata, un quadrato per spigolo che cambia segno
    s = f > 0; n = np.array(f.shape) - 1; som = np.zeros((*n, 3), np.float32); con = np.zeros(n, np.int16); sl = lambda a, o: tuple(slice(o[i], f.shape[i] - 1 + o[i]) for i in range(3))
    for ax in range(3):
        for o1 in (0, 1):
            for o2 in (0, 1):
                a = np.insert([o1, o2], ax, 0); b = a.copy(); b[ax] = 1; A, B = f[sl(0, a)], f[sl(0, b)]; g = (A > 0) != (B > 0); t = A[g] / (A[g] - B[g]); v = np.tile(a.astype(np.float32), (len(t), 1)); v[:, ax] = t; som[g] += v; con[g] += 1
    vivo = con > 0; idx = np.full(n, -1); idx[vivo] = np.arange(vivo.sum()); V = som[vivo] / con[vivo][:, None] + np.argwhere(vivo); Q = []
    for ax in range(3):
        u, w = (ax + 1) % 3, (ax + 2) % 3; A, B = (s[tuple(slice(o, f.shape[i] - 1 + o) if i == ax else slice(1, f.shape[i] - 1) for i in range(3))] for o in (0, 1)); e = np.argwhere(A != B); e[:, u] += 1; e[:, w] += 1; q = []
        for du, dw in ((1, 1), (0, 1), (0, 0), (1, 0)): c = e.copy(); c[:, u] -= du; c[:, w] -= dw; q.append(idx[tuple(c.T)])
        q = np.stack(q, 1); inv = ~s[tuple(e.T)]; q[inv] = q[inv][:, ::-1]; Q.append(q)
    Q = np.concatenate(Q); return V, np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
def dentro(z, y, P):
    g = np.zeros(z.shape, bool)
    for i in range(len(P)): (a, b), (c, d) = P[i - 1], P[i]; g ^= ((b > y) != (d > y)) & (z < (c - a) * (y - b) / ((d - b) or 1e-9) + a)
    return g
def passo(P, F, S):
    q = S.get('pelle', {}); L, W, H, R = (S[k] for k in 'LWHR')
    if 'ruote' in q:
        zA, yA, rA, zP, yP, rP = q['ruote']; t = (P[:, 2] - zP) / (zA - zP); sA, sP = R / rA, R / rP; t_ = np.clip(t, -.5, 1.5); s = sP + (sA - sP) * t_; terra = (yP - rP) + ((yA - rA) - (yP - rP)) * t; k = q.get('quanto', 1); s = 1 + (s - 1) * k
        P = np.c_[P[:, 0] * s, (P[:, 1] - terra) * s, S['wr'] + (S['wf'] - S['wr']) * t]; m = np.abs(P[:, 0]) < .5; P[:, 1] *= H / np.percentile(P[m & (np.abs(P[:, 2]) < L * .3), 1], 99.6); w = P[(P[:, 1] > .35) & (P[:, 1] < .7) & (np.abs(P[:, 2]) < L * .36) & (P[:, 0] > 0), 0]; P[:, 0] *= W / 2 / np.percentile(w, 99.5)
        a, b = P[:, 2].min(), P[:, 2].max(); f, d = S['wf'], S['wr']; P[:, 2] = np.where(P[:, 2] > f, f + (P[:, 2] - f) * (L / 2 - f) / (b - f), np.where(P[:, 2] < d, d + (P[:, 2] - d) * (-L / 2 - d) / (a - d), P[:, 2]))
    for x0, x1, y0, y1, z0, z1 in q.get('via', []): c = P[F].mean(1); a = np.abs(c[:, 0]); F = F[~((a > x0) & (a < x1) & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] > z0) & (c[:, 2] < z1))]      # specchi, portapacchi: si rifanno in Blender
    T = P[F]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); g = np.random.default_rng(0); n = 5000000; k = g.choice(len(F), n, p=ar / ar.sum()); r, s = np.sqrt(g.random(n)), g.random(n); Q = (T[k] * np.c_[1 - r, r * (1 - s), r * s][:, :, None]).sum(1); Q = Q[Q[:, 0] > -.02]
    lo = np.array([-W / 2 - .25, -.10, -L / 2 - .15]); N = np.ceil((np.array([W / 2 + .25, H + .15, L / 2 + .15]) - lo) / h).astype(int); N[0] += N[0] % 2 == 0; c = N[0] // 2; I = np.round((Q - [0, *lo[1:]]) / h).astype(int); I[:, 0] += c; I = I[((I >= 0) & (I < N)).all(1)]; O = np.zeros(N, bool); O[tuple(I.T)] = 1; O[2 * c - I[:, 0], I[:, 1], I[:, 2]] = 1
    y, z = lo[1] + h * np.arange(N[1]), lo[2] + h * np.arange(N[2]); Y, Z = np.meshgrid(y, z, indexing='ij'); M = np.zeros(N, bool)
    for v in q.get('vetri', []): M |= dentro(Z, Y, v)[None]
    if 'fronte' in q: z0, z1, y0, y1 = q['fronte']; M |= ((Z > z0) & (Z < z1) & (Y > y0) & (Y < y1))[None]
    if 'dietro' in q: z0, z1, y0, y1 = q['dietro']; M |= ((Z > z0) & (Z < z1) & (Y > y0) & (Y < y1))[None]
    M |= (Y < .30)[None]                                  # fondo: chiuso e basta
    # fuori è solo dove arriva, da fuori, una palla: piccola ovunque (sigilla le fessure), grande davanti ai vetri (chiude i finestrini)
    def riempi(r): e = int(r / h) + 3; X = np.pad(O, e); libero = nd.distance_transform_edt(~X) > r / h; l, _ = nd.label(libero); return ~(nd.distance_transform_edt(l != l[0, -1, 0]) <= r / h)[e:-e, e:-e, e:-e]
    O = riempi(q.get('fessure', .055)) | (riempi(q.get('chiudi', .30)) & M)
    l, _ = nd.label(~nd.binary_dilation(O)); solido = l != l[0, -1, 0]; solido = nd.binary_erosion(solido); l, n = nd.label(solido); solido = l == 1 + np.argmax(np.bincount(l.ravel())[1:])
    solido = nd.binary_opening(solido, iterations=q.get('apri', 3))      # via antenne, specchi e lamelle: si rifanno puliti
    l, n = nd.label(solido); solido = l == 1 + np.argmax(np.bincount(l.ravel())[1:]); f = nd.gaussian_filter(np.clip(nd.distance_transform_edt(solido) - nd.distance_transform_edt(~solido), -6, 6).astype(np.float32), q.get('liscia', 1.7)); f = (f + f[::-1]) / 2
    V, G = superficie(f); V = V * h + [-c * h, lo[1], lo[2]]; w = np.abs(V[(V[:, 1] > .35) & (V[:, 1] < .9), 0]).max() * 2
    if abs(w / W - 1) > .06: V[:, 0] *= W / w                    # dentro ai vetri aperti si vedono i sedili: la larghezza si misura sulla pelle finita
    return V.astype(np.float32), G.astype(np.int32)
for nm in sys.argv[2:]:
    Z = np.load(f'{D}/{nm}_m.npz'); S = MIS[nm]; V, G = passo(Z['P'].astype(float), Z['F'], S); np.savez_compressed(f'{D}/{nm}_p.npz', P=V, F=G); L, W, H = S['L'], S['W'], S['H']
    T = V[G]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); a = np.linalg.norm(n, axis=1); n /= a[:, None] + 1e-12; s = np.sign((n * (T.mean(1) - V.mean(0))).sum()); n *= s; C = T.mean(1); k = 330; I = Image.new('RGB', (round((L + .3) * k) + 2 * round((W + .5) * k), round((H + .2) * k)), 'white'); d = ImageDraw.Draw(I); X0 = 0
    for u, dp, lu, o, w in ((2, C[:, 0], n[:, 0], L / 2 + .15, L + .3), (0, C[:, 2], n[:, 2], W / 2 + .25, W + .5), (0, -C[:, 2], -n[:, 2], W / 2 + .25, W + .5)):
        w_, h_ = round(w * k), round((H + .2) * k); B = np.full((h_, w_), 255, np.uint8); f = lu > 0; q = np.argsort(dp[f]); px, py = ((C[f][:, u] + o) * k)[q], ((H + .1 - C[f][:, 1]) * k)[q]; sh = np.clip(70 + 90 * lu[f] + 90 * n[f][:, 1], 10, 250)[q].astype(np.uint8)
        for i in range(-2, 3):
            for j in range(-2, 3): B[np.clip(py + i, 0, h_ - 1).astype(int), np.clip(px + j, 0, w_ - 1).astype(int)] = sh
        I.paste(Image.fromarray(B).convert('RGB'), (X0, 0))
        for t in np.arange(-3, 3.01, .1):
            x = X0 + (t + o) * k
            if X0 < x < X0 + w_: m = abs(t * 2 - round(t * 2)) < 1e-6; d.line([(x, 0), (x, h_)], fill=(255, 0, 0) if m else (120, 140, 200)); d.text((x + 1, 0), f'{t:.1f}', fill=(200, 0, 0))
        for t in np.arange(0, H + .1, .1): yy = (H + .1 - t) * k; d.line([(X0, yy), (X0 + w_, yy)], fill=(255, 0, 0) if abs(t * 2 - round(t * 2)) < 1e-6 else (120, 140, 200)); d.text((X0 + 1, yy - 10), f'{t:.1f}', fill=(200, 0, 0))
        X0 += w_
    I.save(f'{D}/{nm}_p.jpg', quality=88); print(nm, len(G), (V.max(0) - V.min(0)).round(3), flush=True)
