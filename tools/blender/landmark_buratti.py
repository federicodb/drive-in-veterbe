# Liceo Mariano Buratti: i due fronti e la rotonda d'angolo su via Tommaso Carletti. Letto da landmark.py dopo landmark_frazioni.py.
# Pianta e gronde dalla carta regionale (rotonda: arco di raggio 9 m); ordine delle finestre, timpani, paraste, balcone e tamburo a occhio dalle immagini di ottobre 2025; luci e quote dei piani STIMATE. Il ponteggio del cantiere non c'è.
class Curvo(Pezzo):                                # come un pezzo dritto, ma s corre lungo un arco: centro, raggio, angolo iniziale; verso orario visto da fuori
    def __init__(s, nome, c, r, t0, t1, muro):
        g = lambda t: (c[0] + r * math.cos(t), c[1] + r * math.sin(t)); super().__init__(nome, g(t0), g(t1), muro); s.c, s.r, s.t0, s.L, s.m_ = c, r, t0, r * (t0 - t1), 0; s.arco = (*c, r)
    def at(s, m, y, d=0): t = s.t0 - m / s.r; return (s.c[0] + (s.r + d) * math.cos(t), y, s.c[1] + (s.r + d) * math.sin(t))
    def dir(s, m, y, d): t = s.t0 - s.m_ / s.r; return (math.sin(t) * m + math.cos(t) * d, y, -math.cos(t) * m + math.sin(t) * d)
    def quad(s, P, n, *a, **k):
        s.m_ = sum(p[0] for p in P) / len(P); super().quad(P, n, *a, **k)
    def tagli(s, m0, m1, passo=.75): n = max(1, math.ceil(abs(m1 - m0) / passo)); return [m0 + (m1 - m0) * i / n for i in range(n + 1)]
    def pan(s, m0, m1, y0, y1, d, tipo, tinta, caso=0., liv=None, uv=None):
        X = s.tagli(m0, m1); W = m1 - m0; uv = uv or [(0, 0), (W, 0), (W, y1 - y0), (0, y1 - y0)]; f = lambda k, a, b: tuple(a[i] + (b[i] - a[i]) * k for i in (0, 1))
        for a, b in zip(X, X[1:]):
            p, q = (a - m0) / W, (b - m0) / W; s.quad([(a, y0, d), (b, y0, d), (b, y1, d), (a, y1, d)], (0, 0, 1), tipo, tinta, (W, y1 - y0), [f(p, uv[0], uv[1]), f(q, uv[0], uv[1]), f(q, uv[3], uv[2]), f(p, uv[3], uv[2])], caso, liv)
    def box(s, m0, m1, y0, y1, d0, d1, tipo='pietra', tinta=PEP, caso=0., facce='fsdab', liv=None):
        X = s.tagli(m0, m1)
        for i, (a, b) in enumerate(zip(X, X[1:])): super().box(a, b, y0, y1, d0, d1, tipo, tinta, caso, ''.join(f for f in facce if f not in 'sd' or f == 's' and not i or f == 'd' and i == len(X) - 2), liv)
    def solido(s, m0, m1, y0, y1, d0, d1):
        for a, b in zip(*(lambda X: (X, X[1:]))(s.tagli(m0, m1, 1.2))): m = (a + b) / 2; t = s.t0 - m / s.r; p = s.at(m, (y0 + y1) / 2, (d0 + d1) / 2); s.sol.append([*[round(v, 3) for v in p], round((b - a) / 2 * (1 + d1 / s.r) + .02, 3), round((y1 - y0) / 2, 3), round((d1 - d0) / 2, 3), round(math.atan2(math.cos(t), math.sin(t)), 4)])
    def gronda(s, y, sp, tinta='#8a6b4f', tetto='#a8694a', travetti=True, m0=0., m1=None):
        X = s.tagli(m0, s.L if m1 is None else m1, 1.2)
        for a, b in zip(X, X[1:]): super().gronda(y, sp, tinta, tetto, travetti, a, b)
