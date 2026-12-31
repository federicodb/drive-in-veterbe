# Questura di via Mariano Romiti. Letto da landmark.py dopo landmark_moderni.py. Riferimento: sei immagini di ottobre 2025 indicate dall'utente; piante, gronde e tracciato della recinzione dalla carta regionale.
# Testate (nord-est e sud-est) a nastri di vetro azzurrato, lati lunghi a finestre singole. STIMATI: lati a ovest (non si vedono nelle immagini), passo e spessore delle lame, altezza dell'antenna. Insegna senza scritte né stemmi.
PAN, ORLO, ACC, BASE_C = lin('#a2806a'), lin('#b49a84'), lin('#a9aeb0'), lin('#a0988a')
def questura(nome, a, b, top, piani, base, nastro, apre=.5):
    p = Pezzo(nome, a, b, '#a2806a'); R = random.Random(len(nome) * 3 + ord(nome[-1])); g = giu(p); H_ = 1.72; pas = (top - 1.35 - base) / piani; O = []; n = max(3, round(p.L / 1.62)); W = p.L / n
    for i in range(piani):
        y0 = base + pas * (i + 1) - H_; f = dict(b=y0, h=y0 + H_, dav=0)
        if nastro:                                 # lastre a specchio da spigolo a spigolo, con l'unica finestra apribile al centro
            c = p.L * apre; O.append(dict(m=(c - .5 + .06) / 2, w=c - .5 - .06, k='g', cor=None, r=0, inc=.09, telaio='#5d7f9e', **f)); O.append(dict(m=(c + .5 + p.L - .06) / 2, w=p.L - .06 - c - .5, k='g', cor=None, r=0, inc=.09, telaio='#5d7f9e', **f)); O.append(dict(m=c, w=.86, k='f', cor=None, r=0, inc=.3, telaio='#3a3632', **f))
        else:
            for k in range(n): O.append(dict(m=(k + .5) * W, w=W * .56, k='f', cor=None, r=0, inc=.2, telaio='#83888b', **{**f, 'b': y0 + .45}))
    p.parete(0, p.L, g, top, 'cemento', PAN, O); [p.apri(o, R, PAN, 'cemento') for o in O]
    for i in range(piani + 1):                     # filo inferiore e superiore dei nastri, giunti verticali dei pannelli
        y0 = base + pas * i
        for y in (y0, y0 + pas - H_): 
            if y < top - 1: p.box(0, p.L, y - .035, y + .035, 0, .045, 'cemento', tuple(v * .66 for v in PAN), facce='fab', liv=0)
        for k in range(1, n): x = k * W; y1 = min(top - .5, y0 + pas - H_); p.box(x - .012, x + .012, max(g, y0) + .04, y1 - .04, 0, .006, 'cemento', tuple(v * .5 for v in PAN), facce='f', liv=0)
    sp = .7 if nastro else .45; y0, y1 = top - .62, top + .12      # coronamento svasato, dello stesso bruno più chiaro, con la ringhiera del tetto
    p.quad([(0, y0, .03), (p.L, y0, .03), (p.L + sp, y1 - .22, sp), (-sp, y1 - .22, sp)], (0, -.6, .8), 'cemento', ORLO, (p.L, .8)); p.box(-sp, p.L + sp, y1 - .22, y1, -.3, sp, 'cemento', ORLO, facce='fsda')
    p.pan(.1, p.L - .1, y1, y1 + .85, -.05, 'ringhiera', (.36, .37, .37))
    zoccolo(p, .8, .08, lin('#6f6a62')); return p
