"""Dopo terreno.py e carta.py: toglie i salti di quota lungo le vie carrabili che il modello del terreno (DTM 5 m) smentisce — punti sbagliati del rilievo, come una carreggiata segnata 5 m sotto l'altra.
Lì la quota si raccorda fra i due lati sani della stessa sede, e solo se il salto si riduce davvero. Dove anche il DTM è ripido, la salita è vera e resta. Riscrive USCITA/viterbo-terreno.bin."""
import quote, pickle, collections, gzip, sys
from base import *
from scipy.spatial import cKDTree
h = quote.h.copy(); nx, nz, PA = quote.nx, quote.nz, quote.PASSO; g0 = quote._g; X, Z = np.meshgrid(g0['x'] + np.arange(nx) * PA, g0['z'] + np.arange(nz) * PA); G = np.c_[X.ravel(), Z.ravel()]
DT = np.load(f'{FONTI}/dtm5.npy'); KD = cKDTree(DT[:, :2])
def dtm(p): d, i = KD.query(p, k=4); w = 1 / (d ** 2 + .05); return (w * DT[i, 2]).sum(1) / w.sum(1)
D = pickle.load(open(f'{FONTI}/pianta.pkl', 'rb')); via = unary_union([p for _, p in D['vei']] + D['MARC']).buffer(.8); shapely.prepare(via); m = shapely.contains_xy(via, G[:, 0], G[:, 1]); gd = np.full(len(G), np.nan); gd[m] = dtm(G[m])
PON = unary_union([poli(R) for r, R in strato('PONTE')]).buffer(4); shapely.prepare(PON)
CAR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service'}
VIE = [(t.get('name') or k, l) for e, t, l, k, _ in D['PUBL'] if k in CAR and t.get('bridge') in (None, 'no') and t.get('tunnel') in (None, 'no') and l.length > 6]
P = [(q, dtm(q)) for n, l in VIE for l in [l.intersection(QUADRO)] if l.geom_type == 'LineString' and l.length > 6 for q in [np.array([l.interpolate(x).coords[0] for x in np.arange(0, l.length, 1.)])]]
MZ = np.concatenate([(q[4:] + q[:-4]) / 2 for q, z in P]); A_ = np.concatenate([q[4:] for q, z in P]); B_ = np.concatenate([q[:-4] for q, z in P]); PD = np.concatenate([abs(z[4:] - z[:-4]) / 4 for q, z in P]); ok = ~shapely.contains_xy(PON, MZ[:, 0], MZ[:, 1]); MZ, A_, B_, PD = MZ[ok], A_[ok], B_[ok], PD[ok]
def pend(k): quote.h = h; return abs(quote.H(A_[k]) - quote.H(B_[k])) / 4
s = pend(slice(None)); f = np.where((s > .27) & (s > PD * 1.7))[0]; TM = cKDTree(MZ); nm = np.where(m)[0]; TN = cKDTree(G[nm])
from scipy.sparse.csgraph import connected_components
cc = connected_components(cKDTree(MZ[f]).sparse_distance_matrix(cKDTree(MZ[f]), 12))[1]; fatti = lasciati = 0; print('metri sospetti', len(f), 'gruppi', cc.max() + 1)
for c in range(cc.max() + 1):
    p = MZ[f[cc == c]]; TC = cKDTree(p); vic = np.unique(np.concatenate(TM.query_ball_point(p, 24))).astype(int); s0 = pend(vic); meglio = (s0.max(), s0[s0 > .2].sum(), None)
    cand = np.unique(np.concatenate(TN.query_ball_point(p, 34))).astype(int); n_ = nm[cand]; d = TC.query(G[n_])[0]
    for R, su_dtm in ((4, 0), (7, 0), (11, 0), (16, 0), (7, 1), (11, 1), (16, 1)):                    # la buca o la gobba si toglie, e la via si raccorda fra i due lati sani
        F, a = n_[d < R], n_[(d >= R) & (d < R + 12)]; dF = d[d < R]
        if len(a) < 8: continue
        o = G[a].mean(0); M = np.c_[np.ones(len(a)), G[a] - o]; y = h.ravel()[a] - su_dtm * gd[a]; w = np.ones(len(a))
        for _ in range(6): x = np.linalg.lstsq(M * w[:, None], y * w, rcond=None)[0]; e = y - M @ x; w = 1 / (1 + (e / .5) ** 2)
        dd, i = cKDTree(G[a]).query(G[F], k=min(10, len(a))); u = 1 / (dd ** 2 + 6); z = np.c_[np.ones(len(F)), G[F] - o] @ x + (u * e[i]).sum(1) / u.sum(1) + su_dtm * gd[F]; t = h.ravel().copy(); t[F] = z; v = h; h = t.reshape(nz, nx); s1 = pend(vic); q = (s1.max(), s1[s1 > .2].sum())
        if s0.max() < .8 and abs(z - gd[F]).mean() > abs(v.ravel()[F] - gd[F]).mean() + .05: h = v; continue      # deve anche avvicinarsi al DTM; oltre l'80% invece il gradino è impossibile comunque: raccordo STIMATO
        if q[0] < .8 * s0.max() and q[1] < .7 * s0[s0 > .2].sum() and q[1] + q[0] * 4 < meglio[1] + meglio[0] * 4: meglio = (*q, h)
        h = v
    if meglio[2] is not None: h = meglio[2]; fatti += 1
    else: lasciati += 1; print('  resta', p.mean(0).round(), 'pendenza', round(float(s0.max()), 2))
print('salti tolti', fatti, 'lasciati', lasciati)
c = abs(h - quote._h0); print('nodi corretti oltre 10 cm', (c > .1).sum(), 'massimo', c.max().round(2))
if '-n' not in sys.argv: quote.scrivi(h)
