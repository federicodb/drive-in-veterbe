"""Quote del terreno: griglia 2 m vincolata a carreggiate, marciapiedi e punti quotati della carta regionale; altrove DTM 5 m. Nessuno smussamento inventato."""
import gzip, sys
from base import *
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from scipy.ndimage import gaussian_filter, binary_erosion
from scipy.spatial import cKDTree
import shapely
D = np.load(f'{FONTI}/dtm5.npy'); KD = cKDTree(D[:, :2])
def dtm(p):
    d, i = KD.query(p, k=4); w = 1 / (d ** 2 + .05); return (w * D[i, 2]).sum(1) / w.sum(1)
def fitto(r, passo=2.):
    o = [r[:1]]
    for a, b in zip(r, r[1:]):
        k = max(1, int(math.hypot(*(b - a)[:2]) / passo)); o.append(a + (b - a) * (np.arange(1, k + 1) / k)[:, None])
    return np.concatenate(o)
def pulisci(P, soglia, nome):
    P = np.concatenate(P); P = P[(P[:, 2] > 250)]; e = P[:, 2] - dtm(P[:, :2]); _, i = KD.query(P[:, :2], k=9); lim = np.minimum(soglia, 1.2 + np.ptp(D[i, 2], axis=1))   # vertici quotati sopra banchi, mezzi o chiome: dove attorno è piano il limite è stretto
    m = abs(e) < lim
    print(f'{nome}: {len(P)} punti, scartati {(~m).sum()} incompatibili col DTM'); return P[m]

STR, ALT, ASSI, forme, anello, genere = [], [], [], [], [], []           # anello: a quale superficie appartiene ogni punto di bordo
for n, k in (('AC_VEI_AC_VEI_SUP_SR', 'AC_VEI'), ('AC_PED_AC_PED_SUP_SR', 'AC_PED')):
    for r, R in strato(n):
        if r[k + '_SED'] == '02': continue                       # impalcati dei ponti: a parte
        if k == 'AC_VEI' and r[k + '_ZON'] == '0307': ALT += [fitto(q) for q in R]; continue
        STR += (n := [fitto(q) for q in R]); anello += [np.full(len(q), len(forme)) for q in n]; genere.append('m' if k == 'AC_PED' and r['AC_PED_ZON'] == '01' else 'v' if k == 'AC_VEI' else 'p'); forme.append(poli(R))
for r, R in strato('EL_STR_EL_STR_TRA_SG'):
    if r['EL_STR_SED'] == '01': ASSI += [fitto(q) for q in R]
for n in ('AR_VRD_AR_VRD_SUP', 'CL_AGR_CL_AGR_SUP', 'AATT', 'SCARPT_SCARPT_SUP_L', 'PS_INC', 'AR_VMS_AR_VMS_SUP', 'EDIFC_CR_EDF_IS', 'EDI_MIN_CR_EDF_IS'):
    if not n.startswith('EDI'): ALT += [fitto(q) for _, R in strato(n) for q in R]
PQ = np.concatenate([R[0] for r, R in strato('PT_QUO') if r['PT_QUO_SED'].startswith('01')]); print('punti quotati a terra', len(PQ), 'scarto dal DTM', np.percentile(PQ[:, 2] - dtm(PQ[:, :2]), [5, 50, 95]).round(2))
# asse e bordi della stessa via sono due rilievi: se concordano fanno fede anche contro il DTM (che nei vicoli e sotto le mura sbaglia di metri);
# se non concordano, decide il DTM: così cadono i bordi quotati sopra banchi, mezzi e chiome
def giudica(P, Q, nome):
    P = P[P[:, 2] > 250]; d, i = cKDTree(Q[:, :2]).query(P[:, :2], k=6, distance_upper_bound=12); e = np.where(np.isfinite(d), abs(P[:, 2:3] - np.r_[Q[:, 2], 0][np.minimum(i, len(Q))]) - .2 * np.where(np.isfinite(d), d, 0), 9e9); conf = (e < .5).sum(1) >= 2
    z = P[:, 2] - dtm(P[:, :2]); _, j = KD.query(P[:, :2], k=9); ok = conf & (abs(z) < 20) | (abs(z) < np.minimum(7, 1.2 + np.ptp(D[j, 2], axis=1))); print(nome, len(P), 'confermati', conf.sum(), 'scartati', (~ok).sum()); return P[ok], ok