A = dict(top=34.0, piani=5, base=14.6); B = dict(top=33.8, piani=5, base=16.2)
questura('QueAn', (277.2, 878.2), (268.9, 869.0), nastro=1, **A); questura('QueAe', (263.15, 890.85), (277.25, 878.25), nastro=0, **A); questura('QueAo', (268.9, 869.0), (246.2, 889.3), nastro=0, **A); questura('QueAs', (246.2, 889.3), (255.2, 899.4), nastro=1, **A)
questura('QueBo', (257.4, 901.5), (272.4, 918.8), nastro=0, **B); questura('QueBs', (272.4, 918.8), (280.9, 911.0), nastro=1, **B); q = questura('QueBn', (280.85, 910.95), (265.9, 894.0), nastro=0, **B)
q.box(3.0, 4.1, 19.0, 27.5, .9, 1.05, 'cemento', lin('#2f62a0')); [q.box(x, x + .1, 16.2, 28.0, .92, 1.03, 'metallo', lin('#b9bcbd'), facce='fsdr') for x in (2.85, 4.15)]      # insegna verticale azzurra, senza scritte
def traliccio(p, m, d, y0, h, l=.17):              # antenna a traliccio: tre montanti, diagonali, tiranti
    T3 = [(m + l * math.cos(a), d + l * math.sin(a)) for a in (0, 2.094, 4.189)]; c = lin('#8d9294')
    def asta(x0, a0, z0, x1, a1, z1, r):           # due lamine incrociate
        for ex, ez in ((r, 0), (0, r)):
            for s in (1, -1): p.quad([(x0 - ex, a0, z0 - ez), (x0 + ex, a0, z0 + ez), (x1 + ex, a1, z1 + ez), (x1 - ex, a1, z1 - ez)], (ez / r * s, 0, ex / r * s), 'metallo', c, liv=0)
    for i, (x, z) in enumerate(T3):
        asta(x, y0, z, x, y0 + h, z, .022); X, Z = T3[(i + 1) % 3]
        for k in range(int(h / .5)): asta(x, y0 + k * .5, z, X, y0 + k * .5 + .5, Z, .01)
        a = i * 2.094; asta(m, y0 + h * .85, d, m + 4.2 * math.cos(a), y0, d + 3.6 * math.sin(a), .008)
    p.box(m - .1, m + .1, y0, y0 + h, d, d + .02, 'metallo', c, facce='fr', liv=1); asta(m, y0 + h, d, m, y0 + h + 2.4, d, .018)
    for k in (.55, .8, .95): asta(m - .55, y0 + h * k, d, m + .55, y0 + h * k, d, .015); [p.box(m + s * .55 - .05, m + s * .55 + .05, y0 + h * k - .5, y0 + h * k + .5, d - .04, d + .04, 'metallo', lin('#d6d8d6'), facce='fsdr', liv=0) for s in (-1, 1)]
traliccio(q, 9, -6.6, 33.8, 8.5); traliccio(next(p for p in PEZZI if p.nome == 'QueAe'), 13.5, -6.4, 34.0, 4.5, .12)

# ---------------- recinzione: lame d'acciaio su muretto di cemento, sul tracciato rilevato
def recinto(nome, L, tot=3.45, cancello=False):      # a tratti di una dozzina di metri: ognuno passa per conto suo dalle lame vere al velo lontano
    T_ = [[L[0]]]
    for a, b in zip(L, L[1:]):
        n = max(1, math.ceil(math.dist(a, b) / 6))
        for i in range(1, n + 1):
            T_[-1].append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
            if sum(math.dist(p, q) for p, q in zip(T_[-1], T_[-1][1:])) > 9 and not (i == n and b == L[-1]): T_.append([T_[-1][-1]])
    return [tratto(nome + chr(97 + i), l, tot, cancello) for i, l in enumerate(T_)][0 if cancello or nome == 'RecN' else -1]
