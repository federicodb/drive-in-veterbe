"""Dopo raddrizza.py, prima di uscite.py: toglie dossi, buche e gradini dal suolo pubblico pavimentato. Ogni nodo resta alla quota del rilievo salvo che i vicini lo smentiscano:
piastra sottile (curvatura minima) su tutta la pavimentazione con pesi robusti, così la salita vera resta e il punto sbagliato no. Muri di sostegno, scalinate e ponti interrompono la piastra. Riscrive USCITA/viterbo-terreno.bin."""
import sys, pickle
import quote
from quote import *; from quote import _g, _h0
import scipy.sparse as sp
from scipy.sparse.linalg import cg, spsolve
from scipy.ndimage import distance_transform_edt
import gobbe
LUNGO = float(next((a[2:] for a in sys.argv if a.startswith('-l')), 7)); TOLL = float(next((a[2:] for a in sys.argv if a.startswith('-t')), .12))
D = gobbe.D; X, Z = np.meshgrid(_g['x'] + np.arange(nx) * PASSO, _g['z'] + np.arange(nz) * PASSO)
CACHE = f'{USCITA}/../piastra.pkl'; import os
if os.path.exists(CACHE) and os.path.getmtime(CACHE) > max(os.path.getmtime(f'{FONTI}/pianta.pkl'), 0): m, L, VM = pickle.load(open(CACHE, 'rb')); n = int(m.sum())
else:
    VIE = unary_union([l.buffer(2.5) for e, t, l, k, _ in D['PUBL'] if k != 'steps']); SC = unary_union(D['SCALE']).buffer(.6); PO = unary_union([poli(R) for r, R in strato('PONTE')]).buffer(1)
    A = unary_union([D['ROAD'], VIE] + D['MARC'] + D['PIAZ'] + D['PZ']).buffer(.6).difference(SC).difference(PO); shapely.prepare(A); m = shapely.contains_xy(A, X, Z)
    MURI_ = [LineString(a[:, :2]) for t, a in D['MU'] if t == 'S'] + [LineString(g.exterior.coords) for g in getattr(D['MURA'], 'geoms', [D['MURA']])]
    # una carreggiata non attraversa mai un muro di sostegno: dove la carta lo dice, attorno a quel punto il muro non interrompe la piastra
    _t = shapely.STRtree(MURI_); INC = unary_union([l.intersection(MURI_[i]) for e, t, l, k, _ in D['PUBL'] if k in gobbe.AUTO and t.get('bridge') in (None, 'no') and t.get('tunnel') in (None, 'no') for i in _t.query(l, predicate='intersects')]).buffer(5); shapely.prepare(INC)
    MURI_ = [q for q in (g.difference(INC) if g.intersects(INC) else g for g in MURI_) if not q.is_empty]; taglia = shapely.STRtree(MURI_)
    idx = -np.ones((nz, nx), int); idx[m] = np.arange(m.sum()); n = int(m.sum()); J, I = np.where(m); T = []
    for di, dj in ((1, 0), (0, 1), (1, 1), (1, -1)):
        a, b = (J - dj, I - di), (J + dj, I + di); ok = (I - 1 >= 0) & (I + 1 < nx) & (J - 1 >= 0) & (J + 1 < nz); ok[ok] = m[a[0][ok], a[1][ok]] & m[b[0][ok], b[1][ok]]; k = np.where(ok)[0]
        s = shapely.linestrings(np.stack([np.c_[X[a[0][k], a[1][k]], Z[a[0][k], a[1][k]]], np.c_[X[b[0][k], b[1][k]], Z[b[0][k], b[1][k]]]], 1)); rotti = np.zeros(len(k), bool); rotti[np.unique(taglia.query(s, predicate='intersects')[0])] = True; k = k[~rotti]
        T.append((k, idx[a[0][k], a[1][k]], idx[b[0][k], b[1][k]], 1. if di * dj == 0 else .5)); print('direzione', di, dj, len(k), 'interrotte', int(rotti.sum()))
    R = np.arange(sum(len(t[0]) for t in T)); v = np.concatenate([np.full(len(t[0]), t[3]) for t in T]); c0, ca, cb = (np.concatenate([t[i] for t in T]) for i in (0, 1, 2)); L = sp.csr_matrix((np.r_[-2 * v, v, v], (np.r_[R, R, R], np.r_[c0, ca, cb])), (len(R), n))
    _w = unary_union(MURI_).buffer(3.2); shapely.prepare(_w); VM = shapely.contains_xy(_w, X[m], Z[m]); pickle.dump((m, L, VM), open(CACHE, 'wb'))
z0 = h[m]
from scipy.spatial import cKDTree
C = list(gobbe.campioni()); pr = gobbe.misura(C); print('PRIMA', gobbe.riga(pr)); BR = cKDTree(np.array([r[2:4] for r in pr if r[4] > .3 or r[5] > .22])); asse = BR.query(np.c_[X[m], Z[m]])[0] < 3.5      # salti proprio sull'asse della via: lì un muro non può stare
L.sort_indices(); t3 = L.indices.reshape(-1, 3); salto = np.ptp(z0[t3], 1); tieni = ~((salto > 1.3) & VM[t3].any(1) & ~asse[t3].any(1)); L = L[np.where(tieni)[0]]; print('accanto ai muri, salti veri lasciati stare:', int((~tieni).sum()))      # il ciglio di un muro cade fra due nodi: lì il dislivello è vero
K = (LUNGO / PASSO) ** 4 / 8 * (L.T @ L); z = z0.copy(); w = np.ones(n); md = z0.mean()
import time; t0 = time.time()
for g in range(10):
    M = sp.diags(w) + K; z = md + cg(M, w * (z0 - md), z - md, rtol=1e-6, maxiter=3000, M=sp.diags(1 / M.diagonal()))[0]; e = z - z0; w = 1 / (1 + (e / TOLL) ** 2)
