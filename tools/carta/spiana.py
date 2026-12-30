"""Ultimo passo sulle quote, dopo testate.py: toglie le gobbe rimaste lungo le vie (rilievo preso sopra banchi, mezzi, cornicioni e muretti; nodi che stanno già sotto la casa accanto).
Si agisce solo attorno ai punti dove la via si scosta più di 5 cm dalla media dei cinque metri vicini o pende di traverso oltre il 12%, e si torna al profilo che i nodi buoni attorno indicano.
Le salite vere restano: la piastra penalizza la curvatura, non la pendenza. Scalinate e ponti non si toccano. Si può rilanciare."""
import json, gzip, pickle, sys
import quote
from quote import *; from quote import _g
import scipy.sparse as sp
from scipy.sparse.linalg import cg
from scipy.spatial import cKDTree
C = json.loads(gzip.open(f'{USCITA}/viterbo-carta.bin').read()); S = C['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / S
X, Z = np.meshgrid(_g['x'] + np.arange(nx) * PASSO, _g['z'] + np.arange(nz) * PASSO); h0 = h.copy()
SC = [LineString(an(s[12])).buffer(s[6] / S / 2 + 1.2) for s in C['strade'] if s[1] == 'steps' and len(s[12]) > 3] + [Polygon(an(r[0])).buffer(1) for r in C['gradini'] if len(r[0]) > 5] + [Polygon(an(p[0])).buffer(9) for p in C['ponti']]
SC = unary_union(SC); shapely.prepare(SC)
VIE = [(np.array(an(s[12])), max(.8, min(3.2, s[6] / S / 2 - .3))) for s in C['strade'] if s[1] != 'steps' and s[11] < 0 and len(s[12]) > 3]
# muri di sostegno: fra i due lati il dislivello è vero (viale Capocci e la strada della Porta della Verità). Nessuna media li attraversa.
MU = [LineString(an(q[2])) for q in C['muri'] if q[0] == 'S' and len(q[2]) > 3]; MT = shapely.STRtree(MU)
def murati(A, B, salto=.6):
    o = np.zeros(len(A), bool); k = np.where(abs(QH0(A) - QH0(B)) > salto)[0]
    if len(k): o[k[np.unique(MT.query(shapely.linestrings(np.stack([A[k], B[k]], 1)), predicate='intersects')[0])]] = True
    return o
def QH0(p): i = np.clip(np.round((p[:, 0] - _g['x']) / PASSO).astype(int), 0, nx - 1); j = np.clip(np.round((p[:, 1] - _g['z']) / PASSO).astype(int), 0, nz - 1); return h0[j, i]
def campioni():
    P = []; O = []
    for v, w in VIE:
        l = LineString(v); L = l.length
        if L < 2: continue
        d = np.arange(0, L, 1.); c = shapely.get_coordinates(shapely.line_interpolate_point(l, d)); c2 = shapely.get_coordinates(shapely.line_interpolate_point(l, np.minimum(d + .5, L))); c1 = shapely.get_coordinates(shapely.line_interpolate_point(l, np.maximum(d - .5, 0))); t = c2 - c1; t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]
        P.append((c, t, w))
    return P
PP = campioni()
def male():
    o = []
    for c, t, w in PP:
        n = np.c_[-t[:, 1], t[:, 0]]; H3 = np.stack([quote.H(c + n * k * w) for k in (-1, 0, 1)])
        if len(c) >= 6:
            k = np.ones(5) / 5; m = np.stack([np.convolve(np.pad(q, 2, 'edge'), k, 'valid') for q in H3]); g = abs(H3 - m); g[:, :2] = 0; g[:, -2:] = 0
            for j, s in enumerate((-1, 0, 1)): b = g[j] > .05; o += [(*p, v) for p, v in zip((c + n * s * w)[b], g[j][b])]
        tr = abs(H3[0] - H3[2]) / (2 * w); b = (tr > .12) & ~murati(c - n * w, c + n * w); o += [(*p, v) for p, v in zip(c[b], tr[b])]
    o = np.array(o); return o[~shapely.contains_xy(SC, o[:, 0], o[:, 1])]
