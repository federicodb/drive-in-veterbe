"""Dopo uscite.py: raccorda le vie carrabili alle testate dei ponti. 1) un impalcato quasi in piano fra due rive rilevate va da riva a riva; 2) dove la carta segna la via al piano di sotto
ma il DTM mostra il rilevato (Circonvallazione Almirante), la sede segue il DTM finché torna sulla quota rilevata; 3) i dislivelli piccoli si raccordano in rampa. Riscrive viterbo-carta.bin e viterbo-terreno.bin."""
import quote
from quote import *; from quote import _g
from scipy.spatial import cKDTree
F_ = f'{USCITA}/viterbo-carta.bin'; d = json.loads(gzip.open(F_).read()); s = d['s']; an = lambda a: np.cumsum(np.array(a).reshape(-1, 2), 0) / s
DT = np.load(f'{FONTI}/dtm5.npy'); KD = cKDTree(DT[:, :2])
def dtm(p): e, i = KD.query(p, k=4); w = 1 / (e ** 2 + .05); return (w * DT[i, 2]).sum(1) / w.sum(1)
VI = [(r, an(r[12])) for r in d['strade'] if r[3] and len(r[12]) > 3]
def teste(ip):                       # per ogni via sul ponte: tracciato di chi prosegue, dal bordo dell'impalcato in fuori
    g = Polygon(an(d['ponti'][ip][0])); o = []
    for r, a in VI:
        if r[11] != ip: continue
        for p, dir_ in ((a[0], a[0] - a[1]), (a[-1], a[-1] - a[-2])):
            pr = []
            for r2, b in VI:
                if r2 is r: continue
                for c in (b, b[::-1]):
                    if np.hypot(*(c[0] - p)) < 1: v = c[1] - c[0]; pr.append((float(v @ dir_ / np.hypot(*v) / np.hypot(*dir_)), r2, c))
            if not pr: continue
            _, r2, c = max(pr, key=lambda q: q[0])
            for _k in range(6):      # la via continua in altre
                if LineString(c).length > 160: break
                pp = [(float((b_[1] - b_[0]) @ (c[-1] - c[-2]) / np.hypot(*(b_[1] - b_[0])) / np.hypot(*(c[-1] - c[-2]))), b_) for r3, b in VI for b_ in (b, b[::-1]) if np.hypot(*(b_[0] - c[-1])) < 1 and np.hypot(*(b_[1] - c[-2])) > .5]
                if not pp or max(q[0] for q in pp) < .7: break
                c = np.r_[c, max(pp, key=lambda q: q[0])[1][1:]]
            l = LineString(c); w = np.array([l.interpolate(x).coords[0] for x in np.arange(0, min(l.length, 160), 1.)]); fu = ~shapely.contains_xy(g, w[:, 0], w[:, 1])
            if fu.any() and np.argmax(fu) < 30 and len(w) - np.argmax(fu) > 6: o.append((r2[0] or r2[1], w[np.argmax(fu):], r2[6] / s / 2))
    return g, o
