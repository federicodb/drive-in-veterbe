"""Attraversamenti pedonali letti nelle ortofoto (25 cm): lungo ogni via per auto cerca il ritmo delle strisce, mezzo metro piene e mezzo vuote, di traverso alla marcia.
uso: strisce_viste.py vie.json uscita.json   (vie.json: {vie:[{n,w,o,p}], strisce:[...]}). Le quattro epoche votano; l'ultima vista decide se la striscia esiste ancora."""
import sys, json, os, math, numpy as np
from multiprocessing import Pool
O = os.path.expanduser('~/.cache/viterbo-lavoro/orto/'); ANNI = (2014, 2017, 2020, 2023); IM = {}; X0, Z0, K = -1700, -1900, 4
U = np.arange(-9, 9.01, .125); VV = np.arange(-1.25, 1.3, .25); PER = (.9, 1., 1.1); G = np.exp(-(np.arange(-16, 17) * .125 / 1.1) ** 2); ANG = np.radians((-36, -24, -12, 0, 12, 24, 36))
def via(r):
    p = np.array(r['p'], float); out = []
    for i in range(len(p) - 1):
        d = p[i + 1] - p[i]; L = math.hypot(*d)
        if L < .5: continue
        d /= L; S = np.arange(.5, L, 1.); n0 = np.array([-d[1], d[0]]); C = p[i] + d * S[:, None] + n0 * r['o']; h = r['w'] / 2 + .3; m = np.abs(U) <= h
        for a in ANG:
            c, s = math.cos(a), math.sin(a); e = d * c + n0 * s; n = np.array([-e[1], e[0]]); Q = C[:, None, None] + n * U[None, m, None, None] .reshape(1, -1, 1, 1) + e * VV.reshape(1, 1, -1, 1)
            ix = ((Q[..., 0] - X0) * K).astype(int); iz = ((Q[..., 1] - Z0) * K).astype(int); ok = (ix.min((1, 2)) >= 0) & (iz.min((1, 2)) >= 0) & (ix.max((1, 2)) < 13200) & (iz.max((1, 2)) < 14000)
            if not ok.any(): continue
            for k, an in enumerate(ANNI):
                f = IM[an][iz[ok], ix[ok]].astype(np.float32).mean(2); u = U[m]; f0 = np.stack([np.convolve(q, np.ones(9) / 9, 'same') for q in f]); f = f - f0; best = 0
                for T in PER:
                    w = np.exp(2j * np.pi * u / T); A = np.abs(np.stack([np.convolve(q * w, G, 'same') for q in f])) / G.sum() * 2; best = np.maximum(best, A)
                forte = best > 9; quota = forte.mean(1); amp = np.median(best, 1)
                for j, t in zip(np.nonzero(ok)[0], range(len(quota))):
                    if quota[t] > .55 and amp[t] > 9:
                        F = u[forte[t]]; out.append((float(amp[t] * quota[t]), k, float(S[j]), i, float(C[j][0]), float(C[j][1]), float(math.atan2(e[0], e[1])), float(F.min()), float(F.max())))
    return out
def verifica(g):
    """Secondo esame: la zona deve oscillare tutta insieme, stessa fase per almeno due metri e mezzo nel senso di marcia. Rende asse, estremi e lunghezza rifiniti."""
    u = np.arange(-10, 10.01, .25); v = np.arange(-5, 5.01, .25); W = int(2.5 / .25); esiti = []
    for k, an in enumerate(ANNI):
        best = None
        for da in np.radians((-12, -8, -4, 0, 4, 8, 12)):
            t = g['ang'] + da; e = np.array([math.sin(t), math.cos(t)]); n = np.array([-e[1], e[0]]); X = g['x'] + n[0] * u[:, None] + e[0] * v; Z = g['z'] + n[1] * u[:, None] + e[1] * v; ix = ((X - X0) * K).round().astype(int); iz = ((Z - Z0) * K).round().astype(int)
            if ix.min() < 0 or iz.min() < 0 or ix.max() >= 13200 or iz.max() >= 14000: return None
            I = IM[an][iz, ix].astype(float); I = I - np.stack([np.convolve(np.pad(c, 4, 'edge'), np.ones(9) / 9, 'valid') for c in I.T], 1); I = np.clip(I, -45, 45); E = np.cumsum(np.cumsum(np.pad(I * I, ((1, 0), (1, 0))), 0), 1)
            for T in PER:
                Cc = np.cumsum(np.cumsum(np.pad(I * np.exp(2j * np.pi * u / T)[:, None], ((1, 0), (1, 0))), 0), 1)
                for L in (12, 16, 22, 30, 40, 52):
                    if L >= len(u): continue
                    q = lambda M: M[L:, W:] - M[:-L, W:] - M[L:, :-W] + M[:-L, :-W]; c = np.abs(q(Cc)); N = L * W; coe = 2 * c ** 2 / (N * np.maximum(q(E), 1)); amp = 2 * c / N; p = np.where(amp > 7, coe, 0) * L ** .35; i = np.unravel_index(p.argmax(), p.shape)
                    if best is None or p[i] > best[0]: best = (float(p[i]), float(coe[i]), float(amp[i]), t, u[i[0]], u[i[0] + L - 1], v[i[1]] + 1.25, T)
        if best[1] > .42: esiti.append((an, *map(float, best)))
    return esiti
