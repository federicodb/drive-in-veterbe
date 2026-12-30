# Palazzi leggeri da impronta e quote rilevate + scheda (palazzi.json). uso: bl.sh -P palazzi.py -- <uscita.glb> <atlante.png> [campioni]
# Tre livelli: 0 = aperture incassate, scuri e balconi veri; 1 = pareti piane con aperture a filo e balconi; 2 = pareti e aperture.
# Cotti qui: ombra ambiente (R) e chiarore notturno delle vetrine (G) su una mappa in cui ogni fronte ha il suo riquadro. Mai il sole né le ombre portate.
# I colori e i materiali non sono immagini: li disegna src/palazzi.js dai dati di vertice (tipo, misure, tinta).
import bpy, sys, math, json, random, os, numpy as np
from mathutils import Vector as V, noise
from mathutils.bvhtree import BVHTree
OUT, ATL, *R_ = sys.argv[sys.argv.index('--') + 1:]; CAMP = int(R_[0]) if R_ else 64
Q = os.path.dirname(os.path.abspath(__file__)); RIL = json.load(open(Q + '/palazzi_rilievo.json')); SCH = json.load(open(Q + '/palazzi.json'))['palazzi']
bpy.ops.wm.read_factory_settings(use_empty=True)
T = dict(intonaco=0, pietra=1, vetro=2, persiana=3, avvolgibile=4, cemento=5, metallo=6, vetrina=7, mattone=8, tetto=9, coppi=10, portone=11, ringhiera=12)
OX, OZ = 185., 330.; PX = 11.; LATO = 1024
lin = lambda h: tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 3294 for c in bytes.fromhex(h[1:]))
rum = lambda a, b, k=0: noise.noise(V((a, b, k * 7.3)))
def dentro(x, z, o):
    k = False
    for (a, b), (c, d) in zip(o, o[-1:] + o[:-1]):
        if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a: k = not k
    return k