B0 = male(); print('punti mossi', len(B0), flush=True); xy = np.c_[X.ravel(), Z.ravel()]; vic = (cKDTree(B0[:, :2]).query(xy, distance_upper_bound=24)[0] < 24)      # si lavora solo attorno a loro
_l = [LineString(v) for v, w in VIE]; _t = shapely.STRtree([l.buffer(w + 2.4) for l, (v, w) in zip(_l, VIE)]); _k = np.where(vic)[0]; _p = shapely.points(xy[_k]); _in = np.unique(_t.query(_p, predicate='intersects')[0]); m = np.zeros(nx * nz, bool); m[_k[_in]] = True; m = m.reshape(nz, nx); m[m] = ~shapely.contains_xy(SC, X[m], Z[m]); print('nodi sotto le vie', int(m.sum()))
idx = -np.ones((nz, nx), int); n = int(m.sum()); idx[m] = np.arange(n); J, I = np.where(m); R = []
# distanza dall'asse: i nodi vicini all'asse fanno più fede di quelli sul bordo, che stanno spesso sotto la casa o sul giardino accanto
AX = cKDTree(np.concatenate([c for c, _, _ in PP])); da, ia = AX.query(np.c_[X[m], Z[m]]); oltre = da - np.concatenate([np.full(len(c), w) for c, _, w in PP])[ia]      # quanto il nodo sta fuori dalla sede
LIM = np.interp(oltre, [.3, 1.2, 2.4], [4.5, 1.7, .4])      # oltre il bordo il dislivello è vero: pareti delle tagliate, giardini, vie sotto
fede = 1 / (1 + (da / 1.8) ** 4)
for di, dj, p in ((1, 0, 1.), (0, 1, 1.), (1, 1, .5), (1, -1, .5)):
    ok = (I > 0) & (I < nx - 1) & (J > 0) & (J < nz - 1); a = np.where(ok, idx[np.clip(J - dj, 0, nz - 1), np.clip(I - di, 0, nx - 1)], -1); b = np.where(ok, idx[np.clip(J + dj, 0, nz - 1), np.clip(I + di, 0, nx - 1)], -1); k = np.where((a >= 0) & (b >= 0))[0]; N = np.c_[X[m], Z[m]]; k = k[~murati(N[a[k]], N[b[k]])]; R.append((k, a[k], b[k], np.full(len(k), p)))
r = np.arange(sum(len(q[0]) for q in R)); k, a, b, p = (np.concatenate([q[i] for q in R]) for i in range(4)); L = sp.csr_matrix((np.r_[-2 * p, p, p], (np.r_[r, r, r], np.r_[k, a, b])), (len(r), n)); K = (8 / PASSO) ** 4 / 8 * (L.T @ L)
for giro in range(4):
    B = male(); print('giro', giro, 'punti mossi', len(B), 'massimo', B[:, 2].max().round(2) if len(B) else 0, flush=True)
    if len(B) < 50 or giro == 3: break
    z0 = h0[m]; md = z0.mean(); z = quote.h[m].copy(); toll = .10
    for g in range(8):
        e = z - z0; w = fede / (1 + (e / toll) ** 2) + 1e-4; M = sp.diags(w) + K; z = md + cg(M, w * (z0 - md), z - md, rtol=1e-5, maxiter=400, M=sp.diags(1 / M.diagonal()))[0]
    q = np.clip((11 + 2 * giro - cKDTree(B[:, :2]).query(np.c_[X[m], Z[m]])[0]) / 6, 0, 1); h1 = quote.h.copy(); Q = q if giro == 0 else np.maximum(Q, q); h1[m] = h0[m] + np.clip((z - z0) * Q, -LIM, LIM); quote.h = h1
# salite, discese e avvallamenti veri: su venti metri di via la quota media resta quella rilevata; si tolgono solo i difetti corti
C0 = [c for c, _, _ in PP]; fine_ = np.cumsum([0] + [len(c) for c in C0]); AS = np.concatenate(C0); nodo = np.c_[X[m], Z[m]]
def Hs(p, g):
    s_ = quote.h; quote.h = g; r_ = quote.H(p); quote.h = s_; return r_
R0 = Hs(AS, h0)
def lungo(v):
    o = np.empty_like(v)
    for i, j in zip(fine_, fine_[1:]): n_ = j - i; k_ = min(21, n_ | 1); o[i:j] = np.convolve(np.pad(v[i:j], k_ // 2, 'edge'), np.ones(k_) / k_, 'valid')[:n_]
    return o
for giro in range(6):
    b = lungo(Hs(AS, quote.h) - R0); ecc = np.sign(b) * np.maximum(0, abs(b) - .10); dn = quote.h[m] - h0[m]; c = np.clip(ecc[ia], np.minimum(dn, 0), np.maximum(dn, 0)); h1 = quote.h.copy(); h1[m] -= c; quote.h = h1
    print('  profilo lungo: scarto oltre 10 cm su', int((abs(ecc) > 0).sum()), 'm di via, massimo', abs(b).max().round(2), flush=True)
B = male(); print('punti mossi alla fine', len(B))
d = quote.h - h0; print('nodi corretti oltre 3 cm', int((abs(d) > .03).sum()), 'oltre 30 cm', int((abs(d) > .3).sum()), 'massimo', abs(d).max().round(2)); scrivi(quote.h)
