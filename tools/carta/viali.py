"""Alberi di strada e di piazza: chiome che coprono il suolo pubblico, viste in almeno due ortofoto su quattro (2014, 2017, 2020, 2023) e non ancora in carta.
chiome.py scartava tutto ciò che stava sopra la carreggiata: i filari delle vie strette sparivano. Il verde si misura rispetto all'asfalto della stessa luminosità, così le chiome in ombra non sfuggono.
Rilevati: posizione e larghezza della chioma. Il tronco che cadrebbe in corsia va al ciglio più vicino (STIMATO, al massimo 3 m); se non c'è posto l'albero non si mette. Specie dedotta.
uso: viali.py carta.bin [scrivi] [x0 z0 x1 z1]   → aggiunge a chiome [x*10, z*10, r*10, tipo]"""
import sys, gzip, json, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, maximum_filter, distance_transform_edt, uniform_filter, binary_opening
F = sys.argv[1]; SCR = 'scrivi' in sys.argv; Q = [float(v) for v in sys.argv[2:] if v != 'scrivi'] or None
B = os.environ.get('ORTO', os.path.expanduser('~/.cache/viterbo-lavoro/orto')) + '/'; X0, Z0 = -1700, -1900; c = json.loads(gzip.open(F).read()); s = c['s']; q = Q or [-1660, -1860, 1560, 1560]
if c.get('viali'): c['chiome'] = c['chiome'][:-c['viali']]
i0, i1, j0, j1 = [int(v) for v in ((q[0] - X0) * 4, (q[2] - X0) * 4, (q[1] - Z0) * 4, (q[3] - Z0) * 4)]; W, H = (i1 - i0) // 2, (j1 - j0) // 2; px = lambda x, z: ((x - q[0]) * 2, (z - q[1]) * 2)
an = lambda a, k=s: np.cumsum(np.array(a, float).reshape(-1, 2), 0) / k
A_MANO = [(93.4, 369.4, 2.0), (93.4, 377.2, 2.0), (108.6, 408.4, 2.8), (114.2, 408.6, 2.9)]      # via Carletti: chiome in ombra, contate a occhio sull'ortofoto 2023
def ras(L):
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
    for p in L:
        for k, r in enumerate(p):
            r = [px(*v) for v in an(r)]
            if len(r) > 2: d.polygon(r, fill=0 if k else 1)
    return np.asarray(im) > 0
casa = ras([e[0] for e in c['edifici']]); pub = ras(c['pub']); marc = ras(c['marc'])
im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
for r in c['strade']:
    if not r[3] or r[1] == 'proposed': continue
    P = an(r[12]); w, o = r[6] / s, r[7] / s
    for a, b in zip(P[:-1], P[1:]):
        l = math.hypot(*(b - a))
        if l < .05: continue
        u = (b - a) / l; n = np.array([-u[1], u[0]]); d.polygon([px(*v) for v in (a + n * (o - w / 2 - .3), b + n * (o - w / 2 - .3), b + n * (o + w / 2 + .3), a + n * (o + w / 2 + .3))], fill=1)
corsia = np.asarray(im) > 0; voti = np.zeros((H, W), np.int8); recente = np.zeros((H, W), bool); tetto = binary_opening(casa)
for a in (2014, 2017, 2020, 2023):
    m = np.load(B + f'm_{a}.npy', mmap_mode='r')[j0:j0 + H * 2, i0:i0 + W * 2].astype(np.float32).reshape(H, 2, W, 2, 3).mean((1, 3)); t = m.sum(2) + 6; l = m.sum(2) / 3
    e, y, v = (2 * m[..., 1] - m[..., 0] - m[..., 2]) / t, (m[..., 1] - m[..., 2]) / t, (m[..., 0] - m[..., 1]) / t; ref = corsia & ~casa; bordi = [0, 14, 22, 32, 45, 60, 80, 105, 135, 256]; k = np.digitize(l, bordi) - 1
    for f in (e, y, v):
        md = np.array([np.median(f[ref & (k == i)]) if (ref & (k == i)).sum() > 200 else 0 for i in range(9)], np.float32); f -= md[np.clip(k, 0, 8)]
    e, y, v, L = (gaussian_filter(f, 1.) for f in (e, y, v, l)); med = uniform_filter(l, 5); ruv = np.sqrt(np.maximum(uniform_filter(l * l, 5) - med * med, 0)) / (med + 8)
    ok = (e > .011) & (y > .014) & (v < .04) & (L < 130) & (L > 7) & ((ruv > .05) | (L < 60)); voti += ok; recente |= ok & (a >= 2020); print(a, round(float(ok[pub & ~casa].mean()), 3))