G = np.stack(np.meshgrid(_g['x'] + np.arange(nx) * PASSO, _g['z'] + np.arange(nz) * PASSO), -1).reshape(-1, 2); h1 = h.copy().ravel()
for ip, po in enumerate(d['ponti']):
    g, o = teste(ip)
    if not o: continue
    v = an(po[0]); z = np.array(po[1]) / 50; z = np.resize(z, len(v)); zt = lambda p: z[cKDTree(v[:len(po[1])]).query(p, k=2)[1]].mean()
    T = [(n, w, mw, float(np.median(H(w[1:4])))) for n, w, mw in o]; sc = [zt(w[0]) - q for n, w, mw, q in T]
    if len(T) > 1 and max(map(abs, sc)) < 1.5 and max(map(abs, sc)) > .3 and g.area < 600:
        A = np.array([[*w[0], q] for n, w, mw, q in T]); m = A.mean(0); u = np.linalg.svd(A[:, :2] - m[:2])[2][0]; t = (A[:, :2] - m[:2]) @ u; k = np.polyfit(t, A[:, 2] - m[2], 1) if np.ptp(t) > 5 else [0, 0]
        z = m[2] + (v[:len(po[1]), :2] - m[:2]) @ u * k[0]; po[1] = np.round(z * 50).astype(int).tolist(); po[2] = round(float(np.median(z)) * 50); print('impalcato', ip, 'da riva a riva', z.min().round(2), z.max().round(2)); sc = [zt(w[0]) - q for n, w, mw, q in T]
    for (n, w, mw, q), e in zip(T, sc):
        if abs(e) < .12: continue
        zd = dtm(w); zd = np.convolve(np.pad(zd, 4, 'edge'), np.ones(9) / 9, 'valid'); hw = H(w); zb = zt(w[0]); x = np.arange(len(w))
        if e > 1.5:
            if abs(zd[:6].mean() - zb) > 1 or hw[:4].mean() > zd[:4].mean() - 1: print('  testata', ip, n, w[0].round(), 'salto', round(e, 2), 'NON corretta: il DTM non la conferma'); continue
            f = np.where(zd - hw < .35)[0]; fine = int(f[0]) if len(f) else len(w) - 1; zn = zd + (zb - zd[0]) * np.clip(1 - x / 25, 0, 1); zn[fine:] = hw[fine:]; lato = 12
        else: fine = min(len(w) - 1, max(6, int(abs(e) * 18))); zn = hw + 0.; zn[:fine + 1] = zb + (hw[fine] - zb) * x[:fine + 1] / fine; lato = 2
        fine = max(fine, 1); W = w[:fine + 1]; k = np.where(shapely.contains_xy(LineString(W).buffer(mw + lato), G[:, 0], G[:, 1]) & ~shapely.contains_xy(g.buffer(-1.5 * PASSO), G[:, 0], G[:, 1]))[0]; sotto = shapely.contains_xy(g, G[k, 0], G[k, 1])      # anche il primo nodo sotto l'impalcato, 6 cm più giù
        dd, i = cKDTree(W).query(G[k]); peso = np.clip(1 - (dd - mw - 1) / (lato - .9), 0, 1); nv = h.ravel()[k] * (1 - peso) + (zn[i] - .06 * sotto) * peso
        h1[k] = np.where(abs(nv - h.ravel()[k]) > abs(h1[k] - h.ravel()[k]), nv, h1[k]); print('  testata', ip, n, w[0].round(), 'salto', round(e, 2), 'raccordata in', fine, 'm')
# spalle: accanto alla testata il terreno resta alla quota dell'impalcato per la larghezza della via più un passo di griglia, altrimenti di fianco si apre una buca (STIMATO)
for ip, po in enumerate(d['ponti']):
    g, o = teste(ip); v = an(po[0]); z = np.resize(np.array(po[1]) / 50, len(v))
    for n, w, mw, q in [(n, w, mw, 0) for n, w, mw in o]:
        zb = z[cKDTree(v[:len(po[1])]).query(w[0], k=2)[1]].mean()
        if abs(zb - np.median(H(w[1:4]))) > .5: continue
        a = w[0] - (w[3] - w[0]) / np.hypot(*(w[3] - w[0])) * 2.2; k = np.where(shapely.contains_xy(LineString([a, w[0], w[3]]).buffer(mw + 1.6, cap_style='flat'), G[:, 0], G[:, 1]))[0]; su = zb - .05 - .03 * shapely.contains_xy(g, G[k, 0], G[k, 1]); b = h1[k] < su - .05
        if b.any() and (su - h1[k])[b].max() < 6: print('  spalla', ip, n, w[0].round(), int(b.sum()), 'nodi, fino a', round(float((su - h1[k])[b].max()), 2), 'm'); h1[k[b]] = np.broadcast_to(su, k.shape)[b]
scrivi(h1.reshape(nz, nx)); open(F_, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9))