print('secondi', round(time.time() - t0), 'nodi', n, 'scarto mediano cm', (np.median(abs(e)) * 100).round(1), 'oltre 10 cm', int((abs(e) > .1).sum()), 'oltre 50 cm', int((abs(e) > .5).sum()), 'massimo', abs(e).max().round(2))
d, (jj, ii) = distance_transform_edt(~m, return_indices=True); f = (d > 0) & (d < 4) & (abs(h - h[jj, ii]) < .8); XY = np.c_[X[m], Z[m]]
FERMI = [(-375, 299, 34)]      # quote verificate a mano in terreno.py (Ponte del Duomo: la via sotto trascinava giù gli attacchi di 2,8 m e l'impalcato restava uno scalino)
q_ = np.min([np.clip((np.hypot(XY[:, 0] - a, XY[:, 1] - b) - r) / 10, 0, 1) for a, b, r in FERMI], axis=0)
for giro in range(6):      # dove il profilo della via peggiora la correzione si ritira, e resta il rilievo
    h1 = h.copy(); h1[m] = z0 + (z - z0) * q_; h1[f] += (h1 - h)[jj[f], ii[f]] * (1 - d[f] / 4); quote.h = h1; do = gobbe.misura(C); A_, B_ = (np.array([r[2:] for r in o]) for o in (pr, do))
    pg = (B_[:, 2] > np.maximum(A_[:, 2] + .08, .15)) | (B_[:, 3] > np.maximum(A_[:, 3] + .06, .2)) | (B_[:, 4] > np.maximum(A_[:, 4] + .1, .2)); T_ = T_ if giro else cKDTree(A_[:, :2]).query_ball_point(A_[:, :2], 10); gr = lambda o: np.maximum(o[:, 2] - .1, 0) / .2 + np.maximum(o[:, 3] - .15, 0) / .1 + np.maximum(o[:, 4] - .12, 0) / .3
    ga, gb = gr(A_), gr(B_); pg &= np.array([bool(p) and gb[T_[i]].sum() > .8 * ga[T_[i]].sum() for i, p in enumerate(pg)]); print('giro', giro, 'metri peggiorati', int(pg.sum()), gobbe.riga(do))
    if not pg.any() or giro == 5: break
    q_ = np.minimum(q_, np.clip((cKDTree(B_[pg, :2]).query(XY)[0] - 5 - 2 * giro) / 8, 0, 1))
if '-v' in sys.argv:      # dove si corregge di più, e se il DTM (5 m) è d'accordo
    from scipy.spatial import cKDTree
    DT = np.load(f'{FONTI}/dtm5.npy'); K_ = cKDTree(DT[:, :2]); k = np.where(abs(e) > .5)[0]; dd, i = K_.query(np.c_[X[m], Z[m]][k], k=4); q = 1 / (dd ** 2 + .05); g = (q * DT[i, 2]).sum(1) / q.sum(1); si = abs(z[k] - g) < abs(z0[k] - g); print('correzioni oltre 50 cm: più vicine al DTM', round(100 * si.mean()), '%, distanza media prima', abs(z0[k] - g).mean().round(2), 'dopo', abs(z[k] - g).mean().round(2))
    VA = {}; p30 = []
    for nn, a, c in C:
        if not a or len(c) < 40: continue
        s_ = [];
        for hh in (h, h1): quote.h = hh; s_.append(quote.H(c))
        p30.append(abs((s_[1][30:] - s_[1][:-30]) - (s_[0][30:] - s_[0][:-30])) / .3); j = int(abs(s_[1] - s_[0]).argmax()); VA[(nn, *c[j].round())] = float(s_[1][j] - s_[0][j])
    p30 = np.concatenate(p30); print('pendenza su 30 m: cambia in media di', p30.mean().round(2), 'punti, oltre 3 punti nel', (100 * (p30 > 3).mean()).round(2), '% delle vie')
    for kk, vv in sorted(VA.items(), key=lambda q: -abs(q[1]))[:25]: print('  ', kk[0], int(kk[1]), int(kk[2]), round(vv, 2))
    quote.h = h1; G = {}
    for r in gobbe.misura(C):
        q = max(r[4] / .3, r[5] / .22)
        if q > 1 and q > G.get((r[0], r[2] // 40, r[3] // 40), (0,))[0]: G[(r[0], r[2] // 40, r[3] // 40)] = (q, r)
    print(len(G), 'punti rimasti')
    for q, r in sorted(G.values(), key=lambda q: -q[0])[:40]: print(f'  {r[0]} ({r[2]:.0f}, {r[3]:.0f}) dosso {r[4]*100:.0f} cm, pendenza {r[5]*100:.0f}%, traverso {r[6]*100:.0f}%')
if '-n' not in sys.argv: scrivi(h1)