g = (voti >= 2) & recente & ~casa; T = [(x / 10, z / 10, r / 10) for x, z, r, k in c['chiome']] + [(x / s, z / s, 2.6) for x, z, *_ in c['alberi']]
def disco(M, x, z, r):
    a, b = px(x, z); r *= 2
    if a < -r or b < -r or a > W + r or b > H + r: return 0
    y0, y1, x0, x1 = max(0, int(b - r)), min(H, int(b + r) + 2), max(0, int(a - r)), min(W, int(a + r) + 2); yy, xx = np.mgrid[y0:y1, x0:x1]; D = (yy - b) ** 2 + (xx - a) ** 2 <= r * r; M[y0:y1, x0:x1] |= D
cop = np.zeros((H, W), bool); [disco(cop, x, z, r + .9) for x, z, r in T]
rest = binary_opening(g & ~cop, iterations=1); posto = pub & ~casa & ~corsia; posto &= distance_transform_edt(~casa) > 1.2; via_ = distance_transform_edt(~(corsia | marc)) * .5; vm = uniform_filter(voti.astype(np.float32), 3); dist, (jj, ii) = distance_transform_edt(~posto, return_indices=True); O = []; persi = fuori = deboli = 0; GR = {}
for giro in range(4):
    R = distance_transform_edt(rest) * .5; f = gaussian_filter(R, 1.3); J, I = np.where((f == maximum_filter(f, size=9)) & (R > .7))
    for k in np.argsort(-R[J, I]):
        j, i = J[k], I[k]
        if not rest[j, i]: continue
        r = min(4.4, float(R[j, i]) * 1.15 + .35)
        a, b, rr = i, j, int((r + .7) * 2) + 1; sl = (slice(max(0, b - rr), b + rr + 1), slice(max(0, a - rr), a + rr + 1)); yy, xx = np.ogrid[sl[0].start:min(H, sl[0].stop), sl[1].start:min(W, sl[1].stop)]; rest[sl] &= (yy - b) ** 2 + (xx - a) ** 2 > ((r + .7) * 2) ** 2
        if not pub[max(0, j - 2):j + 3, max(0, i - 2):i + 3].any(): fuori += 1; continue                 # nei giardini pensa chiome.py
        if vm[j, i] < 2.4 or via_[j, i] > 7 and (vm[j, i] < 3.4 or r < 2): deboli += 1; continue      # sui prati lontani dalle vie serve l'accordo di tutte le foto
        if dist[j, i] * .5 > max(3, r + 1.2): persi += 1; continue
        j, i = int(jj[j, i]), int(ii[j, i]); x, z = q[0] + i / 2 + .25, q[1] + j / 2 + .25
        ki, kj = int(x // 8), int(z // 8); vic = [o for a in (-1, 0, 1) for b in (-1, 0, 1) for o in GR.get((ki + a, kj + b), ())]
        if any((x - o[0]) ** 2 + (z - o[1]) ** 2 < max(3.2, .75 * (r + o[2])) ** 2 for o in vic): continue
        GR.setdefault((ki, kj), []).append((x, z, r))
        O.append((round(float(x), 1), round(float(z), 1), round(max(1.5, r), 1)))
for x, z, r in A_MANO:
    if q[0] < x < q[2] and q[1] < z < q[3] and all(math.dist((x, z), o[:2]) > 3 for o in O): O.append((x, z, r))
print(len(O), 'alberi nuovi su suolo pubblico; senza posto', persi, '; in giardini', fuori, '; deboli', deboli)
if Q: [print(o) for o in O]
if SCR: c['chiome'] += [[int(round(x * 10)), int(round(z * 10)), int(round(r * 10)), 0] for x, z, r in O]; c['viali'] = len(O); open(F, 'wb').write(gzip.compress(json.dumps(c, separators=(',', ':')).encode(), 9))