def tratto(nome, L, tot, cancello):
    p = Pezzo(nome, L[0], L[-1], fronte=False); R = random.Random(len(L)); loc = lambda x, z: ((x - p.a[0]) * p.u[0] + (z - p.a[1]) * p.u[1], (x - p.a[0]) * p.n[0] + (z - p.a[1]) * p.n[1]); ver = lambda x, z: (x * p.u[0] + z * p.u[1], x * p.n[0] + z * p.n[1])
    def stecca(x, z, u, l, s, y0, y1, tipo, c, liv, lati=True, Y=None):      # parallelepipedo orientato u, largo l, spesso s; Y: quote (inizio, fine) sotto e sopra
        v = (-u[1], u[0]); (a0, a1), (b0, b1) = Y or ((y0, y0), (y1, y1)); P = lambda i, j: loc(x + u[0] * l / 2 * i + v[0] * s / 2 * j, z + u[1] * l / 2 * i + v[1] * s / 2 * j)
        A_, B_, C_, D_ = P(-1, 1), P(1, 1), P(1, -1), P(-1, -1); K = lambda q, y: (q[0], y, q[1]); n = lambda t: (ver(*t)[0], 0, ver(*t)[1])
        p.quad([K(A_, a0), K(B_, a1), K(B_, b1), K(A_, b0)], n(v), tipo, c, (l, b0 - a0), liv=liv); p.quad([K(D_, a0), K(C_, a1), K(C_, b1), K(D_, b0)], n((-v[0], -v[1])), tipo, c, (l, b0 - a0), liv=liv)
        p.quad([K(A_, b0), K(B_, b1), K(C_, b1), K(D_, b0)], (0, 1, 0), tipo, c, (l, s), liv=liv)
        if lati: p.quad([K(B_, a1), K(C_, a1), K(C_, b1), K(B_, b1)], n(u), tipo, c, (s, b1 - a1), liv=liv); p.quad([K(A_, a0), K(D_, a0), K(D_, b0), K(A_, b0)], n((-u[0], -u[1])), tipo, c, (s, b0 - a0), liv=liv)
    s0 = .11; k = 0; PASSO = .25
    for a, b in zip(L, L[1:]):
        l = math.dist(a, b); u = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); N = max(1, math.ceil(l / 2.4))
        for i in range(N):                         # muretto e correnti seguono il suolo
            A_, B_ = [(a[0] + (b[0] - a[0]) * t / N, a[1] + (b[1] - a[1]) * t / N) for t in (i, i + 1)]; c = ((A_[0] + B_[0]) / 2, (A_[1] + B_[1]) / 2); ya, yb = suolo(*A_), suolo(*B_)
            if not cancello: stecca(*c, u, l / N + (.2 if i in (0, N - 1) else .01), .24, 0, 0, 'cemento', BASE_C, None, False, ((ya - .5, yb - .5), (ya + .45, yb + .45)))
            for h in ((.95, 2.75) if not cancello else (.12, 2.2)): stecca(c[0], c[1], u, l / N, .05, 0, 0, 'metallo', ACC, 0, False, ((ya + h, yb + h), (ya + h + .07, yb + h + .07)))
            if not cancello: q0, q1 = loc(*A_), loc(*B_); w = l / N; p.quad([(q0[0], ya + .4, q0[1]), (q1[0], yb + .4, q1[1]), (q1[0], yb + tot, q1[1]), (q0[0], ya + tot, q0[1])], (ver(-u[1], u[0])[0], 0, ver(-u[1], u[0])[1]), 'lame', ACC, (w, tot - .4), liv=1)
            p.sol.append([round(c[0], 3), round((ya + yb) / 2 + tot / 2 - .3, 3), round(c[1], 3), round(l / N / 2, 3), round(tot / 2 + .3, 3), .12, round(math.atan2(-u[1], u[0]), 4)])
        while s0 < l:
            x, z = a[0] + u[0] * s0, a[1] + u[1] * s0; y = suolo(x, z); v = (-u[1] * .05, u[0] * .05); t = y + (2.35 if cancello else tot + .13 * math.sin(k * .41) + .09 * math.sin(k * .17 + 1) + R.uniform(-.03, .03)); tn = tuple(q * R.uniform(.88, 1.06) for q in ACC)
            for lv in ((0,) if not cancello else (0, 1)): stecca(x + v[0], z + v[1], u, .11, .06, y + (.1 if cancello else .4), t, 'metallo', tn, lv, lv == 0, ((y + (.1 if cancello else .4),) * 2, (t, t + (0 if cancello else .09))))
            s0 += PASSO; k += 1
        s0 -= l
    return p, stecca
def palo(p, st, x, z, h, camere, col='#6f7577'):   # palo quadro con le telecamere su mensole
    y = suolo(x, z); c = lin(col); st(x, z, (1, 0), .13, .13, y - .2, y + h, 'metallo', c, None)
    for i, a in enumerate(camere): u = (math.cos(a), math.sin(a)); st(x + u[0] * .45, z + u[1] * .45, u, .9, .05, y + h - .25 - i * .35, y + h - .19 - i * .35, 'metallo', c, 0); st(x + u[0] * .98, z + u[1] * .98, u, .42, .15, y + h - .30 - i * .35, y + h - .13 - i * .35, 'cemento', lin('#e4e4e0'), 0)
    p.sol.append([x, round(y + 1.5, 3), z, .08, 1.8, .08, 0])