BU, BUC, BUS, BUG_ = lin('#d29a62'), lin('#d8c6a4'), lin('#c3ae8b'), lin('#a98f6c'); TEL = '#4b3524'
BZ = 11.62                                          # quota del marciapiede all'angolo
Y = lambda h: BZ + h
def parasta(p, m, w, y0, y1):                     # parasta a bugne: conci alterni, base e capitello
    p.box(m - w / 2, m + w / 2, y0, y1, 0, .1, 'pietra', BUC, facce='fsd', liv=1); n = round((y1 - y0) / .46); h = (y1 - y0) / n
    for i in range(n): p.box(m - w / 2, m + w / 2, y0 + i * h + .025, y0 + (i + 1) * h - .025, 0, .13 if i % 2 else .1, 'pietra', BUC, facce='fsdab', liv=0)
def cornicione(p, y, m0=0., m1=None, sp=1.05):    # fascia, mensole fitte e gronda molto sporgente
    m1 = p.L if m1 is None else m1; p.box(m0, m1, y - 1.5, y - .95, 0, .07, 'pietra', BUC, facce='fsdab'); p.cornice(m0, m1, y - 1.66, .16, .14, BUC, giro=False); n = max(1, round((m1 - m0) / .78))
    for i in range(n): p.mensola(m0 + (i + .5) * (m1 - m0) / n, y - .3, .24, sp * .78, .62, BUC)
    p.box(m0, m1, y - .3, y - .12, 0, sp * .86, 'pietra', BUC, facce='fsdab')
def fronte(nome, a, b, par, assi, terra, tripla=None):
    p = Pezzo(nome, a, b, '#d29a62'); R = random.Random(len(nome) * 7); g = giu(p); top = 31.47; O0, O1 = [], []
    for m in assi:
        if tripla and abs(m - tripla) < .1:
            for k in (-1.75, 0, 1.75): O1.append(ap(m + k, 1.15, Y(9.3), Y(12.05), cor='semplice', tc=BUC, telaio=TEL, l=.2))
        else: O1.append(ap(m, 1.2, Y(9.3), Y(12.0), cor='pia' if terra == 'q' else 'tim', tc=BUC, telaio=TEL, l=.2))
        O1.append(ap(m, 1.15, Y(14.95), Y(16.95), cor='semplice', tc=BUC, telaio=TEL, l=.17))
        b0 = max(Y(2.5), p.terra(m) + 1.1); O0.append(ap(m, 1.35, b0, Y(4.7), r=.67, cor='semplice', tc=BUC, telaio=TEL, l=.2) if terra == 'a' else ap(m, 1.25, b0, Y(5.6), cor='semplice', tc=BUC, telaio=TEL, l=.2))
    p.parete(0, p.L, g, Y(7.4), 'bugnato', BUG_ if terra == 'q' else BUS, O0); p.parete(0, p.L, Y(7.4), top, 'intonaco', BU, O1)
    for o in O0: p.apri(o, R, BUS, 'bugnato')
    for o in O1: p.apri(o, R, BU)
    zoccolo(p, 1.15, .16, BUG_); p.cornice(0, p.L, Y(7.35), .34, .24, BUC, giro=False); p.box(0, p.L, Y(8.35), Y(8.55), 0, .09, 'pietra', BUC, facce='fab'); p.cornice(0, p.L, Y(13.75), .22, .13, BUC, giro=False)
    if tripla: p.cornice(tripla - 2.75, tripla + 2.75, Y(12.35), .2, .24, BUC); p.timpano(tripla, 2.9, Y(12.55), 1.15, .24, BUC, True); p.box(tripla - 2.7, tripla + 2.7, Y(8.95), Y(9.18), 0, .22, 'pietra', BUC)
    for m in par: parasta(p, m, .95, Y(7.7), top - 1.66)
    for m in par: p.box(m - .55, m + .55, p.terra(m) - .4, Y(7.35), 0, .2, 'bugnato', BUG_, facce='fsd')
    cornicione(p, top); p.gronda(top + .02, 1.02); p.pluviale(par[-1] - .8, top - .4, .06); return p
