# Luoghi simbolo modellati lato per lato: piazza del Plebiscito, piazza delle Erbe, via Saffi. uso: bl.sh -P landmark.py -- <uscita.glb> [solo,nomi]
# Estremi dei fronti dalla carta regionale; luci e quote misurate con tools/foto/posa.py (metri; quote assolute di gioco); profondità di cornici e balconi STIMATE.
# Nessuna fotografia nel modello: il tipo di materiale, le misure e la tinta stanno nei vertici e li disegna src/palazzi.js. Ombra ambiente cotta nei vertici.
import bpy, bmesh, sys, math, json, random, os, numpy as np
from mathutils import Vector as V, Matrix, noise
from mathutils.bvhtree import BVHTree
A_ = sys.argv[sys.argv.index('--') + 1:]; OUT = A_[0]; SOLO = A_[1].split(',') if len(A_) > 1 else None
Q = os.path.dirname(os.path.abspath(__file__)); SU = json.load(open(Q + '/landmark_suolo.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
T = dict(intonaco=0, pietra=1, vetro=2, persiana=3, avvolgibile=4, cemento=5, metallo=6, vetrina=7, mattone=8, coppi=10, portone=11, ringhiera=12, bugnato=13, conci=14, foglie=15, specchio=16, lame=16)
OX, OZ = 185., 330.; B3 = lambda q: (q[0] - OX, -(q[2] - OZ), q[1])
lin = lambda h: tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 3294 for c in bytes.fromhex(h[1:]))
rum = lambda a, b, k=0: noise.noise(V((a, b, k * 7.3)))
PEP, PEPS, PEPC = lin('#8f8a80'), lin('#6f6b64'), lin('#a5a095')        # peperino: cornici, scuro, chiaro
FERRO = (.03, .03, .032)
import gzip as _gz0, struct as _st0
_TER_FB = {}
_TER_BASE = [None]
def _load_ter_fb(k):
    if k not in _TER_FB:
        if k != 'vt' and 'vt' not in _TER_FB: _load_ter_fb('vt')
        fn = 'viterbo-est-terreno.bin' if k == 'est' else 'viterbo-terreno.bin'
        _tb = _gz0.decompress(open(os.path.abspath(os.path.join(Q, '../../public/data/' + fn)), 'rb').read())
        _hl = _st0.unpack_from('<I', _tb, 0)[0]
        _hd = json.loads(_tb[4:4 + _hl].decode('utf-8'))
        if k == 'vt': _TER_BASE[0] = _hd['base']
        _su = 0.0 if k == 'vt' else (_hd['base'] - _TER_BASE[0])
        _g0 = _hd['griglie'][0]
        _d = np.frombuffer(_tb, dtype=np.int16, offset=4 + _hl, count=_g0['nx'] * _g0['nz']).reshape(_g0['nz'], _g0['nx']).astype(np.int64)
        _d[:, 0] = np.cumsum(_d[:, 0])
        _gr = np.cumsum(_d, axis=1).astype(np.float32) * _hd['q'] + _su
        _TER_FB[k] = (_g0, _gr)
    return _TER_FB[k]
def _terreno_fb(x, z):
    _g0, _gr = _load_ter_fb('est' if x > 1580 else 'vt')
    _u = max(0.0, min(_g0['nx'] - 1.0001, (x - _g0['x']) / _g0['p']))
    _v = max(0.0, min(_g0['nz'] - 1.0001, (z - _g0['z']) / _g0['p']))
    _i, _j = int(_u), int(_v); _a, _b = _u - _i, _v - _j
    if _a + _b <= 1.0:
        return float(_gr[_j, _i] + (_gr[_j, _i + 1] - _gr[_j, _i]) * _a + (_gr[_j + 1, _i] - _gr[_j, _i]) * _b)
    return float(_gr[_j + 1, _i + 1] + (_gr[_j + 1, _i] - _gr[_j + 1, _i + 1]) * (1.0 - _a) + (_gr[_j, _i + 1] - _gr[_j + 1, _i + 1]) * (1.0 - _b))
def suolo(x, z):
    for k, d in SU.items():
        x0, z0, x1, z1 = d['z']
        if x0 <= x <= x1 and z0 <= z <= z1:
            i, j = min(int(x - x0), x1 - x0 - 1), min(int(z - z0), z1 - z0 - 1); u, v = x - x0 - i, z - z0 - j; h = d['h']
            return (h[j][i] * (1 - u) + h[j][i + 1] * u) * (1 - v) + (h[j + 1][i] * (1 - u) + h[j + 1][i + 1] * u) * v
    return _terreno_fb(x, z)
assert abs(_terreno_fb(-96.8, -152.6) - suolo(-96.8, -152.6)) < 0.25, f'Decodifica terreno fuori quota: {_terreno_fb(-96.8, -152.6)} vs {suolo(-96.8, -152.6)}'
PEZZI = []
class Pezzo:                                       # un nodo del modello: telaio s lungo il muro (da sinistra a destra guardandolo), y quota, d verso fuori
    def __init__(s, nome, a, b, muro=None, y=None, fronte=True):
        s.nome, s.a, s.b, s.muro, s.fronte = nome, a, b, muro and lin(muro), fronte; s.L = math.dist(a, b); s.u = ((b[0] - a[0]) / s.L, (b[1] - a[1]) / s.L); s.n = (-s.u[1], s.u[0]); s.q = ([], []); s.liv = 0; s.sol = []; s.neg = []; s.seme = len(PEZZI) + 1; PEZZI.append(s)
    def at(s, m, y, d=0): return (s.a[0] + s.u[0] * m + s.n[0] * d, y, s.a[1] + s.u[1] * m + s.n[1] * d)
    def dir(s, m, y, d): return (s.u[0] * m + s.n[0] * d, y, s.u[1] * m + s.n[1] * d)
    def terra(s, m, d=.5): p = s.at(m, 0, d); return suolo(p[0], p[2])
    def quad(s, P, n, tipo, tinta, wh=(1, 1), uv=None, caso=0., liv=None, N=None):
        P = [s.at(*p) for p in P]; nn = s.dir(*n); a, b, c = V(P[0]), V(P[1]), V(P[2]); g = (b - a).cross(c - a)
        if g.length < 1e-9: g = (c - a).cross(V(P[3]) - a)
        uv = uv or [(0, 0), (wh[0], 0), (wh[0], wh[1]), (0, wh[1])]; I = [0, 1, 2, 3] if g.dot(V(nn)) >= 0 else [0, 3, 2, 1]
        q = dict(P=[P[i] for i in I], n=nn, N=[N[i] for i in I] if N else None, t=T[tipo], c=tinta, wh=wh, uv=[uv[i] for i in I], k=caso, r=tipo in ('ringhiera', 'lame'))      # le lame stanno solo nella maglia delle ringhiere: stesso numero dello specchio, altro materiale

        for l in ((0, 1) if liv is None else (liv,)): s.q[l].append(q)
    def pan(s, m0, m1, y0, y1, d, tipo, tinta, caso=0., liv=None, uv=None): s.quad([(m0, y0, d), (m1, y0, d), (m1, y1, d), (m0, y1, d)], (0, 0, 1), tipo, tinta, (m1 - m0, y1 - y0), uv, caso, liv)
    def box(s, m0, m1, y0, y1, d0, d1, tipo='pietra', tinta=PEP, caso=0., facce='fsdab', liv=None):
        W = dict(f=([(m0, y0, d1), (m1, y0, d1), (m1, y1, d1), (m0, y1, d1)], (0, 0, 1), (m1 - m0, y1 - y0)), r=([(m0, y0, d0), (m1, y0, d0), (m1, y1, d0), (m0, y1, d0)], (0, 0, -1), (m1 - m0, y1 - y0)), s=([(m0, y0, d0), (m0, y0, d1), (m0, y1, d1), (m0, y1, d0)], (-1, 0, 0), (d1 - d0, y1 - y0)), d=([(m1, y0, d0), (m1, y0, d1), (m1, y1, d1), (m1, y1, d0)], (1, 0, 0), (d1 - d0, y1 - y0)), a=([(m0, y1, d0), (m1, y1, d0), (m1, y1, d1), (m0, y1, d1)], (0, 1, 0), (m1 - m0, d1 - d0)), b=([(m0, y0, d0), (m1, y0, d0), (m1, y0, d1), (m0, y0, d1)], (0, -1, 0), (m1 - m0, d1 - d0)))
        for f in facce: s.quad(W[f][0], W[f][1], tipo, tinta, W[f][2], None, caso, liv)
    def solido(s, m0, m1, y0, y1, d0, d1): p = s.at((m0 + m1) / 2, (y0 + y1) / 2, (d0 + d1) / 2); s.sol.append([*[round(v, 3) for v in p], round((m1 - m0) / 2, 3), round((y1 - y0) / 2, 3), round((d1 - d0) / 2, 3), round(math.atan2(-s.u[1], s.u[0]), 4)])
    def cornice(s, m0, m1, y, h, sp, tinta=PEP, giro=True, tipo='pietra'):     # tre fasce sempre più sporgenti; da lontano una sola
        for a, b, k in ((0, .4, .35), (.4, .72, .7), (.72, 1, 1)): g = sp * k if giro else 0; s.box(m0 - g, m1 + g, y + h * a, y + h * b, 0, sp * k, tipo, tinta, facce='fsdab', liv=0)
        s.box(m0, m1, y, y + h, 0, sp, tipo, tinta, facce='fab', liv=1)
    def tornio(s, m, d, y, prof, tinta=PEP, n=12, tipo='pietra', liv=None, ks=1, kd=1, forma=None):      # solido di rotazione; forma(angolo) allarga il raggio
        fm = forma or (lambda a: 1); R = lambda r, h, a: (m + r * ks * fm(a) * math.cos(a), y + h, d + r * kd * fm(a) * math.sin(a))
        for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
            for i in range(n):
                a, b = i / n * math.tau, (i + 1) / n * math.tau; P = [R(r0, h0, a), R(r0, h0, b), R(r1, h1, b), R(r1, h1, a)]
                e = lambda k: (V(R(r1 + 1e-4, 0, k + .01)) - V(R(r1 + 1e-4, 0, k - .01)))
                def nor(k):
                    t = V(R(1, 0, k + .01)) - V(R(1, 0, k - .01)); o = V((t.z, 0, -t.x)).normalized(); return s.dir(o.x * (h1 - h0 or 1e-4), r0 - r1, o.z * (h1 - h0 or 1e-4))
                if h1 < h0 and r1 <= r0 and r0 - r1 < 1e-6: pass
                nm = nor((a + b) / 2); m_ = V((P[0][0] - m, 0, P[0][2] - d)); sg = 1
                s.quad(P, ((V(nm).dot(V(s.dir(1, 0, 0)))), nm[1], (V(nm).dot(V(s.dir(0, 0, 1))))), tipo, tinta, (1, 1), None, 0, liv, [nor(a), nor(b), nor(b), nor(a)] if forma is None else None)
    def maglia(s, V_, F_, N_, tipo, tinta, liv):     # sculture: vertici già in metri di gioco
        for f in F_: P = [V_[i] for i in f]; P = P if len(P) == 4 else [*P, P[2]]; I = f if len(f) == 4 else [*f, f[2]]; s.q[liv].append(dict(P=P, n=None, N=[N_[i] for i in I], t=T[tipo], c=tinta, wh=(1, 1), uv=[(0, 0)] * 4, k=0, r=False))
    # ---- muro con aperture: griglia unica di tagli, senza fessure
    def parete(s, m0, m1, y0, y1, tipo, tinta, ops=(), d=0., caso=0.):
        R = [(o['m'] - o['w'] / 2, o['m'] + o['w'] / 2, o['b'], o['h'] + o['r']) for o in ops if o['b'] < y1 and o['h'] + o['r'] > y0]
        fitto = lambda a, b, S: sorted({*S, *[a + (b - a) * i / max(1, math.ceil((b - a) / 2.4)) for i in range(max(1, math.ceil((b - a) / 2.4)) + 1)]})
        for liv in (0, 1):
            X = fitto(m0, m1, [round(v, 4) for r in R for v in (r[0] - .3, r[0], r[1], r[1] + .3) if m0 < v < m1]) if not liv else [m0, m1]; Y = fitto(y0, y1, [round(v, 4) for r in R for v in (r[2] - .3, r[2], r[3], r[3] + .3) if y0 < v < y1]) if not liv else [y0, y1]
            for a, b in zip(X, X[1:]):
                for c, e in zip(Y, Y[1:]):
                    if b - a < 1e-3 or e - c < 1e-3 or not liv and any(r[0] < (a + b) / 2 < r[1] and r[2] < (c + e) / 2 < r[3] for r in R): continue
                    s.pan(a, b, c, e, d, tipo, tinta, caso, liv, [(a + 1, c + 30), (b + 1, c + 30), (b + 1, e + 30), (a + 1, e + 30)])
        for o in ops:
            if o['r'] and y0 < o['h'] < y1:
                n = 10; g = lambda i: (o['m'] - o['w'] / 2 * math.cos(math.pi * i / n), o['h'] + o['r'] * math.sin(math.pi * i / n)); t = o['h'] + o['r']
                for i in range(n): (xa, ya), (xb, yb) = g(i), g(i + 1); s.quad([(xa, ya, d), (xb, yb, d), (xb, t, d), (xa, t, d)], (0, 0, 1), tipo, tinta, (1, 1), [(xa + 1, ya + 30), (xb + 1, yb + 30), (xb + 1, t + 30), (xa + 1, t + 30)], caso, 0)
    def fondo(s, o, tipo, tinta, d, liv, caso):     # ciò che chiude un'apertura, arco compreso
        a, b, y0, y1 = o['m'] - o['w'] / 2, o['m'] + o['w'] / 2, o['b'], o['h']; wh = (b - a, y1 + o['r'] - y0)
        if not o['r'] or liv: return s.pan(a, b, y0, y1 + o['r'] * (.8 if liv else 1), d, tipo, tinta, caso, liv)
        s.quad([(a, y0, d), (b, y0, d), (b, y1, d), (a, y1, d)], (0, 0, 1), tipo, tinta, wh, [(0, 0), (b - a, 0), (b - a, y1 - y0), (0, y1 - y0)], caso, liv); n = 10
        for i in range(n): x = [o['m'] - o['w'] / 2 * math.cos(math.pi * (i + k) / n) for k in (0, 1)]; y = [y1 + o['r'] * math.sin(math.pi * (i + k) / n) for k in (0, 1)]; s.quad([(x[0], y1, d), (x[1], y1, d), (x[1], y[1], d), (x[0], y[0], d)], (0, 0, 1), tipo, tinta, wh, [(x[0] - a, y1 - y0), (x[1] - a, y1 - y0), (x[1] - a, y[1] - y0), (x[0] - a, y[0] - y0)], caso, liv)
    def apri(s, o, R, muro, tm='intonaco'):          # spallette, serramento, cornice, davanzale, scuri
        a, b, c, e, inc, k, cs = o['m'] - o['w'] / 2, o['m'] + o['w'] / 2, o['b'], o['h'], o['inc'], o['k'], R.random(); tp, ti = dict(g=('specchio', lin(o.get('telaio', '#5d7f9e'))), f=('vetro', lin(o.get('telaio', '#8a7a66'))), v=('vetrina', (.05, .05, .055)), p=('portone', lin(o.get('legno', '#4a3626'))), s=('avvolgibile', lin(o.get('legno', '#7f8488'))), n=('metallo', (.012, .012, .013)), c=(tm, muro), i=('persiana', lin(o.get('scuri') or '#5b4636')))[k]
        if k in 'vs' and c < s.terra(o['m']): s.neg.append([round(o['m'], 2), o['w'], round(e + o['r'], 2)])      # vani di bottega: le insegne vere vanno qui sopra
        z = o.get('z', 0); s.fondo(o, tp, ti, z + .02 + (.02 if k == 'c' else 0), 1, cs); s.fondo(o, tp, ti, z - inc, 0, cs); sp = o.get('spalla', muro if tm == 'intonaco' else PEP); Tm = 'cemento' if tm == 'intonaco' else 'pietra'
        for m, n in ((a, 1), (b, -1)): s.quad([(m, c, z), (m, c, z - inc), (m, e, z - inc), (m, e, z)], (n, 0, 0), Tm, sp, (inc, e - c), liv=0)
        s.quad([(a, c, z), (b, c, z), (b, c, z - inc), (a, c, z - inc)], (0, 1, 0), Tm, sp, liv=0); N = 10 if o['r'] else 1
        for i in range(N): x = [o['m'] - o['w'] / 2 * math.cos(math.pi * (i + q) / N) for q in (0, 1)]; y = [e + o['r'] * math.sin(math.pi * (i + q) / N) for q in (0, 1)]; am = math.pi * (i + .5) / N; s.quad([(x[0], y[0], z), (x[1], y[1], z), (x[1], y[1], z - inc), (x[0], y[0], z - inc)], (math.cos(am) if o['r'] else 0, -math.sin(am) if o['r'] else -1, 0), Tm, sp, liv=0)
        tc, l, co = o.get('tc', PEP), o.get('l', .16), o.get('cor')
        if co:
            for m0, m1 in ((a - l, a), (b, b + l)): s.box(m0, m1, c, e, z, z + .07, 'pietra', tc, facce='fsd', liv=0); s.pan(m0, m1, c, e, z + .025, 'pietra', tc, 0, 1)
            if o['r']: s.ghiera(o, l * 1.1, z, .07, tc)
            else: s.box(a - l, b + l, e, e + l, z, z + .08, 'pietra', tc, liv=0); s.pan(a - l, b + l, e, e + l, z + .025, 'pietra', tc, 0, 1)
            t = e + l + o['r']; hw = (b - a) / 2 + l
            if co in ('tim', 'cur', 'pia'):
                s.cornice(a - l - .02, b + l + .02, t + .12, .14, .22, tc)
                if co == 'tim': s.timpano(o['m'], hw + .2, t + .26, hw * .52, .2, tc, False)
                if co == 'cur': s.timpano(o['m'], hw + .2, t + .26, hw * .5, .2, tc, True)
            if co in ('tim', 'cur') and o.get('mens', 1):
                for x in (a - l * .5, b + l * .5): s.box(x - .07, x + .07, t - .16, t + .13, z, z + .15, 'pietra', tc, liv=0)
        if o.get('dav', k in 'fi'): s.box(a - (l if co else .1) - .04, b + (l if co else .1) + .04, c - .11, c, z - .02, z + .16, 'pietra', tc, liv=0); s.pan(a - .2, b + .2, c - .11, c, z + .03, 'pietra', tc, 0, 1)
        if o.get('scuri') and k != 'i':              # persiane: aperte contro il muro, qualcuna socchiusa o chiusa
            col = lin(o['scuri']); hw = (b - a) / 2; st = R.random() if o.get('mossi', 1) else 0; ang = 3.02 if st < .7 else (1.75 if st < .82 else 0); of = .075 if co else .03
            for sg, h0 in ((1, a), (-1, b)):
                an = max(0, ang - (R.random() * .1 if ang else 0)); ca, sa = math.cos(an), math.sin(an); m2 = h0 + sg * hw * ca; d0 = z + (of if an > 1.2 else -.05); d2 = d0 + hw * sa
                S = [(h0, c + .02, d0), (m2, c + .02, d2), (m2, e - .02, d2), (h0, e - .02, d0)]; nn = (-sg * sa, 0, -ca) if an > 1.2 else (0, 0, 1)
                s.quad(S, nn, 'persiana', col, (hw, e - c - .04), None, cs, 0)
                if an > 1.2: s.quad(S, tuple(-v for v in nn), 'persiana', col, (hw, e - c - .04), None, cs, 0); s.pan(min(h0, h0 - sg * hw), max(h0, h0 - sg * hw), c, e, z + .04, 'persiana', col, cs, 1)
            if ang == 0: s.pan(a, b, c, e, z + .04, 'persiana', col, cs, 1)
        if o.get('grata'):
            for i in range(1, int((b - a) / .14)): x = a + (b - a) * i / int((b - a) / .14); s.box(x - .011, x + .011, c, e, z - .1, z - .078, 'metallo', FERRO, facce='fsd', liv=0)
            for i in range(1, max(2, int((e - c) / .5))): y = c + (e - c) * i / max(2, int((e - c) / .5)); s.box(a, b, y - .012, y + .012, z - .1, z - .075, 'metallo', FERRO, facce='fab', liv=0)
        if o.get('tenda'): H_ = e - .02; tt = lin(o['tenda']); s.quad([(a - .1, H_, .04), (b + .1, H_, .04), (b + .1, H_ - .6, 1.05), (a - .1, H_ - .6, 1.05)], (0, 1, .6), 'cemento', tt); s.quad([(a - .1, H_, .03), (b + .1, H_, .03), (b + .1, H_ - .62, 1.05), (a - .1, H_ - .62, 1.05)], (0, -1, -.6), 'cemento', tuple(v * .6 for v in tt)); s.box(a - .1, b + .1, H_ - .82, H_ - .6, 1.03, 1.06, 'cemento', tt, facce='fr')
    def timpano(s, m, hw, y, h, sp, tc, curvo):
        n = 10 if curvo else 2; f = (lambda t: h * math.sqrt(max(0, 1 - (2 * t - 1) ** 2)) if curvo else h * (1 - abs(2 * t - 1)))
        s.quad([(m - hw * .85, y, .05), (m + hw * .85, y, .05), (m, y + h * .85, .05), (m, y + h * .85, .05)], (0, 0, 1), 'pietra', tuple(v * .9 for v in tc))
        for i in range(n):
            a, b = i / n, (i + 1) / n; xa, xb, ya, yb = m - hw + 2 * hw * a, m - hw + 2 * hw * b, y + f(a), y + f(b); t = .13
            s.quad([(xa, ya, sp), (xb, yb, sp), (xb, yb + t, sp), (xa, ya + t, sp)], (0, 0, 1), 'pietra', tc); s.quad([(xa, ya + t, 0), (xb, yb + t, 0), (xb, yb + t, sp), (xa, ya + t, sp)], (ya - yb, abs(xb - xa), 0), 'pietra', tc); s.quad([(xa, ya, 0), (xb, yb, 0), (xb, yb, sp), (xa, ya, sp)], (yb - ya, -abs(xb - xa), 0), 'pietra', tc, liv=0)
            if curvo: s.quad([(xa, y, .05), (xb, y, .05), (xb, yb, .05), (xa, ya, .05)], (0, 0, 1), 'pietra', tuple(v * .9 for v in tc), liv=0)
    def ghiera(s, o, l, z, sp, tc, n=11, chiave=False):
        for i in range(n):
            t = [math.pi * (i + k) / n for k in (0, 1)]; P = lambda a, g: (o['m'] - (o['w'] / 2 + g) * math.cos(a), o['h'] + (o['r'] + g) * math.sin(a)); A, B, C, D = P(t[0], 0), P(t[1], 0), P(t[1], l), P(t[0], l); c = tuple(v * (.92 if i % 2 else 1.05) for v in tc); am = (t[0] + t[1]) / 2
            s.quad([(*A, z + sp), (*B, z + sp), (*C, z + sp), (*D, z + sp)], (0, 0, 1), 'pietra', c, liv=0); s.quad([(*D, z), (*C, z), (*C, z + sp), (*D, z + sp)], (-math.cos(am), math.sin(am), 0), 'pietra', c, liv=0); s.quad([(*A, z), (*B, z), (*B, z + sp), (*A, z + sp)], (math.cos(am), -math.sin(am), 0), 'pietra', c, liv=0)
        if chiave: s.box(o['m'] - .16, o['m'] + .16, o['h'] + o['r'] - .05, o['h'] + o['r'] + l + .12, z, z + sp + .1, 'pietra', tc, liv=0)
    def balcone(s, m0, m1, y, pr=.9, tinta='#b8b0a0', ferro=FERRO, mens=0, pietra=None):
        s.box(m0, m1, y - .14, y, 0, pr, 'pietra' if pietra else 'cemento', pietra or lin(tinta))
        for i in range(mens): x = m0 + .22 + (m1 - m0 - .44) * i / max(1, mens - 1); s.mensola(x, y - .14, .22, pr * .85, .55, pietra or lin(tinta))
        if pietra: s.balaustra([(m0 + .07, pr - .1), (m1 - .07, pr - .1)], y, .92, pietra); s.balaustra([(m0 + .09, .0), (m0 + .09, pr - .1)], y, .92, pietra); s.balaustra([(m1 - .09, .0), (m1 - .09, pr - .1)], y, .92, pietra); return
        for (ma, da), (mb, db) in (((m0 + .04, pr - .04), (m1 - .04, pr - .04)), ((m0 + .04, 0), (m0 + .04, pr - .04)), ((m1 - .04, 0), (m1 - .04, pr - .04))): l = math.dist((ma, da), (mb, db)); s.quad([(ma, y + .02, da), (mb, y + .02, db), (mb, y + 1.02, db), (ma, y + 1.02, da)], (1, 0, 0) if ma == mb else (0, 0, 1), 'ringhiera', ferro, (l, 1.))
        s.box(m0 + .02, m1 - .02, y + 1.0, y + 1.035, pr - .06, pr - .02, 'metallo', ferro, liv=0)
    def mensola(s, x, y, w, pr, h, tc):              # mensola a voluta
        pf = [(0, h), (pr * .35, h * .82), (pr * .7, h * .42), (pr, h * .3), (pr, 0)]
        for (d0, a), (d1, b) in zip(pf, pf[1:]): s.quad([(x - w / 2, y - a, d0), (x + w / 2, y - a, d0), (x + w / 2, y - b, d1), (x - w / 2, y - b, d1)], (0, -(d1 - d0) - .01, a - b + .01), 'pietra', tc, liv=0)
        for sg in (-1, 1):
            for (d0, a), (d1, b) in zip(pf, pf[1:]):
                if d1 > d0: s.quad([(x + sg * w / 2, y, d0), (x + sg * w / 2, y, d1), (x + sg * w / 2, y - b, d1), (x + sg * w / 2, y - a, d0)], (sg, 0, 0), 'pietra', tc, liv=0)
        s.box(x - w / 2, x + w / 2, y - h * .6, y, 0, pr * .8, 'pietra', tc, facce='fsdb', liv=1)
    def balaustra(s, S, y, h, tc, passo=.24, liv0=True):          # colonnine tornite fra zoccolo e corrimano
        (ma, da), (mb, db) = S; l = math.dist(*S); lat = abs(ma - mb) < 1e-6; w = .09
        def tr(y0, y1, w):
            if lat: s.box(ma - w, ma + w, y0, y1, da, db, 'pietra', tc)
            else: s.box(ma, mb, y0, y1, da - w, da + w, 'pietra', tc, facce='frsdab')
        tr(y, y + .12, w); tr(y + h - .13, y + h, w * 1.25); n = max(1, round(l / passo))
        for i in range(n):
            t = (i + .5) / n; m, d = ma + (mb - ma) * t, da + (db - da) * t; hh = h - .25
            if n > 7 and i % 7 == 6: s.box(m - .1, m + .1, y + .12, y + .12 + hh, d - .08, d + .08, 'pietra', tc, facce='frsd'); continue
            s.tornio(m, d, y + .12, [(.055, 0), (.03, hh * .12), (.075, hh * .38), (.032, hh * .72), (.055, hh)], tc, 6, liv=0)
        if lat: s.quad([(ma, y + .12, da), (ma, y + .12, db), (ma, y + h - .1, db), (ma, y + h - .1, da)], (1, 0, 0), 'pietra', tuple(v * .5 for v in tc), liv=1)
        else: s.pan(ma, mb, y + .12, y + h - .1, da, 'pietra', tuple(v * .5 for v in tc), 0, 1)
    def gronda(s, y, sp, tinta='#8a6b4f', tetto='#a8694a', travetti=True, m0=0., m1=None):
        m1 = s.L if m1 is None else m1; s.box(m0, m1, y - .14, y, 0, sp, 'cemento', lin(tinta), facce='fsdb'); s.quad([(m0, y + .26, -.6), (m1, y + .26, -.6), (m1, y, sp + .06), (m0, y, sp + .06)], (0, 1, .3), 'coppi', lin(tetto), (m1 - m0, 1.2))
        if travetti:
            for i in range(int((m1 - m0) / .6)): x = m0 + (i + .5) * .6; s.box(x - .05, x + .05, y - .27, y - .14, 0, sp - .08, 'cemento', lin('#5a4533'), facce='fsdb', liv=0)
        n = int((m1 - m0) / .22)
        for i in range(n): x = m0 + (i + .5) * (m1 - m0) / n; s.quad([(x - .08, y - .01, sp + .02), (x + .08, y - .01, sp + .02), (x + .05, y + .09, sp + .07), (x - .05, y + .09, sp + .07)], (0, 0, 1), 'coppi', lin(tetto), (.1, .1), liv=0)
    def pluviale(s, m, y1, d=.03, c='#6a4a3a'): s.box(m - .05, m + .05, s.terra(m) + .05, y1, d, d + .1, 'metallo', lin(c), facce='fsd', liv=0)
def ap(m, w, b, h, k='f', cor=None, r=0., inc=.24, **x): return dict(m=m, w=w, b=b, h=h, k=k, cor=cor, r=r, inc=inc, **x)
# ================= sculture: volumi fusi, scolpiti a rumore, alleggeriti
def fonde(parti, vox, rug=.0, fr=9, tri=1400):      # parti: (centro, raggi, rotazione z-y) in un telaio locale x avanti, y sinistra, z su
    bm = bmesh.new()
    for c, r, *a in parti:
        M = Matrix.Translation(c) @ (Matrix.Rotation(a[0], 4, 'Y') if a else Matrix()) @ Matrix.Diagonal((*r, 1)); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1, matrix=M)
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; sm = o.modifiers.new('l', 'SMOOTH'); sm.iterations = 2; bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='l')
    return o