def allunga(b):
    """Terzo passo: dal tratto sicuro si cresce ai due lati finché le strisce continuano a tempo (un'auto ferma sopra non le interrompe)."""
    u = np.arange(-14, 14.01, .125); v = np.arange(-1.1, 1.11, .2); t = b['ang']; e = (math.sin(t), math.cos(t)); n = (-e[1], e[0]); R = np.zeros(len(u)); ix = ((b['x'] + n[0] * u[:, None] + e[0] * v - X0) * K).round().astype(int); iz = ((b['z'] + n[1] * u[:, None] + e[1] * v - Z0) * K).round().astype(int)
    if ix.min() < 0 or iz.min() < 0 or ix.max() >= 13200 or iz.max() >= 14000: return None
    m = (u >= b['l']) & (u <= b['r']); migliore = 0
    for an in b['anni']:
        f = IM[an][iz, ix].astype(float).mean(1); f = np.clip(f - np.convolve(np.pad(f, 4, 'edge'), np.ones(9) / 9, 'valid'), -30, 30)
        for T in np.arange(.86, 1.16, .02):
            z = f * np.exp(2j * np.pi * u / T); ph = z[m].sum(); loc = np.convolve((z * np.conj(ph / (abs(ph) + 1e-6))).real, np.hanning(13) / np.hanning(13).sum(), 'same') * 2; q = loc[m].mean() + np.clip(loc, 0, None).sum() * .01
            if q > migliore: migliore, R = q, loc
    s = max(5, .38 * np.percentile(R[m], 70)); ok = R > s; c0 = int(np.argmax(np.where(m, R, -9))); fine = []
    for passo in (-1, 1):
        i, buco, ultimo = c0, 0, c0
        while 0 < i < len(u) - 1 and buco < 18: i += passo; buco = 0 if ok[i] else buco + 1; ultimo = i if ok[i] else ultimo
        fine.append(float(u[ultimo]))
    pieno = float(ok[int((fine[0] + 14) / .125):int((fine[1] + 14) / .125) + 1].mean()); return fine[0] - .2, fine[1] + .2, float(s / .38), pieno
if __name__ == '__main__':
    for a in ANNI: IM[a] = np.array(np.load(O + f'm_{a}.npy', mmap_mode='r')[..., 1])      # il verde, in memoria una volta sola per tutti i processi
    import multiprocessing; multiprocessing.set_start_method('fork')
    D = json.load(open(sys.argv[1])); V = D['vie']
    C = sys.argv[2] + '.candidati'      # il primo passaggio è lungo: si riusa finché non si cancella
    if os.path.exists(C): R = json.load(open(C))
    else:
        with Pool(6) as pool: R = pool.map(via, V, chunksize=8)
        json.dump(R, open(C, 'w'))
    H = sorted((tuple(h) + (n,) for n, l in enumerate(R) for h in l), reverse=True); G_ = []
    for h in H:                                    # raggruppa per posto: la risposta più forte fissa asse e verso
        for g in G_:
            if math.hypot(g['x'] - h[4], g['z'] - h[5]) < 4.5: g['a'][h[1]] = max(g['a'].get(h[1], 0), h[0]); break
        else: G_.append(dict(x=h[4], z=h[5], ang=h[6], l=h[7], r=h[8], via=h[9], a={h[1]: h[0]}))
    G_ = [g for g in G_ if sum(sorted(g['a'].values())[-2:]) > 20 or max(g['a'].values()) > 15]
    if os.path.exists(C + '2'): E = json.load(open(C + '2'))
    else:
        with Pool(6) as pool: E = pool.map(verifica, G_, chunksize=8)
        json.dump(E, open(C + '2', 'w'))
    B = []
    for g, e in zip(G_, E):
        if not e or len(e) < 2 or max(q[0] for q in e) < 2020: continue
        m = max(e, key=lambda q: q[1] + (q[0] >= 2020) * .3); an, p, coe, amp, t, l, r, dv, T = m; x, z = g['x'] + math.sin(t) * dv, g['z'] + math.cos(t) * dv
        if any(math.hypot(b['x'] - x, b['z'] - z) < 5 for b in B): continue
        B.append(dict(x=round(x, 2), z=round(z, 2), ang=round(t, 4), l=l, r=r, p=round(sum(q[1] for q in e), 2), anni=[q[0] for q in e], n=V[g['via']]['n']))
    with Pool(6) as pool: A = pool.map(allunga, B, chunksize=8)
    T_ = []
    for b, a in sorted(zip(B, A), key=lambda q: -((q[1][1] - q[1][0]) if q[1] else 0)):
        if not a or a[1] - a[0] < 3.6 or a[3] < .55 or b['p'] < 2.6: continue
        if any(abs((b['x'] - c['x']) * math.sin(c['ang']) + (b['z'] - c['z']) * math.cos(c['ang'])) < 3 and c['l'] - 1 < (b['x'] - c['x']) * -math.cos(c['ang']) + (b['z'] - c['z']) * math.sin(c['ang']) < c['r'] + 1 for c in T_): continue
        T_.append({**b, 'l': round(a[0], 2), 'r': round(a[1], 2), 'luce': round(a[2], 1), 'pieno': round(a[3], 2)})
    B = T_; N = [s for s in D['strisce'] if s[1] > -1880]; presi = sum(any(math.hypot(g['x'] - s[0], g['z'] - s[1]) < 8 for g in B) for s in N); print('trovate', len(B), 'su', len(G_), 'candidati · delle', len(N), 'di OpenStreetMap ritrovate', presi); json.dump(B, open(sys.argv[2], 'w'))