TUTTI = RIL['palazzi'] + RIL['vicini']
class Fronte:
    def __init__(s, p, i, j):
        o = p['o']; n = len(o); s.p = p; s.a = o[i]; s.b = o[j % n]; s.L = math.dist(s.a, s.b); s.u = ((s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L); s.n = (s.u[1], -s.u[0])
        s.suolo = []; k = i; t = 0
        while k % n != j % n:
            q = p['suolo'][k % n]; l = math.dist(o[k % n], o[(k + 1) % n]); s.suolo += [(t + l * m / (len(q) - 1), y) for m, y in enumerate(q)]; t += l; k += 1
        s.riq = None
    def at(s, m, y, d=0): return (s.a[0] + s.u[0] * m + s.n[0] * d, y, s.a[1] + s.u[1] * m + s.n[1] * d)
    def terra(s, m): return float(np.interp(m, [q[0] for q in s.suolo], [q[1] for q in s.suolo]))
    def vicino(s):                                  # quota del tetto addossato, se c'è: sotto quella il muro non si vede
        y = 1e9
        for t in (.12, .5, .88):
            x, _, z = s.at(s.L * t, 0, .3); h = [q['top'] for q in TUTTI if q is not s.p and dentro(x, z, q['o'])]
            if not h: return None
            y = min(y, max(h))
        return y
class Maglia:
    def __init__(s): s.q = []
    def quad(s, P, n, tipo, tinta, wh=(1, 1), uv=None, fr=None, sy=None, caso=0., hg=None):
        a, b, c = (V(P[0]), V(P[1]), V(P[2])); g = (b - a).cross(c - a)
        if g.length < 1e-9: g = (c - a).cross(V(P[3]) - a)
        uv = uv or [(0, 0), (wh[0], 0), (wh[0], wh[1]), (0, wh[1])]; I = [0, 1, 2, 3]
        if g.dot(V(n)) < 0: I = [0, 3, 2, 1]
        s.q.append(dict(P=[P[i] for i in I], n=n, t=T[tipo], c=tinta, wh=wh, uv=[uv[i] for i in I], ch=[fr.carta(*sy[i]) for i in I] if fr and sy else None, k=caso, hg=hg, fr=fr))
    def lastra(s, f, m0, m1, y0, y1, d, tipo, tinta, caso=0., muro=True):          # pannello parallelo al fronte
        s.quad([f.at(m0, y0, d), f.at(m1, y0, d), f.at(m1, y1, d), f.at(m0, y1, d)], (f.n[0], 0, f.n[1]), tipo, tinta, (m1 - m0, y1 - y0), None, f if muro else None, [(m0, y0), (m1, y0), (m1, y1), (m0, y1)], caso)
    def scatola(s, f, m0, m1, y0, y1, d0, d1, tipo, tinta, caso=0., facce='fsdab', cade=0.):   # f fronte, s/d fianchi, a sopra, b sotto; cade: il labbro scende
        n, u = f.n, f.u; A = lambda m, y, d: f.at(m, y - (cade if d == d1 else 0), d)
        if 'f' in facce: s.quad([A(m0, y0, d1), A(m1, y0, d1), A(m1, y1, d1), A(m0, y1, d1)], (n[0], 0, n[1]), tipo, tinta, (m1 - m0, y1 - y0), caso=caso)
        if 's' in facce: s.quad([A(m0, y0, d0), A(m0, y0, d1), A(m0, y1, d1), A(m0, y1, d0)], (-u[0], 0, -u[1]), tipo, tinta, (d1 - d0, y1 - y0), caso=caso)
        if 'd' in facce: s.quad([A(m1, y0, d0), A(m1, y0, d1), A(m1, y1, d1), A(m1, y1, d0)], (u[0], 0, u[1]), tipo, tinta, (d1 - d0, y1 - y0), caso=caso)
        if 'a' in facce: s.quad([A(m0, y1, d0), A(m1, y1, d0), A(m1, y1, d1), A(m0, y1, d1)], (0, 1, 0), tipo, tinta, (m1 - m0, d1 - d0), caso=caso)
        if 'b' in facce: s.quad([A(m0, y0, d0), A(m1, y0, d0), A(m1, y0, d1), A(m0, y0, d1)], (0, -1, 0), tipo, tinta, (m1 - m0, d1 - d0), caso=caso)
def auto(f, sc, y0):                               # lati senza scheda: finestre a passo regolare, STIMATE; muro cieco se addossato basso o corto
    if f.L < 3.4: return dict(negozi=[], campate=[])
    n = int(f.L // 3.3); return dict(negozi=[], campate=[[f.L * (i + .5) / n, 'A' if sc.get('avvolgibili') else 'F', 1.0] for i in range(n)])
def fronte(G, B, f, sc, sp, liv, seme):
    p = f.p; top = p['top']; col = sc['colori']; R = random.Random(seme); nv = f.vicino()
    if nv is not None and nv >= top - .75: return
    y1 = top - .3 - sc['piani'] * sc['passo']; giu = p['gMin'] - 3.5 if nv is None else nv - .4; muro = lin(col['muro']); base = lin(col['base'])
    tr = lambda m: next((t for t in sp.get('tratti', []) if t['da'] <= m < t['a']), {})
    ap = []                                         # aperture: m0,m1,y0,y1,incasso,tipo,extra
    for w in sp['negozi']:
        g = max(f.terra(w[0]), f.terra(w[1])); k = w[2] if len(w) > 2 else ''
        if nv is None and y1 - .75 - g > 1.9: ap.append((w[0], w[1], min(f.terra(w[0]), f.terra(w[1])) + .02, min(y1 - .55, g + (2.75 if k == 'portone' else 3.35)), .32, 'portone' if k == 'portone' else 'vetrina', k))
    for pi in range(sc['piani']):
        yb = y1 + pi * sc['passo']
        for c in sp['campate']:
            m, k, w = c[:3]; a, b = (yb + .03, yb + 2.32) if k[0] == 'P' else (yb + .84, yb + 2.32); m += rum(m, yb) * .03
            if a > giu + .3 and b < top - .35: ap.append((m - w / 2, m + w / 2, a, b, .24, k, c))
    # parete: griglia unica di tagli, così fra un pannello e l'altro non restano fessure
    def parete(ya, yb, L, tipo, tinta):
        if yb - ya < .02: return
        if liv: X = [0, f.L]; Y = [ya, yb]; L = []
        else: X = sorted({0, f.L, *[round(v, 4) for q in L for v in q[:2]]}); Y = sorted({ya, yb, *[round(v, 4) for q in L for v in q[2:4]]})
        for t in sp.get('tratti', []): X = sorted({*X, t['a']})
        d = lambda m, y: 0 if liv or m in (0, f.L) else rum(m * .35, y * .35, seme) * .016 + rum(m * 1.7, y * 1.7, seme) * .005
        for a, b in zip(X, X[1:]):
            for c, e in zip(Y, Y[1:]):
                if b - a < 1e-3 or e - c < 1e-3 or any(q[0] < (a + b) / 2 < q[1] and q[2] < (c + e) / 2 < q[3] for q in L): continue
                t = tr((a + b) / 2); k = tipo; ti = tinta
                if tipo == 'intonaco' and t: k = 'mattone' if t.get('mattone') else tipo; ti = lin(t['muro'])
                S = [(a, c), (b, c), (b, e), (a, e)]; G.quad([f.at(m, y, d(m, y)) for m, y in S], (f.n[0], 0, f.n[1]), k, ti, (b - a, e - c), S, f, S, seme % 97 / 97)
    if nv is None: parete(giu, y1, [q for q in ap if q[5] in ('vetrina', 'portone')], 'pietra', base); parete(y1, top, [q for q in ap if q[5] not in ('vetrina', 'portone')], 'intonaco', muro)
    else: parete(giu, top, [q for q in ap], 'intonaco', muro)
    for a, b, c, e, inc, k, x in ap:
        t = tr((a + b) / 2); cs = R.random(); mz = (a + b) / 2; pt = lin(t['muro']) if t else muro
        lab = (tuple(min(1, v * 1.12) for v in lin('#d9d2c2')) if k[0] == 'A' or (t and k[0] == 'P') else lin('#7d7467')) if k not in ('vetrina', 'portone') else lin('#b9b3a6')
        ds = lin(col['scuri2'] if k == 'F2' else t.get('scuri', col['scuri']))
        if liv:                                     # a filo: un pannello solo, con ciò che si vedrebbe da lontano
            z = .03 if liv == 1 else .06
            if k in ('vetrina', 'portone'): G.lastra(f, a, b, c, e, z, k, lin('#4a3626') if k == 'portone' else (.05, .05, .055), cs)
            else:
                chi = (.35 + .65 * cs) if k[0] in 'A' or sc.get('avvolgibili') else (1. if cs < .62 else 0.); ym = e - (e - c) * chi
                if chi < .97: G.lastra(f, a, b, c, ym, z, 'vetro', lin('#c9c3b4'), cs)
                if chi > .03: G.lastra(f, a, b, ym, e, z, 'avvolgibile' if k[0] == 'A' or sc.get('avvolgibili') else 'persiana', ds, cs)
        else:
            n, u = f.n, f.u; W = lambda S, nn: G.quad([f.at(*q) for q in S], nn, 'cemento' if k not in ('vetrina', 'portone') else 'pietra', lab if k[0] in 'AP' and k != 'portone' else pt if k not in ('vetrina', 'portone') else base, (inc, e - c), caso=cs)
            W([(a, c, 0), (a, c, -inc), (a, e, -inc), (a, e, 0)], (u[0], 0, u[1])); W([(b, c, 0), (b, c, -inc), (b, e, -inc), (b, e, 0)], (-u[0], 0, -u[1])); W([(a, e, 0), (b, e, 0), (b, e, -inc), (a, e, -inc)], (0, -1, 0)); W([(a, c, 0), (b, c, 0), (b, c, -inc), (a, c, -inc)], (0, 1, 0))
            if k == 'portone': G.lastra(f, a, b, c, e, -inc, 'portone', lin('#4a3626'), cs, False); G.scatola(f, a - .16, a, c, e, 0, .05, 'pietra', lin('#8d8578'), 1, 'fsd'); G.scatola(f, b, b + .16, c, e, 0, .05, 'pietra', lin('#8d8578'), 1, 'fsd'); G.scatola(f, a - .16, b + .16, e, e + .2, 0, .06, 'pietra', lin('#8d8578'), 1)
            elif k == 'vetrina':
                G.lastra(f, a, b, c, e - .42, -inc, 'vetrina', (.05, .05, .055), cs, False); G.scatola(f, a, b, e - .42, e, -inc, -inc + .14, 'avvolgibile', lin('#8f8f8a'), cs, 'fb'); L = lin('#cfcabd')
                G.scatola(f, a - .1, a, c, e, 0, .03, 'cemento', L, cs, 'fsd'); G.scatola(f, b, b + .1, c, e, 0, .03, 'cemento', L, cs, 'fsd'); G.scatola(f, a - .1, b + .1, e, e + .1, 0, .035, 'cemento', L, cs)
                if x == 'tenda':
                    for q in ([(a - .1, e - .1, .05), (b + .1, e - .1, .05), (b + .1, e - .75, 1.25), (a - .1, e - .75, 1.25)],): G.quad([f.at(*w) for w in q], (n[0], 1.6, n[1]), 'cemento', lin('#cfc4a4'), (b - a, 1.4), caso=.2); G.quad([f.at(*w) for w in q], (-n[0], -1.6, -n[1]), 'cemento', lin('#a59b80'), (b - a, 1.4), caso=.2)
                    G.scatola(f, a - .1, b + .1, e - .98, e - .75, 1.22, 1.25, 'cemento', lin('#cfc4a4'), .2, 'f')
            else:
                G.lastra(f, a, b, c, e, -inc, 'vetro', lin('#c9c3b4'), cs, False)
                if k[0] == 'F' and not t or k[0] == 'P' and not t and sc.get('cornici'):        # cornice in peperino (foto) e davanzale
                    s_ = .13; P_ = lin('#7a7164'); G.scatola(f, a - s_, a, c, e, 0, .045, 'pietra', P_, 1, 'fsd'); G.scatola(f, b, b + s_, c, e, 0, .045, 'pietra', P_, 1, 'fsd'); G.scatola(f, a - s_, b + s_, e, e + s_, 0, .05, 'pietra', P_, 1)
                if k[0] != 'P': G.scatola(f, a - .16, b + .16, c - .07, c, -.02, .10, 'pietra' if k[0] == 'F' else 'cemento', lin('#7a7164') if k[0] == 'F' else lab, 1, cade=.012)
                if k[0] == 'A' or sc.get('avvolgibili'):
                    chi = .35 + .65 * cs; G.scatola(f, a, b, e - (e - c) * chi, e, -.17, -.13, 'avvolgibile', ds, cs, 'fb')
                else:                               # persiane: chiuse, socchiuse o aperte contro il muro
                    st = cs; hw = (b - a) / 2
                    for lato in (-1, 1):
                        an = 0 if st < .62 else (.35 + R.random() * .5 if st < .8 else 2.95 + R.random() * .12); h0 = a if lato < 0 else b; ca, sa = math.cos(an), math.sin(an); m2 = h0 - lato * hw * ca; d0 = -.05; d2 = d0 + hw * sa + (.09 if an > 2 else 0); dd = .09 if an > 2 else 0
                        S = [(h0, c + .01, d0 + dd), (m2, c + .01, d2), (m2, e - .01, d2), (h0, e - .01, d0 + dd)]; nn = (n[0] * ca + u[0] * sa * lato, 0, n[1] * ca + u[1] * sa * lato)
                        G.quad([f.at(*q) for q in S], nn, 'persiana', ds, (hw, e - c - .02), caso=cs)
                        if an: G.quad([f.at(*q) for q in S], tuple(-v for v in nn), 'persiana', ds, (hw, e - c - .02), caso=cs)
        if k == 'PB' and len(x) > 4:                # balcone: soletta che cala un dito verso l'esterno, ringhiera disegnata nello shader
            m0, m1 = x[3], x[4]; sl = lin(t.get('soletta', col['soletta'])); rg = lin(t.get('ringhiera', col['ringhiera'])); y = c - .02; pr = .95
            G.scatola(f, m0, m1, y - .13, y, 0, pr, 'cemento', sl, cs, 'fsdab' if liv < 2 else 'fb', cade=.02)
            if col.get('mensole') and liv < 2:
                for q in (m0 + .3, m1 - .5): G.scatola(f, q, q + .2, y - .33, y - .13, 0, pr * .82, 'cemento', sl, cs, 'fsdb' if not liv else 'sdb')
            if liv < 2:
                y -= .02
                for S, l in (([(m0 + .04, pr - .04), (m1 - .04, pr - .04)], m1 - m0 - .08), ([(m0 + .04, .0), (m0 + .04, pr - .04)], pr - .04), ([(m1 - .04, .0), (m1 - .04, pr - .04)], pr - .04)):
                    (ma, da), (mb, db) = S; lato = da != db; nn = (f.u[0], 0, f.u[1]) if lato else (f.n[0], 0, f.n[1])
                    pf = [(0, 0), (.16, .09), (.36, .13), (.62, .05), (1, 0)] if t.get('pancia', col.get('pancia')) and not liv else [(0, 0), (1, 0)]      # ringhiera panciuta: il ferro esce in basso e rientra al corrimano
                    for (h0, o0), (h1, o1) in zip(pf, pf[1:]): B.quad([f.at(ma, y + .02 + h0, da + (0 if lato else o0)), f.at(mb, y + .02 + h0, db + o0), f.at(mb, y + .02 + h1, db + o1), f.at(ma, y + .02 + h1, da + (0 if lato else o1))], nn, 'ringhiera', rg, (l, 1.), [(0, h0), (l, h0), (l, h1), (0, h1)], caso=cs)
                if not liv:
                    G.scatola(f, m0 + .02, m1 - .02, y + 1.0, y + 1.035, pr - .06, pr - .02, 'metallo', rg, cs)
                    if cs > .72: G.scatola(f, m1 - .95, m1 - .2, y + .06, y + .6, .06, .36, 'cemento', lin('#d6d6d0'), .5)          # unità esterna
    if nv is None and f.L > 3:                      # marcapiano e gronda
        if liv < 2 and sc.get('cornici'): G.scatola(f, 0, f.L, y1 - .2, y1 + .06, 0, .13, 'pietra', lin('#7d7467'), 1, 'fab')
        if liv == 0:
            for m in {f.L - .15, *[t['a'] + .1 for t in sp.get('tratti', [])]}: G.scatola(f, m - .05, m + .05, f.terra(m) + .1, top - .2, .02, .12, 'metallo', lin('#6e4a37'), .5, 'fsd')
    if f.L > 1.2:
        gr = sc['gronda']; sp_ = gr['sporto']
        if gr['tipo'] == 'coppi': G.scatola(f, -.02, f.L + .02, top - .16, top, 0, sp_, 'cemento', lin('#b59a7c'), .3, 'fsdb'); G.quad([f.at(-.02, top + .22, -.5), f.at(f.L + .02, top + .22, -.5), f.at(f.L + .02, top, sp_ + .05), f.at(-.02, top, sp_ + .05)], (f.n[0] * .3, 1, f.n[1] * .3), 'coppi', lin('#a8694a'), (f.L, 1.2), caso=.4)
        else: G.scatola(f, -.02, f.L + .02, top - .17, top + .02, 0, sp_ if nv is None else .2, 'cemento', lin('#cfcac0'), .3, 'fsdab' if not liv else 'fab')
def tetto(G, p, sc):
    from mathutils.geometry import tessellate_polygon
    A = [[V((x, z, 0)) for x, z in p['o']]] + [[V((x, z, 0)) for x, z in h] for h in p['buchi']]; W = [q for l in A for q in l]; y = p['top'] + .015
    for t in tessellate_polygon(A): P = [(W[i].x, y, W[i].y) for i in t]; G.quad([*P, P[2]], (0, 1, 0), 'tetto', lin(sc['tetto']), (1, 1), [(q[0] - OX, q[2] - OZ) for q in [*P, P[2]]], caso=.5)
# ---------- fronti e riquadri della mappa
FR = {}; riq = []
for p in RIL['palazzi']:
    sc = SCH[str(p['i'])]; n = len(p['o']); fatti = set(); L = []
    for s in sc['fronti']:
        i, j = s['vertici']; f = Fronte(p, i, j); L.append((f, s)); k = i
        while k % n != j % n: fatti.add(k % n); k += 1
    for i in range(n):
        if i not in fatti:
            f = Fronte(p, i, i + 1)
            if f.L > .05: L.append((f, None))
    for q, (f, s) in enumerate(L):
        nv = f.vicino(); L[q] = (f, s or auto(f, sc, nv)); f.px = PX if s else PX * .5; f.y0 = (min(y for _, y in f.suolo) - .3) if nv is None else nv - .4; f.y1 = p['top'] + .3
        if (nv is None or nv < p['top'] - .75) and f.L > 1.2: riq.append(f)
    FR[p['i']] = (p, sc, L)
riq.sort(key=lambda f: -(f.y1 - f.y0) * f.px); X = Y = 2; H = 0
for f in riq:
    w, h = f.L * f.px, (f.y1 - f.y0) * f.px
    if X + w + 4 > LATO: X = 2; Y += H + 4; H = 0
    f.riq = (X, Y, w, h); X += w + 4; H = max(H, h)
assert Y + H < LATO, ('mappa piena', Y + H); print('mappa', LATO, 'riempita fino a', round(Y + H), 'fronti', len(riq))
def carta(f, m, y):
    if not f.riq: return None
    X, Y, w, h = f.riq; return ((X + min(max(m / f.L, 0), 1) * w) / LATO, (Y + min(max((y - f.y0) / (f.y1 - f.y0), 0), 1) * h) / LATO)
Fronte.carta = carta
# ---------- costruzione
B3 = lambda q: (q[0] - OX, -(q[2] - OZ), q[1])       # gioco (x est, y su, z sud) -> Blender (z su)
MG = {}
for i, (p, sc, L) in FR.items():
    for liv in (0, 1, 2):
        G, B = Maglia(), Maglia()
        for k, (f, s) in enumerate(L): fronte(G, B, f, sc, s, liv, i * 31 + k)
        tetto(G, p, sc); MG[i, liv] = (G, B)
def oggetto(nome, verts, facce):
    me = bpy.data.meshes.new(nome); me.from_pydata(verts, [], facce); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
# ---------- cottura: gli ostacoli sono il livello 0, i vicini estrusi e il suolo della via
ov, of = [], []
def agg(P): k = len(ov); ov.extend(B3(q) for q in P); of.append(tuple(range(k, k + len(P))))
for i in FR:
    for q in MG[i, 0][0].q: agg(q['P'][:3] if q['P'][3] == q['P'][2] else q['P'])
nq = len(of)
for p in RIL['vicini']:
    o = p['o']
    for a, b in zip(o, o[1:] + o[:1]): agg([(a[0], p['gMin'] - 3, a[1]), (b[0], p['gMin'] - 3, b[1]), (b[0], p['top'], b[1]), (a[0], p['top'], a[1])])
for f in riq:
    if f.vicino() is None:
        for (a, ya), (b, yb) in zip(f.suolo, f.suolo[1:]):
            if b - a > .01: agg([f.at(a, ya, 0), f.at(b, yb, 0), f.at(b, yb, 9), f.at(a, ya, 9)])
bv = BVHTree.FromPolygons(ov, of); rn = random.Random(3); RA = []
while len(RA) < 40:
    d = V([rn.gauss(0, 1) for _ in range(3)]).normalized(); RA.append(d)
def ombra(P, n, dist=2.5):
    s = w = 0
    for d in RA:
        k = n.dot(d)
        if k < 0: d = -d; k = -k
        w += k; h = bv.ray_cast(P + n * .025, d, dist); s += k * (1 if h[0] is None else min(1, h[3] / dist) ** 1.0 * .6)
    return s / w
sc_ = bpy.context.scene; sc_.render.engine = 'CYCLES'; sc_.cycles.device = 'CPU'; sc_.cycles.samples = CAMP; sc_.cycles.use_denoising = False; sc_.world = bpy.data.worlds.new('w'); sc_.world.light_settings.distance = 3.2; sc_.world.use_nodes = True; sc_.world.node_tree.nodes['Background'].inputs[1].default_value = 0; sc_.render.bake.margin = 3
grigio = bpy.data.materials.new('g'); grigio.use_nodes = True; grigio.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.35, .33, .30, 1)
luce = bpy.data.materials.new('l'); luce.use_nodes = True; nt = luce.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 3; m = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], m.inputs[0])
ost = oggetto('ostacoli', ov, of); ost.data.materials.append(grigio); ost.data.materials.append(luce); k = 0
for i in FR:
    for q in MG[i, 0][0].q: ost.data.polygons[k].material_index = int(q['t'] == T['vetrina']); k += 1