fronte('BurO', (92.8, 368.6), (95.3, 394.9), (.55, 16.9, 25.8), (3.0, 8.7, 14.4, 19.6, 23.0), 'a', 8.7)
fronte('BurS', (107.9, 405.4), (132.4, 403.7), (.55, 8.6, 23.9), (2.9, 6.2, 11.0, 14.4, 17.8, 21.3), 'q')
# ---- rotonda: portico a tre archi su colonne, balcone di pietra, tre finestre col timpano curvo, tamburo con finestroni ad arco
p = Curvo('BurR', (106.05, 393.95), 9.0, math.atan2(.85, -8.85), math.atan2(9.15, .75), '#d29a62'); R = random.Random(41); L = p.L; AS = [L * (i + .5) / 3 for i in range(3)]; PV = Y(.85); top = 31.47
O0 = [ap(m, 2.7, PV, Y(5.25), k='n', r=1.35, inc=1.7, dav=0) for m in AS]
O1 = [ap(m, 1.3, Y(8.9), Y(11.75), cor='cur', tc=BUC, telaio=TEL, l=.24, dav=0) for m in AS] + [ap(m, 1.2, Y(14.95), Y(16.95), cor='semplice', tc=BUC, telaio=TEL, l=.18) for m in AS]
O2 = [ap(m, 1.7, top + 1.25, top + 2.1, r=.85, cor='semplice', tc=BUC, telaio='#d8d2c4', l=.24) for m in (L * .1, L * .3, L * .5, L * .7, L * .9)]
p.parete(0, L, giu(p), Y(8.2), 'pietra', BUS, O0); p.parete(0, L, Y(8.2), top, 'intonaco', BU, O1); p.parete(0, L, top, 35.97, 'intonaco', lin('#cdb48e'), O2)
for o in O0: p.apri(o, R, BUS, 'pietra'); p.ghiera(o, .34, 0, .09, BUC, chiave=True); p.box(o['m'] - 1.75, o['m'] - 1.35, Y(5.1), Y(5.32), 0, .13, 'pietra', BUC, liv=0); p.box(o['m'] + 1.35, o['m'] + 1.75, Y(5.1), Y(5.32), 0, .13, 'pietra', BUC, liv=0)
for o in O1: p.apri(o, R, BU)
for o in O2: p.apri(o, R, lin('#cdb48e'))
for m in AS:                                       # portone in fondo all'arco e cancello di ferro
    p.pan(m - .95, m + .95, PV, PV + 3.2, -1.62, 'portone', lin('#4a3626')); p.box(m - 1.1, m + 1.1, PV + 3.2, PV + 3.42, -1.69, -1.5, 'pietra', BUC, facce='fb', liv=0)
    p.quad([(m - 1.35, PV, -.35), (m + 1.35, PV, -.35), (m + 1.35, PV + 2.3, -.35), (m - 1.35, PV + 2.3, -.35)], (0, 0, 1), 'ringhiera', FERRO, (2.7, 2.3))
for m in (.55, L / 3, 2 * L / 3, L - .55):         # colonne su plinti, davanti ai piedritti
    colonna(p, m, .62, PV + .05, Y(7.45), .36, BUC); p.box(m - .62, m + .62, p.terra(m, 1) - .5, PV + .05, 0, 1.25, 'pietra', BUG_, facce='fsda'); p.solido(m - .6, m + .6, PV - 1, PV + 3, 0, 1.2)
for m in AS:                                       # gradini fra i plinti
    w = L / 6 - .66
    for i in range(5): y = PV - (4 - i) * .17; d = 2.1 - .3 * i; p.box(m - w, m + w, y - .6, y, 0, d, 'pietra', PEPC, facce='fsda'); p.solido(m - w, m + w, y - .6, y, 0, d)
p.box(0, L, Y(7.45), Y(7.95), 0, .98, 'pietra', BUC, facce='fsdab'); p.cornice(0, L, Y(7.95), .3, 1.3, BUC, giro=False); p.balaustra([(.1, 1.12), (L - .1, 1.12)], Y(8.25), .95, BUC)
p.cornice(0, L, Y(13.75), .22, .13, BUC, giro=False); cornicione(p, top); p.box(0, L, top - .12, top + .1, 0, 1.02, 'pietra', BUC, facce='fab')
p.cornice(0, L, top + .75, .16, .12, BUC, giro=False); p.cornice(0, L, 35.97 - 1.05, .2, .2, BUC, giro=False); p.box(0, L, 35.97 - .85, 35.97 + .14, 0, .1, 'intonaco', lin('#cdb48e'), facce='fab')
for m in (0.25, L * .2, L * .4, L * .6, L * .8, L - .25): p.box(m - .3, m + .3, top + .1, 35.97 - 1.05, 0, .1, 'pietra', BUC, facce='fsd')