STR, tratto, ASSI, anello = np.concatenate(STR), np.concatenate([np.full(len(q), i) for i, q in enumerate(ASSI)]), np.concatenate(ASSI), np.concatenate(anello)
def quote_copiate():
    """A volte la carta dà a un tratto di via la quota di un punto vicino ma a un altro livello (viale Capocci a Porta della Verità prende quella della rampa sotto le mura,
    via San Pellegrino quella di un cortile): bordi e asse concordano fra loro, ma ne esce una rampa impossibile che il DTM non conosce. Lì la via scende regolare fra i due capi buoni.
    Quote stimate, non rilevate. Restituisce i campioni dell'asse corretti."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.sparse.linalg import spsolve
    A = ASSI; d = dtm(A[:, :2]); e = A[:, 2] - d; T = cKDTree(A[:, :2]); pr = T.query_pairs(2.6, output_type='ndarray'); L = np.hypot(*(A[pr[:, 0], :2] - A[pr[:, 1], :2]).T)
    pr = pr[(tratto[pr[:, 0]] == tratto[pr[:, 1]]) | (L < .3)]; L = np.hypot(*(A[pr[:, 0], :2] - A[pr[:, 1], :2]).T).clip(.05)
    gr = lambda v, i: np.ptp(v[i]) / max(6., np.ptp(A[i, 0]) + np.ptp(A[i, 1])); vic = T.query_ball_point(A[:, :2], 5.); PC = np.array([gr(A[:, 2], [j for j in v if tratto[j] == tratto[i]]) for i, v in enumerate(vic)]); PD = np.array([gr(d, [j for j in v if tratto[j] == tratto[i]]) for i, v in enumerate(vic)])
    comp = lambda m: (lambda q: connected_components(coo_matrix((np.ones(len(q)), (q[:, 0], q[:, 1])), shape=(len(A),) * 2), directed=False)[1])(pr[m[pr[:, 0]] & m[pr[:, 1]] & (np.sign(e[pr[:, 0]]) == np.sign(e[pr[:, 1]]))])
    # via Madonna del Riposo e piazza San Pellegrino: bordi, asse e DTM danno tre quote diverse, si tiene la carta
    PN = unary_union([poli(R) for _, R in strato('PONTE')]).buffer(8); TQ = cKDTree(PQ[:, :2]); qd, qi = TQ.query(A[:, :2]); certo = (qd < 5) & (abs(PQ[qi, 2] - A[:, 2]) < .8) & (abs(PQ[qi, 2] - dtm(PQ[qi, :2])) > 1.2)      # un punto quotato a terra dà ragione alla carta
    seme = abs(e) > 1.5; c = comp(seme); allarga = comp(abs(e) > .35); mal = np.zeros(len(A), bool)
    for k in np.unique(c[seme]):
        i = np.where((c == k) & seme)[0]
        if len(i) < 4 or not QUADRO.contains(Point(A[i, :2].mean(0))): continue
        w = i[abs(e[i]).argmax()]; pc, pd = PC[i].max(), np.percentile(PD[i], 80); fiorita = abs(A[w, 0] + 45) < 60 and abs(A[w, 1] - 723) < 9      # via di Porta Fiorita: 100 m in piano sotto le mura, con la quota del giardino sopra
        if abs(e[w]) < 2.2 or not (pc > .19 and pd < .165 or fiorita) or certo[i].any() or -92 < A[w, 0] < -58 and 428 < A[w, 1] < 444 or PN.contains(Point(A[w, :2])): continue
        dist = cKDTree(A[i, :2]).query(A[:, :2])[0]; mal |= (allarga == allarga[w]) & (dist < 22) | np.isin(np.arange(len(A)), i); print('  quota copiata %+.1f m a (%.0f, %.0f), pendenza %.0f%% contro %.0f%%' % (e[w], *A[w, :2], pc * 100, pd * 100))
    m = np.where(mal)[0]; pos = -np.ones(len(A), int); pos[m] = np.arange(len(m)); r_, c_, v_, b = [], [], [], np.zeros(len(m)); dg = np.full(len(m), 1e-6); b += dg * d[m]
    for (i, j), l in zip(pr, L):
        for i, j in ((i, j), (j, i)):
            if pos[i] < 0: continue
            dg[pos[i]] += 1 / l
            if pos[j] < 0: b[pos[i]] += A[j, 2] / l
            else: r_.append(pos[i]); c_.append(pos[j]); v_.append(-1 / l)
    z = spsolve(coo_matrix((np.r_[v_, dg], (np.r_[r_, np.arange(len(m))], np.r_[c_, np.arange(len(m))]))).tocsr(), b); print('assi corretti', len(m), 'punti; scarto dal DTM prima %.1f, dopo %.1f (90%%)' % (np.percentile(abs(e[m]), 90), np.percentile(abs(z - d[m]), 90)))
    A = A.copy(); A[m, 2] = z; return A, m
ASSI, corretti = quote_copiate(); COR = ASSI[corretti]; KC = cKDTree(COR[:, :2]); shapely.prepare(forme)
con_asse = np.zeros(len(forme), bool); con_asse[shapely.STRtree(forme).query(shapely.points(COR[:, :2]), predicate='intersects')[1]] = True
dc, ic = KC.query(STR[:, :2]); da_ = np.full(len(STR), 9e9)
for f_ in np.where(con_asse)[0]:                                 # si confronta solo con gli assi della stessa carreggiata: la rampa accanto è un'altra strada
    a_ = ASSI[shapely.contains_xy(forme[f_].buffer(.3), ASSI[:, 0], ASSI[:, 1])]; i_ = anello == f_
    if len(a_): da_[i_] = cKDTree(a_[:, :2]).query(STR[i_, :2])[0]
suoi = con_asse[anello] & (dc < 13) & (dc < da_ + 1.5); STR[suoi, 2] = COR[ic[suoi], 2]
via_ = ~suoi & (cKDTree(STR[suoi, :2]).query(STR[:, :2])[0] < .4); # angolo est di piazza San Pellegrino: bordi e assi vi portano la quota del cortile privato accanto, 3,5 m sopra la via
cortile = lambda P: (abs(P[:, 0] + 54.2) < 3.8) & (abs(P[:, 1] - 441.2) < 3.8) & (P[:, 2] > 335.4); via_ |= cortile(STR); ASSI = ASSI[~cortile(ASSI)]
STR, anello = STR[~via_], anello[~via_]; print('bordi riportati all\'asse', suoi.sum(), 'doppioni tolti', via_.sum())
# Ponte del Duomo (via San Lorenzo): impalcato piano, punto quotato 328,4; ai due capi i punti a terra danno 328,8 e 328,6, ma asse e bordi degli attacchi portano la quota di via Sant'Antonio che passa sotto
DUOMO = np.array([(-345, 307, 328.8), (-349, 306, 328.8), (-367, 301, 328.4), (-385, 297, 328.4), (-403, 289, 328.6), (-421, 285, 328.8), (-439, 281, 330.8)]); LD = LineString(DUOMO[:, :2]); SOTTO_D = LineString([(-389, 337), (-373, 302), (-371, 296), (-369, 293), (-362, 273)])
def duomo(P):
    k = shapely.points(P[:, :2]); d = shapely.distance(k, LD); t = shapely.line_locate_point(LD, k); i = (d < 5) & (t > .5) & (t < LD.length - .5) & (shapely.distance(k, SOTTO_D) > 3.4) & (P[:, 2] < 330.5); q = P.copy(); q[i, 2] = np.interp(t[i], [LD.project(Point(c)) for c in DUOMO[:, :2]], DUOMO[:, 2]); return q
STR, ASSI = duomo(STR), duomo(ASSI)
# marciapiedi: il bordo interno, contro le case, porta spesso la quota del terreno dietro (via Matteotti: 2 m sopra la strada). Un marciapiede segue la sua carreggiata, con il 2% verso il muro
genere = np.array(genere)[anello]; V_ = STR[genere == 'v']; dv, iv = cKDTree(V_[:, :2]).query(STR[:, :2]); alto = STR[:, 2] - V_[iv, 2]; k_ = (genere == 'm') & (dv < 7) & (abs(alto) > .12 + .05 * dv); STR[k_, 2] = V_[iv[k_], 2] + .02 * dv[k_] * np.sign(alto[k_]); print('bordi di marciapiede riportati alla carreggiata', k_.sum(), 'su', (genere == 'm').sum())
STR = np.concatenate([giudica(STR, ASSI, 'bordi')[0], giudica(ASSI, STR, 'assi')[0]])
# Piazza del Sacrario: assi e bordi salgono a 324 m e ridiscendono in 60 m, coi marciapiedi ai due lati a 318 e il punto a terra a 317,4: quote prese sopra i mezzi (ortofoto 2023: piazzale piano)
GOBBE = [(-384, -64, -306, -37), (-345, -76, -295, -60)]
STR = STR[~(np.any([(STR[:, 0] > a) & (STR[:, 1] > b) & (STR[:, 0] < c) & (STR[:, 1] < d) for a, b, c, d in GOBBE], axis=0) & (STR[:, 2] - dtm(STR[:, :2]) > .8))]
ALT = pulisci(ALT, 7, 'altro'); via = unary_union(forme); via_l = via.buffer(.8)
PASSO = 2.; x0, z0, x1, z1 = AREA[0] - 60, AREA[1] - 60, AREA[2] + 60, AREA[3] + 60
nx, nz = int((x1 - x0) / PASSO) + 1, int((z1 - z0) / PASSO) + 1; X, Z = np.meshgrid(x0 + np.arange(nx) * PASSO, z0 + np.arange(nz) * PASSO); G = np.c_[X.ravel(), Z.ravel()]
shapely.prepare(via_l); inv = shapely.contains_xy(via_l, G[:, 0], G[:, 1]).reshape(nz, nx)
uni = lambda P: P[np.unique((P[:, :2] / .25).round().astype(int), axis=0, return_index=True)[1]]
S = uni(STR); hs = LinearNDInterpolator(S[:, :2], S[:, 2])(G).reshape(nz, nx)
ds, _ = cKDTree(S[:, :2]).query(G); hs[(ds.reshape(nz, nx) > 25)] = np.nan
# fuori dalle strade: DTM + bordi di giardini, campi, scarpate; niente DTM a ridosso delle strade, dove media i muri di sostegno
q = D[(D[:, 0] > x0 - 20) & (D[:, 0] < x1 + 20) & (D[:, 1] > z0 - 20) & (D[:, 1] < z1 + 20)]; shapely.prepare(via); vic = via.buffer(2.5); shapely.prepare(vic); q = q[~shapely.contains_xy(vic, q[:, 0], q[:, 1])]
da, _ = cKDTree(ALT[:, :2]).query(q[:, :2]); A = uni(np.concatenate([ALT, q[da > 3]])); ha = LinearNDInterpolator(A[:, :2], A[:, 2])(G).reshape(nz, nx); h0 = dtm(G).reshape(nz, nx); ha = np.where(np.isfinite(ha), ha, h0)
# ogni sede stradale con i soli punti rilevati sul proprio bordo e al proprio interno: due vie a livelli diversi non si mescolano
import shapely as sh; T = sh.STRtree(sh.points(S[:, :2])); TG = sh.STRtree(sh.points(G)); acc = np.zeros(nz * nx); num = np.zeros(nz * nx); QI = D[:, :2]; TD = sh.STRtree(sh.points(QI))
for g in forme:
    for p in solo_poli(g):
        n = TG.query(p, predicate='intersects')
        if not len(n): continue
        i = T.query(p.buffer(.3), predicate='intersects'); V = S[i]; dentro = p.buffer(-6)
        if not dentro.is_empty: V = np.concatenate([V, D[TD.query(dentro, predicate='intersects')]])   # piazze larghe: anche i punti del DTM ben dentro
        if len(V) < 4: continue
        try: z = LinearNDInterpolator(V[:, :2], V[:, 2])(G[n])
        except Exception: continue
        ok = np.isfinite(z); acc[n[ok]] += z[ok]; num[n[ok]] += 1
prop = np.where(num > 0, acc / np.maximum(num, 1), np.nan).reshape(nz, nx); hs = np.where(np.isfinite(prop), prop, hs)
m = inv & np.isfinite(hs)
# il rilievo fotogrammetrico ha un rumore di qualche decimetro: media pesata solo tra nodi della stessa sede stradale
w = gaussian_filter(m.astype(float), 1.1); liscio = gaussian_filter(np.where(m, hs, 0), 1.1) / np.maximum(w, 1e-6)
liscio = np.where(abs(liscio - np.where(m, hs, 0)) < .6, liscio, hs)           # i salti veri restano
h = np.where(m, liscio, ha)
# sezione della via: il rilievo dei bordi oscilla di qualche decimetro e il nodo dietro la facciata porta la quota del cortile. Lungo l'asse vale la quota rilevata,
# di traverso solo una pendenza lieve; i nodi appena oltre il bordo, sotto le case, prolungano la via.
def sezione(h):
    AX = []
    for r, R in strato('EL_STR_EL_STR_TRA_SG'):
        for q in R if r['EL_STR_SED'] == '01' else []:
            q = fitto(q, 1.); t = np.gradient(q[:, :2], axis=0) if len(q) > 1 else np.zeros((1, 2)); AX.append(np.c_[q[:, :2], t / np.maximum(np.hypot(*t.T), 1e-6)[:, None]])
    AX = np.concatenate(AX); da, ia = cKDTree(AX[:, :2]).query(G); f = h.ravel(); n = np.where(m.ravel() & (da < 9))[0]; T = cKDTree(S[:, :2]); o = f.copy()
    for B_ in np.array_split(n, max(1, len(n) // 20000)):
        d, i = T.query(G[B_], k=36, distance_upper_bound=11); ok = np.isfinite(d); V = S[np.minimum(i, len(S) - 1)]; t = AX[ia[B_], 2:]; r = V[:, :, :2] - G[B_][:, None]
        s = (r * t[:, None]).sum(2); u = r[:, :, 0] * -t[:, None, 1] + r[:, :, 1] * t[:, None, 0]; y = V[:, :, 2] - f[B_][:, None]; w0 = np.where(ok, np.exp(-(s / 5) ** 2 - (u / 9) ** 2), 0) * (abs(y) < 1.1); w = w0
        M = np.stack([np.ones_like(s), s, u], 2); x = np.zeros((len(B_), 3))
        for _ in range(3):
            N = np.einsum('nka,nk,nkb->nab', M, w, M) + np.diag([1e-3, .05, 0]); N[:, 2, 2] += .1 + 40 * w.sum(1); x = np.linalg.solve(N, np.einsum('nka,nk,nk->na', M, w, y)[..., None])[..., 0]; e = y - np.einsum('nka,na->nk', M, x); w = w0 / (1 + (e / .15) ** 2)
        o[B_] = f[B_] + np.where(w.sum(1) > 1.5, x[:, 0].clip(-1.2, 1.2), 0)
    o = o.reshape(h.shape); g = gaussian_filter(m.astype(float), .8); l = gaussian_filter(np.where(m, o, 0), .8) / np.maximum(g, 1e-6); o = np.where(m & (abs(l - o) < .4), l, o)
    ed = unary_union([poli(R) for r, R in strato('UN_VOL')]).buffer(.6); shapely.prepare(ed); fuori = np.where(~m.ravel())[0]; si = np.where(m.ravel())[0]; d, i = cKDTree(G[si]).query(G[fuori], k=4, distance_upper_bound=4.6); w = np.where(np.isfinite(d), 1 / np.maximum(d, .1) ** 2, 0); v = (w * np.r_[o.ravel()[si], 0][np.minimum(i, len(si) - 0)]).sum(1) / np.maximum(w.sum(1), 1e-9)
    k = np.isfinite(d[:, 0]) & (shapely.contains_xy(ed, *G[fuori].T) | (abs(v - o.ravel()[fuori]) < .5)); o = o.ravel(); o[fuori[k]] = v[k]; print('nodi in strada', len(n), 'raccordati oltre il bordo', k.sum()); return o.reshape(h.shape)
h = sezione(h)
# Muri di sostegno: il salto sta sul muro, ma con un nodo ogni 2 m il primo nodo oltre il muro porta la quota del giardino e il pendio invade la carreggiata (via Fratelli Bandiera).
# Dove fra il nodo e la strada passa un muro o una recinzione rilevati, quel nodo prende la quota della strada: il giardino comincia a salire o scendere un passo più in là.
def ai_muri(h):
    L = [LineString(s[:, :2]) for n in ('MU_SOS_MSOS_SUP_L', 'MU_DIV_MU_DIV_SUP_L', 'EL_DIV') for r, R in strato(n) for s in R if len(s) > 1]; T = shapely.STRtree(L); o = h.copy(); acc = np.zeros(h.shape); num = np.zeros(h.shape); J, I = np.mgrid[1:nz - 1, 1:nx - 1]
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            if not (di or dj): continue
            a = ~m[1:-1, 1:-1] & m[1 + dj:nz - 1 + dj, 1 + di:nx - 1 + di] & (abs(h[1:-1, 1:-1] - h[1 + dj:nz - 1 + dj, 1 + di:nx - 1 + di]) > .35); j, i = J[a], I[a]
            if not len(j): continue
            g = shapely.linestrings(np.stack([np.c_[X[j, i], Z[j, i]], np.c_[X[j + dj, i + di], Z[j + dj, i + di]]], 1)); k = np.unique(T.query(g, predicate='intersects')[0]); j, i = j[k], i[k]; acc[j, i] += h[j + dj, i + di]; num[j, i] += 1
    k = num > 0; o[k] = acc[k] / num[k]; print('nodi oltre un muro riportati alla quota della strada', k.sum(), 'salto medio', round(float(abs(o - h)[k].mean()), 2)); return o
h = ai_muri(h)
# cortile privato aperto su via San Pellegrino: 3,5 m di dislivello su due metri, che in realtà regge un muro; qui il fronte resta alla quota della via (stimato)
h = np.where((X > -53) & (X < -37) & (Z > 437) & (Z < 446) & (h > 335), 334.3, h)
# Porta San Marco: la via dentro è in ombra e il rilievo vi ripete in piano il punto quotato a 21 m dalla porta; fuori, i punti sul bordo del muro fanno una gobba.
# Le foto mostrano la soglia a filo del viale e il selciato in discesa regolare: dalla quota del viale al punto quotato.
SM, SW = np.array([229.96, -348.62]), np.array([.89, -.46]); BM = float(dtm([[0, 0]])[0]); q_ = G - SM; dw, du = (q_ @ SW).reshape(nz, nx), (q_ @ [SW[1], -SW[0]]).reshape(nz, nx)
rampa = np.clip((G[:, 0] - 208.5) / (229.2 - 208.5), 0, 1).reshape(nz, nx) * (4.95 - 2.68) + 2.68 + BM
k_ = shapely.contains_xy(via_l.intersection(box(208.5, -362, 229.4, -336)), G[:, 0], G[:, 1]).reshape(nz, nx) | (dw > -5) & (dw < 4.2) & (abs(du) < 4.5); h = np.where(k_, rampa, h)
h = np.where((dw > .5) & (dw < 5) & (abs(du) < 17), np.minimum(h, 5.02 - .03 * du + BM), h)   # tutto il marciapiede davanti è a filo del viale
def H(p):
    u = (np.asarray(p)[:, 0] - x0) / PASSO; v = (np.asarray(p)[:, 1] - z0) / PASSO; i = np.clip(u.astype(int), 0, nx - 2); j = np.clip(v.astype(int), 0, nz - 2); a, b = u - i, v - j
    return (h[j, i] * (1 - a) + h[j, i + 1] * a) * (1 - b) + (h[j + 1, i] * (1 - a) + h[j + 1, i + 1] * a) * b
B = 40.; ex, ez, nX = -2000., -2000., 101; XE, ZE = np.meshgrid(ex + np.arange(nX) * B, ez + np.arange(nX) * B); he = dtm(np.c_[XE.ravel(), ZE.ravel()]).reshape(nX, nX)
base = float(dtm([[0, 0]])[0])
if __name__ == '__main__':
    AS = np.concatenate([q for r, R in strato('EL_STR_EL_STR_TRA_SG') if r['EL_STR_SED'] == '01' and r['EL_STR_LIV'] == '02' for q in R]); k = [QUADRO.contains(Point(p[:2])) for p in AS]; AS = AS[k]; e = H(AS) - AS[:, 2]; print('scarto dagli assi stradali: 50%%=%.2f 90%%=%.2f 99%%=%.2f max=%.1f' % (*np.percentile(abs(e), [50, 90, 99]), abs(e).max()))
    k = [via.contains(Point(p[:2])) and QUADRO.contains(Point(p[:2])) for p in PQ]; e = H(PQ[k]) - PQ[k][:, 2]; print('scarto dai punti quotati in strada (mai usati nel calcolo):', len(e), '50%%=%.2f 90%%=%.2f 99%%=%.2f' % tuple(np.percentile(abs(e), [50, 90, 99])))
    def cod(a):                                                   # 2 cm, differenze lungo la riga: si comprime bene
        i = np.round((a - base) / .02).astype(np.int32); d = i.copy(); d[:, 1:] = i[:, 1:] - i[:, :-1]; d[1:, 0] = i[1:, 0] - i[:-1, 0]; assert abs(d).max() < 32767, abs(d).max(); return d.astype('<i2').tobytes()
    t = json.dumps(dict(base=round(base, 3), q=.02, griglie=[dict(x=x0, z=z0, p=PASSO, nx=nx, nz=nz), dict(x=ex, z=ez, p=B, nx=nX, nz=nX)])).encode(); t += b' ' * (-(len(t) + 4) % 4)
    f = gzip.compress(len(t).to_bytes(4, 'little') + t + cod(h) + cod(he), 9); open(f'{USCITA}/viterbo-terreno.bin', 'wb').write(f); print('griglia', nx, nz, 'base', base, 'KB', len(f) // 1024, 'quote', h.min() - base, h.max() - base)