pv, pf, pu = [], [], []
for f in riq:
    S = [(0, f.y0), (f.L, f.y0), (f.L, f.y1), (0, f.y1)]; k = len(pv); pv += [B3(f.at(m, y, .03)) for m, y in S]; pf.append((k + 3, k + 2, k + 1, k)); pu += [carta(f, *S[j]) for j in (3, 2, 1, 0)]
piani = oggetto('piani', pv, pf); piani.data.update()
for j, f in enumerate(riq):                          # la faccia deve guardare fuori, altrimenti cuoce l'interno
    if piani.data.polygons[j].normal.dot(V((f.n[0], -f.n[1], 0))) < 0: raise SystemExit('fronte rovesciato')
uv = piani.data.uv_layers.new(name='m')
for j, q in enumerate(pu): uv.data[j].uv = q
mp = grigio.copy(); piani.data.materials.append(mp); no = mp.node_tree.nodes.new('ShaderNodeTexImage'); mp.node_tree.nodes.active = no; bpy.context.view_layer.objects.active = piani
for o in bpy.data.objects: o.select_set(o is piani)
ris = []
for tipo in ('AO', 'DIFFUSE'):
    im = bpy.data.images.new(tipo, LATO, LATO, float_buffer=True, is_data=True); im.generated_color = (1, 1, 1, 1) if tipo == 'AO' else (0, 0, 0, 1); no.image = im
    if tipo == 'AO': bpy.ops.object.bake(type='AO', use_clear=False)
    else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=False)
    ris.append(np.array(im.pixels[:]).reshape(LATO, LATO, 4)[..., 0]); print('cotto', tipo, ris[-1].min().round(3), ris[-1].mean().round(3), ris[-1].max().round(3), flush=True)