p, st = recinto('RecN', [(263.4, 865.7), (266.4, 864.6), (269, 863.7), (273.6, 860.8), (276.7, 858.8), (278.4, 857.3), (279.05, 858.2), (279.35, 859.45), (280.25, 868.8), (281.65, 882.8), (278.2, 885.7)]); palo(p, st, 277.6, 860.0, 6.2, (-.6, 2.2))
# semaforo pedonale col palo giallo, pericolo e divieto di fermata, sul marciapiede prima delle strisce (z decrescente = verso la stazione)
def semaforo(p, st, x, z):
    y = suolo(x, z) + .12; G_ = lin('#c99a2e'); st(x, z, (1, 0), .12, .12, y - .2, y + 4.5, 'metallo', G_, None); m, d = 0, 0
    loc = lambda X, Z: ((X - p.a[0]) * p.u[0] + (Z - p.a[1]) * p.u[1], (X - p.a[0]) * p.n[0] + (Z - p.a[1]) * p.n[1])
    st(x + .02, z - .16, (1, 0), .32, .2, y + 2.35, y + 3.25, 'metallo', lin('#16301f'), None)
    def piano(P, c, dz):                           # figura piana rivolta a nord (verso chi arriva)
        w = lambda X, Y: (loc(x - X, z - .08 - dz)[0], y + Y, loc(x - X, z - .08 - dz)[1]); n = (0 * p.u[0] - p.u[1], 0, -p.n[1])
        for i in range(1, len(P) - 1): p.quad([w(*P[0]), w(*P[i]), w(*P[i + 1]), w(*P[i + 1])], n, 'metallo', c, liv=None)
    cer = lambda r, Y, n=18: [(r * math.sin(i / n * math.tau), Y + r * math.cos(i / n * math.tau)) for i in range(n)]; tri = lambda r, Y: [(r * math.sin(i * 2.0944), Y + r * math.cos(i * 2.0944)) for i in range(3)]; RO, BI, BL = lin('#b01c1c'), lin('#ecebe6'), lin('#1f4f9c')
    for Y, c in ((3.08, '#4a1210'), (2.80, '#4a3410'), (2.52, '#1fae62')): piano(cer(.1, Y), lin(c), .19)
    piano(tri(.42, 4.15), RO, 0); piano(tri(.29, 4.15), BI, .006); piano([(-.03, 4.06), (.03, 4.06), (.035, 4.3), (-.035, 4.3)][::-1], lin('#1a1a1a'), .012)
    piano(cer(.3, 3.58), RO, 0); piano(cer(.24, 3.58), BL, .006); [piano([(s * -.18 - .03, 3.42), (s * -.18 + .03, 3.42), (s * .18 + .03, 3.74), (s * .18 - .03, 3.74)], RO, .012) for s in (-1, 1)]
    p.sol.append([x, round(y + 1.5, 3), z, .08, 1.8, .08, 0])
semaforo(p, st, 281.25, 866.6)
recinto('RecC', [(281.65, 882.8), (282.15, 887.65), (282.7, 892.5)], 2.5, True)
p, st = recinto('RecS', [(280, 893.05), (281.4, 892.3), (282.7, 892.5), (283.15, 894), (283.95, 903.4), (285.15, 917.55), (285.65, 922.3), (285.95, 925.5), (285.6, 927.1), (284.6, 928.2)]); palo(p, st, 284.0, 920.0, 6.6, (.5, 1.9, -1.2))
recinto('RecP', [(284.6, 928.2), (277, 935.7), (271.6, 940.9), (269.9, 941.6), (267.7, 941.7), (265.5, 941.1), (264, 940.1), (257, 932.4), (253.1, 928), (257.1, 924.8), (259.8, 922.6), (256.1, 917.9), (261.1, 913)])