def ritaglia(o, tri):
    d = o.modifiers.new('d', 'DECIMATE'); o.data.calc_loop_triangles(); d.ratio = min(1, tri / len(o.data.loop_triangles)); dg = bpy.context.evaluated_depsgraph_get(); m = o.evaluated_get(dg).to_mesh(); r = ([v.co.copy() for v in m.vertices], [tuple(f.vertices) for f in m.polygons], [v.normal.copy() for v in m.vertices]); o.modifiers.remove(d); return r
def leone(seduto=True):
    cx, cz = (.14, .84) if seduto else (.46, .96); sfere = lambda L: [((x, sg * y, z), r) for x, y, z, r in L for sg in ((-1, 1) if y else (1,))]
    if seduto: P = [((-.22, 0, .2), (.27, .23, .23)), ((-.08, 0, .4), (.2, .19, .34), .35), ((.06, 0, .52), (.16, .18, .24)), *sfere([(-.12, .2, .13, (.23, .09, .14)), (.08, .21, .035, (.13, .065, .045))]), ((.19, .12, .28), (.062, .066, .28)), ((.25, .12, .03), (.12, .075, .05)), ((.24, -.12, .36), (.06, .066, .2), .6), ((.38, -.13, .33), (.1, .07, .05)), ((-.46, .1, .05), (.16, .045, .045)), ((-.6, .02, .06), (.08, .06, .055))]
    else: P = [((-.05, 0, .62), (.5, .19, .2)), ((.36, 0, .66), (.22, .21, .27)), *sfere([(.4, .13, .32, (.075, .08, .32)), (.47, .13, .035, (.14, .085, .055)), (-.42, .14, .52, (.18, .11, .2)), (-.5, .14, .27, (.07, .075, .24)), (-.4, .14, .035, (.14, .085, .055))]), ((-.6, .1, .42), (.045, .045, .28)), ((-.6, .1, .14), (.07, .07, .09))]
    # testa: cranio, arcata, muso squadrato, mento; intorno la criniera a ciocche
    P += [((cx + .03, 0, cz), (.17, .145, .16)), ((cx + .13, 0, cz + .065), (.075, .12, .05)), ((cx + .16, 0, cz - .02), (.13, .068, .066)), ((cx + .265, 0, cz + .0), (.032, .05, .035)), ((cx + .16, 0, cz - .12), (.085, .06, .04)), *sfere([(cx + .2, .042, cz - .055, (.075, .052, .048)), (cx + .1, .1, cz - .03, (.08, .05, .07)), (cx - .02, .15, cz + .13, (.03, .05, .05))])]
    for g, (dx, r, n, k) in enumerate(((.02, .205, 13, .075), (-.08, .255, 14, .09), (-.17, .25, 12, .1))):
        for i in range(n):
            a = (i + .5 * (g % 2)) / n * math.tau; giu_ = max(0, -math.cos(a)); P.append(((cx + dx - .03 * giu_, r * math.sin(a) * .92, cz + r * math.cos(a) - .1 * giu_), (.075, k * .62, k * (1 + .7 * giu_)), .3))
    for i in range(9): P.append(((cx + .03 - .02 * (i // 3), .1 * (i % 3 - 1), cz - .27 - .11 * (i // 3)), (.07, .055, .1), .15))
    o = fonde(P, .017)
    for v in o.data.vertices:
        p = v.co.copy(); q = math.hypot(p.y, p.z - cz); viso = max(0, min(1, (p.x - cx - .06) / .06)) * max(0, min(1, (.2 - q) / .04)); g = max(0, min(1, 1.6 - ((p.x - cx + .06) / .26) ** 2 - (p.y / .3) ** 2 - ((p.z - cz + .14) / .42) ** 2)) * (1 - viso)
        a = math.atan2(p.y, p.z - cz + .02); v.co = p + v.normal * (.016 * g * math.sin(a * 24 + q * 34 + 3 * noise.noise(p * 6)) + .004 * noise.noise(p * 25))
        for ey in (-1, 1): v.co -= v.normal * .024 * math.exp(-((p - V((cx + .175, ey * .066, cz + .03))).length / .021) ** 2)                                  # occhi
        if p.x > cx + .13: v.co -= v.normal * .016 * math.exp(-((p.z - (cz - .088 + .1 * abs(p.y))) / .009) ** 2) * (abs(p.y) < .085)                                    # bocca
    return o
_L = {}
def metti(pz, nome, m, y, d, ang, k, tinta=PEPC, tri=(1300, 160)):     # ang nel telaio locale: 0 guarda +s, 90 guarda fuori
    if SOLO and not any(pz.nome.startswith(q) for q in SOLO): return      # prova parziale: niente sculture altrui
    if nome not in _L: _L[nome] = leone(nome == 'seduto') if nome in ('seduto', 'stante') else SCOL[nome]()
    for liv in (0, 1):
        VV, FF, NN = ritaglia(_L[nome], tri[liv]); c, s_ = math.cos(math.radians(ang)), math.sin(math.radians(ang)); f = lambda p: (p.x * c - p.y * s_, p.z, p.x * s_ + p.y * c)
        A = [pz.at(m + q[0] * k, y + q[1] * k, d + q[2] * k) for q in map(f, VV)]; N = [pz.dir(*f(n)) for n in NN]; pz.maglia(A, [t[::-1] for t in FF], N, 'pietra', tinta, liv)
def scudo():                                        # stemma con cartiglio e corona; x fuori dal muro, y di lato, z su
    P = [((0, 0, .5), (.09, .3, .42)), ((.1, 0, .52), (.07, .21, .3))] + [((.02, sg * a, h), (.08, r, r * 1.2)) for sg in (-1, 1) for a, h, r in ((.33, .82, .11), (.36, .45, .1), (.3, .12, .11), (.17, .02, .09))] + [((.03, 0, 1.0), (.09, .22, .06)), ((.03, 0, 1.12), (.08, .1, .09)), ((.03, .16, 1.09), (.06, .05, .08)), ((.03, -.16, 1.09), (.06, .05, .08)), ((0, 0, .02), (.08, .13, .1))]
    o = fonde(P, .022)
    for v in o.data.vertices: v.co += v.normal * .012 * noise.noise(v.co * 14)
    return o
def palma():
    P = [((0, 0, .5), (.05, .05, .5))] + [((.0, .28 * math.cos(a) * r, 1.05 + .24 * math.sin(a) * r), (.05, .13, .045), 0) for a in [i * math.pi / 5 for i in range(-1, 7)] for r in (.6, 1.1)]; return fonde(P, .025)
def chioma(tipo):
    def f():
        P = [((0, 0, .3 + i * .16), (.42 * (1 - i / 7.5),) * 2 + (.17,)) for i in range(7)] if tipo == 'cono' else [((0, 0, .42), (.42, .42, .4))]; P += [((.32 * math.cos(a), .32 * math.sin(a), -.02 - .1 * (i % 3)), (.17, .17, .2)) for i, a in enumerate([k * math.tau / 11 for k in range(11)])]
        o = fonde(P, .04)
        for v in o.data.vertices: v.co += v.normal * (.07 * noise.noise(v.co * 8) + .07 * noise.noise(v.co * 19) + .05 * rn_.random() ** 2)
        return o
    return f
rn_ = random.Random(5); SCOL = dict(scudo=scudo, palma=palma, cono=chioma('cono'), palla=chioma('palla'))
exec(compile(open(Q + '/landmark_luoghi.py').read(), 'landmark_luoghi.py', 'exec'))
exec(compile(open(Q + '/landmark_frazioni.py').read(), 'landmark_frazioni.py', 'exec'))
exec(compile(open(Q + '/landmark_buratti.py').read(), 'landmark_buratti.py', 'exec'))
exec(compile(open(Q + '/landmark_moderni.py').read(), 'landmark_moderni.py', 'exec'))
exec(compile(open(Q + '/landmark_questura.py').read(), 'landmark_questura.py', 'exec'))
exec(compile(open(Q + '/landmark_sancarluccio.py').read(), 'landmark_sancarluccio.py', 'exec'))
exec(compile(open(Q + '/landmark_sanpellegrino.py').read(), 'landmark_sanpellegrino.py', 'exec'))
exec(compile(open(Q + '/landmark_teatro.py').read(), 'landmark_teatro.py', 'exec'))
exec(compile(open(Q + '/landmark_rocca.py').read(), 'landmark_rocca.py', 'exec'))
exec(compile(open(Q + '/landmark_corso.py').read(), 'landmark_corso.py', 'exec'))
exec(compile(open(Q + '/landmark_100.py').read(), 'landmark_100.py', 'exec'))
exec(compile(open(Q + '/landmark_ospedale.py').read(), 'landmark_ospedale.py', 'exec'))
exec(compile(open(Q + '/landmark_frazioni_extra.py').read(), 'landmark_frazioni_extra.py', 'exec'))
exec(compile(open(Q + '/landmark_cimini.py').read(), 'landmark_cimini.py', 'exec'))
# ================= ombra ambiente: raggi sui pezzi di dettaglio pieno, più il suolo
ov, of = [], []
for p in PEZZI:
    for q in p.q[0]:
        if q['r'] or q['t'] in (T['persiana'], T['vetro'], T['specchio'], T['vetrina']): continue        # gli scuri accostati annerivano il muro fra una finestra e l'altra
        P = q['P'][:3] if q['P'][3] == q['P'][2] else q['P']; k = len(ov); ov += [B3(v) for v in P]; of.append(tuple(range(k, k + len(P))))
for d in SU.values():
    x0, z0, x1, z1 = d['z']; k = len(ov); w = x1 - x0 + 1; ov += [B3((x0 + i, d['h'][j][i], z0 + j)) for j in range(z1 - z0 + 1) for i in range(w)]; of += [(k + j * w + i, k + j * w + i + 1, k + (j + 1) * w + i + 1, k + (j + 1) * w + i) for j in range(z1 - z0) for i in range(w - 1)]
bv = BVHTree.FromPolygons(ov, of); rn = random.Random(3); RA = [V([rn.gauss(0, 1) for _ in range(3)]).normalized() for _ in range(36)]
def ombra(P, n, dist=1.8):
    s = w = 0
    for d in RA:
        k = n.dot(d)
        if k < 0: d = -d; k = -k
        w += k; h = bv.ray_cast(P + n * .02, d, dist); s += k * (1 if h[0] is None else h[3] / dist * .6)
    return s / w if w else 1.
memo = {}; tot = 0
for p in PEZZI:
    if SOLO and not any(p.nome.startswith(s) for s in SOLO): continue
    for liv in (0, 1):
        for nome, sel in (('p', False), ('r', True)):
            QQ = [q for q in p.q[liv] if q['r'] == sel]
            if not QQ: continue
            P, F, N, U0, D, AX, C = [], [], [], [], [], [], []
            for q in QQ:
                tri = q['P'][3] == q['P'][2]; I = range(3 if tri else 4); pts = [q['P'][i] for i in I]; k = len(P); F.append(tuple(range(k, k + len(pts)))); cen = sum((V(v) for v in pts), V((0, 0, 0))) / len(pts)
                for i in I:
                    v = pts[i]; n = V(q['N'][i] if q['N'] else q['n']).normalized(); nb = V((n.x, -n.z, n.y)); P.append(B3(v)); N.append(nb); u = q['uv'][i]; U0.append((u[0] / 64, u[1] / 64)); D.append((q['t'] / 16, q['wh'][0] / 64, q['wh'][1] / 64)); w = V(v).lerp(cen, .06) if q['n'] else V(v); ky = (tuple(round(c, 2) for c in w), tuple(round(c, 1) for c in nb))
                    if sel: ao = 1
                    else:
                        if ky not in memo: memo[ky] = ombra(V(B3(w)), nb)
                        ao = max(memo[ky], q.get('am') or (.62 if q['t'] == T['portone'] else .5 if q['t'] in (0, 13, 14) else .6 if q['t'] == T['pietra'] and q['wh'][1] > 1.8 else 0))
                    AX.append((ao, 0., min(1, max(0, q['k'])))); C.append(q['c'])
            me = bpy.data.meshes.new(f'{nome}{p.nome}_{liv}'); me.from_pydata(P, [], F); o = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(o); a = me.uv_layers.new(name='a')
            for l in me.loops: a.data[l.index].uv = U0[l.vertex_index]
            for nm, dt in (('_dati', D), ('_aux', AX), ('_tinta', C)): t = me.attributes.new(nm, 'FLOAT_VECTOR', 'POINT'); t.data.foreach_set('vector', np.array(dt, np.float32).ravel())
            me.normals_split_custom_set_from_vertices(N); nt = sum(len(f) - 2 for f in F); tot += nt * (liv == 0); print(o.name, 'triangoli', nt, flush=True)
            if nome == 'p' and liv == 0: c = V(p.at(p.L / 2, 0)); o['lm'] = json.dumps(dict(a=p.a, b=p.b, fronte=p.fronte, muro=p.muro, sol=p.sol, neg=p.neg, **(dict(arco=p.arco) if hasattr(p, 'arco') else {}), **(dict(verde=p.verde) if hasattr(p, 'verde') else {})))
print('totale livello pieno', tot, 'pezzi', len(PEZZI))
# Guardia anti-oggetti-volanti: verifica che nessun pezzo a terra (monumenti/edifici L100/Cim60) abbia la base sospesa oltre 1.5 m dal suolo
_sospesi = []
for p in PEZZI:
    if not p.q[0]: continue
    if p.nome.startswith(('L100', 'Cim60')):
        ys = [v[1] for q in p.q[0] for v in q['P']]
        mx, mz = (p.a[0] + p.b[0]) * .5, (p.a[1] + p.b[1]) * .5
        hs = suolo(mx, mz)
        if min(ys) - hs > 1.5:
            _sospesi.append((p.nome, round(min(ys), 2), round(hs, 2), round(mx, 1), round(mz, 1)))
assert not _sospesi, f'BLOCCO ESPORTAZIONE: pezzi sospesi sopra il suolo! {_sospesi}'
for o in list(bpy.data.objects):
    if o.name[0] == 's' and '_' not in o.name: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_materials='NONE', export_normals=True, export_texcoords=True, export_attributes=True, export_extras=True)