def sfuma(a):                                        # toglie la grana del campionamento senza perdere le ombre sotto i balconi
    b = np.pad(a, 1, 'edge'); return (b[1:-1, 1:-1] * 4 + (b[:-2, 1:-1] + b[2:, 1:-1] + b[1:-1, :-2] + b[1:-1, 2:]) * 2 + b[:-2, :-2] + b[:-2, 2:] + b[2:, :-2] + b[2:, 2:]) / 16
im = bpy.data.images.new('atlante', LATO, LATO, is_data=True); im.colorspace_settings.name = 'Non-Color'; px = np.ones((LATO, LATO, 4), np.float32); px[..., 0] = np.clip(sfuma(ris[0]), 0, 1); px[..., 1] = np.clip(np.sqrt(sfuma(ris[1])), 0, 1); px[..., 2] = 0
im.pixels = px.ravel().tolist(); im.filepath_raw = ATL; im.file_format = 'PNG'; im.save()
# ---------- esportazione
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
memo = {}
for (i, liv), (G, B) in MG.items():
    for nome, M in (('p', G), ('r', B)):
        if not M.q: continue
        P, F, N, U0, U1, D, A, C = [], [], [], [], [], [], [], []; tri = 0
        for q in M.q:
            pts = q['P'][:3] if q['P'][3] == q['P'][2] else q['P']; k = len(P); F.append(tuple(range(k, k + len(pts)))); tri += len(pts) - 2; n = V(q['n']).normalized(); cen = sum((V(v) for v in pts), V((0, 0, 0))) / len(pts); nb = V((n.x, -n.z, n.y))
            for v, u in zip(pts, q['uv']):
                j = pts.index(v); P.append(B3(v)); N.append(nb); U0.append((u[0] / 64 + .5, u[1] / 64 + .5) if q['t'] in (0, 1, 8, 9) and q['ch'] or q['t'] == 9 else (u[0] / 64, u[1] / 64)); ch = q['ch'][j] if q['ch'] and q['ch'][j] else None
                U1.append(ch or (0, 0)); D.append((q['t'] / 16, q['wh'][0] / 64, q['wh'][1] / 64)); w = V(v).lerp(cen, .06); ky = (tuple(round(c, 2) for c in w), tuple(round(c, 1) for c in nb))
                if ch or nome == 'r': ao = 1
                elif q['t'] == 9: ao = 1
                else:
                    if ky not in memo: memo[ky] = ombra(V(B3(w)), nb)
                    ao = memo[ky]
                A.append((ao, 1. if ch else 0., min(1, max(0, q['k'])))); C.append(q['c'])
        o = oggetto(f'{nome}{i}_{liv}', P, F); me = o.data; a = me.uv_layers.new(name='a'); b = me.uv_layers.new(name='b')
        for l in me.loops: a.data[l.index].uv = U0[l.vertex_index]; b.data[l.index].uv = U1[l.vertex_index]
        for nm, dt in (('_dati', D), ('_aux', A), ('_tinta', C)): t = me.attributes.new(nm, 'FLOAT_VECTOR', 'POINT'); t.data.foreach_set('vector', np.array(dt, np.float32).ravel())
        me.normals_split_custom_set_from_vertices(N); print(o.name, 'triangoli', tri, 'vertici', len(P), flush=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_materials='NONE', export_normals=True, export_texcoords=True, export_attributes=True)
