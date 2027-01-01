# I 100 Landmark di Viterbo (abbinati 1:1 ai 100 posti da scoprire in src/luoghi.js) + palazzi visibili nelle foto di riferimento.
# Letto da landmark.py dopo landmark_corso.py.
# Evita qualsiasi duplicazione con i landmark già modellati in landmark_luoghi/frazioni/buratti/moderni/questura/sancarluccio/sanpellegrino/teatro/rocca/corso.

_LUOGHI_100 = json.load(open(os.path.join(Q, 'luoghi_100.json')))
_PEP_100 = lin('#8c8375')
_PEP_SC100 = lin('#645d53')
_INT_100 = ['#e2cca6', '#d8b78b', '#e7d9bd', '#ce9e78', '#d5be96']
_BRONZO = lin('#4b473a')
_STAZ_COL = lin('#e4cda2')

# Raccogli tutte le strade per orientare ogni landmark verso la via principale più vicina
_strade_100 = []
for _s in _carta['strade']:
    _pts = _dec(_s[12])
    for _i in range(len(_pts) - 1):
        _strade_100.append((_pts[_i], _pts[_i + 1]))

def _ha_gia_pezzo(x, z, r=14.0):
    for _p in PEZZI:
        pmx, pmz = (_p.a[0] + _p.b[0]) * .5, (_p.a[1] + _p.b[1]) * .5
        if math.hypot(x - pmx, z - pmz) < r:
            return True
    return False

def _trova_edificio(x, z, max_d=28.0):
    best = None; bd = max_d
    for _idx, _ed in enumerate(_carta['edifici']):
        _poly = _dec(_ed[0][0])
        if len(_poly) < 3: continue
        if math.hypot(_poly[0][0] - _poly[-1][0], _poly[0][1] - _poly[-1][1]) < 0.05: _poly.pop()
        if len(_poly) < 3: continue
        _cx = sum(p[0] for p in _poly) / len(_poly); _cz = sum(p[1] for p in _poly) / len(_poly)
        _d = math.hypot(_cx - x, _cz - z)
        if _d < bd:
            bd = _d; best = (_idx, _ed, _poly, _cx, _cz)
    return best

def _lato_fronte(poly):
    # Sceglie il lato del poligono lungo [4.5..34 m] più vicino a una strada (o il lato più lungo)
    best = None; best_score = 1e9
    for _i in range(len(poly)):
        _a, _b = poly[_i], poly[(_i + 1) % len(poly)]
        _L = math.hypot(_b[0] - _a[0], _b[1] - _a[1])
        if _L < 4.5 or _L > 38.0: continue
        _mx, _mz = (_a[0] + _b[0]) * .5, (_a[1] + _b[1]) * .5
        _md = 40.0
        for _sa, _sb in _strade_100:
            if abs(_sa[0] - _mx) > 45 and abs(_sb[0] - _mx) > 45: continue
            if abs(_sa[1] - _mz) > 45 and abs(_sb[1] - _mz) > 45: continue
            _d, _, _ = _dist_seg(_mx, _mz, _sa, _sb)
            if _d < _md: _md = _d
        _sc = _md - min(_L, 20.0) * .18
        if _sc < best_score:
            best_score = _sc; best = (_a, _b, _L)
    if not best: return None
    _a, _b, _L = best
    _mx, _mz = (_a[0] + _b[0]) * .5, (_a[1] + _b[1]) * .5
    _ux, _uz = (_b[0] - _a[0]) / _L, (_b[1] - _a[1]) / _L
    _nx, _nz = -_uz, _ux
    if _in_poly(_mx + _nx * .35, _mz + _nz * .35, poly):
        _a, _b = _b, _a
    return (_a, _b, _L)

_n100 = 0
for _li, _item in enumerate(_LUOGHI_100):
    _x, _z, _cat, _nm = _item['x'], _item['z'], _item['cat'], _item['n']
    if _x is None or _z is None: continue
    # Fuori dalla griglia principale viterbo-terreno (-1760..1660, -1960..1660): salta (frazioni già in landmark_frazioni.py)
    if not (-1700 <= _x <= 1600 and -1900 <= _z <= 1600): continue
    if _ha_gia_pezzo(_x, _z, 13.0): continue
    # Escludi piazze/monumenti già arredati in JS (Piazza del Gesù, Piazza della Morte, Piazza San Pellegrino, Sacrario / Monumento ai Caduti, Fontana Grande)
    if any(k in _nm.lower() for k in ('piazza del ges', 'piazza della morte', 'san pellegrino', 'sacrario', 'monumento ai caduti', 'fontana grande')):
        continue

    _R1 = random.Random(50000 + _li * 31)

    if _cat == 'monumento':
        # Monumento / stele / fontana su basamento in peperino (solo se lontano dalle corsie stradali!)
        _md_str = 99.0
        for _sa, _sb in _strade_100:
            if abs(_sa[0] - _x) > 25 and abs(_sb[0] - _x) > 25: continue
            if abs(_sa[1] - _z) > 25 and abs(_sb[1] - _z) > 25: continue
            _d, _, _ = _dist_seg(_x, _z, _sa, _sb)
            if _d < _md_str: _md_str = _d
        if _md_str < 3.6: continue
        _p = Pezzo(f'L100M{_n100}', (_x - 1.2, _z), (_x + 1.2, _z), None, fronte=False)
        _ym = suolo(_x, _z) - .05
        _is_sfera = 'sfera' in _nm.lower()
        # Gradoni + basamento in peperino + elemento monumentale (sfera bronzea / obelisco / stele)
        _p.box(-.2, 2.6, _ym, _ym + .28, -1.4, 1.4, 'pietra', _PEP_100)
        _p.box(.2, 2.2, _ym + .28, _ym + .56, -1.0, 1.0, 'pietra', _PEP_100)
        if _is_sfera:
            _p.tornio(1.2, 0, _ym + .56, [(.55, 0), (.40, .8), (.85, 1.35), (1.05, 1.95), (.98, 2.55), (.62, 3.05), (.12, 3.25)], _BRONZO, 12, tipo='metallo', liv=0)
            _p.box(.4, 2.0, _ym + .56, _ym + 3.6, -.8, .8, 'metallo', _BRONZO, liv=1)
        else:
            _p.box(.55, 1.85, _ym + .56, _ym + 2.35, -.65, .65, 'pietra', _PEP_SC100)
            _p.tornio(1.2, 0, _ym + 2.35, [(.52, 0), (.38, 1.8), (.22, 3.2), (.04, 3.7)], _PEP_100, 8, tipo='pietra', liv=0)
            _p.box(.85, 1.55, _ym + 2.35, _ym + 5.6, -.35, .35, 'pietra', _PEP_100, liv=1)
        _p.solido(-.1, 2.5, _ym, _ym + 2.5, -1.3, 1.3)
        _n100 += 1
        continue

    _found = _trova_edificio(_x, _z, 26.0)
    if not _found: continue
    _idx, _ed, _poly, _cx, _cz = _found
    _fr = _lato_fronte(_poly)
    if not _fr: continue
    _a, _b, _L = _fr
    if _gia_modellato(_a, _b): continue
    _y0 = _ed[1] / 10.0 - _base_elev
    _top = _ed[2] / 10.0 - _base_elev
    if _top - _y0 < 4.5: continue

    _g = min(suolo(_a[0], _a[1]), suolo(_b[0], _b[1])) - .35
    _yp = max(suolo(_a[0], _a[1]), suolo(_b[0], _b[1]))
    if _top - _yp < 4.0: _top = _yp + 8.5

    if _cat == 'chiesa':
        # Chiesa viterbese 1:1: facciata in peperino o intonaco con lesene, portale monumentale ad arco, rosone centrale e timpano/campanile a vela
        _pietra_ch = (_li % 3 != 0)
        _col_c = _PEP_100 if _pietra_ch else lin(_R1.choice(_INT_100))
        _p = Pezzo(f'L100C{_n100}', _a, _b, None if _pietra_ch else _R1.choice(_INT_100))
        _mc = _L * .5
        _pw = min(2.4, _L * .28)
        _ops = [ap(_mc, _pw, _g, _yp + 3.4, 'p', r=_pw * .48, inc=.45, dav=0, cor='semplice', tc=_PEP_SC100, l=.26)]
        _p.parete(0, _L, _g, _top, 'pietra' if _pietra_ch else 'intonaco', _col_c, _ops)
        _p.apri(_ops[0], _R1, _col_c)
        _p.ghiera(_ops[0], .30, 0, .16, _PEP_SC100, 14)
        # Lesene angolari in peperino
        for _ml in (.35, _L - .35):
            _p.box(_ml - .35, _ml + .35, _g, _top, 0, .18, 'pietra', _PEP_SC100, facce='fsd')
        # Rosone circolare centrale in pietra scolpita (se la facciata è abbastanza alta)
        if _top - _yp > 7.5:
            _yr = _yp + (_top - _yp) * .64
            _rr = min(1.15, _L * .12)
            _p.ghiera(ap(_mc, _rr * 2, _yr - _rr, _yr, r=_rr), .22, 0, .14, _PEP_SC100, 14)
            _p.box(_mc - _rr * .7, _mc + _rr * .7, _yr - _rr * .7, _yr + _rr * .7, -.08, .04, 'vetro', lin('#242a32'), liv=0)
        # Cornicione e campanile a vela sulla sommità
        _p.cornice(0, _L, _top, .42, .45, _PEP_SC100, giro=False)
        if _L > 7.0:
            _p.box(_mc - 1.3, _mc + 1.3, _top + .42, _top + 2.8, -.28, .08, 'pietra', _PEP_100, liv=0)
            _p.box(_mc - .45, _mc + .45, _top + .9, _top + 2.1, -.32, .12, 'metallo', lin('#1d1e20'), liv=0)
        _n100 += 1

    elif _cat == 'torre':
        # Torre medievale viterbese in conci di peperino con feritoie e merlatura/mensole
        _p = Pezzo(f'L100T{_n100}', _a, _b, None)
        _ops = [ap(_L * .5, 1.2, _g, _yp + 2.4, 'p', r=.55, inc=.35, dav=0, cor='semplice', tc=_PEP_SC100, l=.20)]
        for _yf in range(int(_yp + 5), int(_top - 1.5), 4):
            _ops.append(ap(_L * .5, .42, _yf, _yf + 1.05, inc=.32, cor='semplice', tc=_PEP_SC100, l=.10))
        _p.parete(0, _L, _g, _top, 'pietra', _PEP_100, _ops)
        for _o in _ops: _p.apri(_o, _R1, _PEP_100)
        _p.cornice(0, _L, _top - .3, .36, .34, _PEP_SC100, giro=False)
        _n100 += 1

    else:
        # Palazzo nobiliare / Stazione / Edificio storico dei 100 luoghi: basamento bugnato in peperino, portale ad arco, marcapiano, finestre incorniciate e cornicione
        _col_h = '#e4cda2' if _cat == 'stazione' else _R1.choice(_INT_100)
        _col_l = lin(_col_h)
        _p = Pezzo(f'L100P{_n100}', _a, _b, _col_h)
        _n_assi = max(2, min(9, int(round(_L / 3.2))))
        _passo = _L / _n_assi
        _y_pt = _yp + 3.85
        _ops_pt = []
        for _k in range(_n_assi):
            _mc = (_k + .5) * _passo
            _is_port = (_k == _n_assi // 2)
            _w = min(_passo * .64, 1.9 if _is_port else 1.35)
            _ops_pt.append(ap(_mc, _w, _g, _yp + (3.05 if _is_port else 2.5), 'p' if _is_port else 'v', r=_w * .45 if _is_port else 0, inc=.38, dav=0, cor='semplice', tc=_PEP_SC100, l=.22))
        _n_piani = max(1, min(3, int((_top - _y_pt) / 3.2)))
        _hp = (_top - _y_pt) / max(1, _n_piani)
        _ops_up = []
        for _pl in range(_n_piani):
            _yb = _y_pt + _pl * _hp + .75
            _yt = min(_top - .5, _yb + min(1.9, _hp * .58))
            if _yt - _yb < .9: continue
            for _k in range(_n_assi):
                _ops_up.append(ap((_k + .5) * _passo, 1.18, _yb, _yt, inc=.24, scuri='#3b2d22', cor='semplice', tc=_PEP_100, l=.16))
        _p.parete(0, _L, _g, _y_pt, 'pietra', _PEP_SC100, _ops_pt)
        _p.parete(0, _L, _y_pt, _top, 'intonaco', _col_l, _ops_up)
        for _o in _ops_pt + _ops_up: _p.apri(_o, _R1, _col_l)
        _p.box(-.08, _L + .08, _y_pt - .16, _y_pt + .12, 0, .24, 'pietra', _PEP_SC100)
        _p.cornice(0, _L, _top, .45, .52, _PEP_SC100, giro=False)
        _p.gronda(_top + .45, .48, '#554437', '#946245')
        _n100 += 1

print(f'landmark_100: {_n100} nuovi landmark 3D scolpiti per completare i 100 posti da scoprire', flush=True)

# ---------------- PALAZZI VISIBILI NELLE FOTO REALI ESTRATTE (manifest.json) ----------------
_man_path = os.path.expanduser('~/.cache/viterbo-lavoro/riferimenti/manifest.json')
_nfoto = 0
if os.path.exists(_man_path):
    try:
        _man = json.load(open(_man_path))
        _pose_foto = []
        for _lu in _man.get('luoghi', []):
            for _ps in _lu.get('pose', []):
                if _ps.get('foto') and _ps.get('x') is not None and _ps.get('z') is not None:
                    _az = math.radians(_ps.get('azimuth', 0))
                    # Punto di mira ~14 m davanti alla camera fotografica reale
                    _pose_foto.append((_ps['x'] + math.sin(_az) * 14.0, _ps['z'] - math.cos(_az) * 14.0))
        for _pi, (_fx, _fz) in enumerate(_pose_foto):
            if not (-1700 <= _fx <= 1600 and -1900 <= _fz <= 1600): continue
            if _ha_gia_pezzo(_fx, _fz, 11.0): continue
            _found = _trova_edificio(_fx, _fz, 18.0)
            if not _found: continue
            _idx, _ed, _poly, _cx, _cz = _found
            _fr = _lato_fronte(_poly)
            if not _fr: continue
            _a, _b, _L = _fr
            if _gia_modellato(_a, _b): continue
            _y0 = _ed[1] / 10.0 - _base_elev
            _top = _ed[2] / 10.0 - _base_elev
            if _top - _y0 < 5.0 or _top - _y0 > 22.0: continue
            _g = min(suolo(_a[0], _a[1]), suolo(_b[0], _b[1])) - .35
            _yp = max(suolo(_a[0], _a[1]), suolo(_b[0], _b[1]))
            if _top - _yp < 4.5: continue
            _Rf = random.Random(70000 + _idx * 19 + _pi)
            _col_h = _Rf.choice(_INT_100); _col_l = lin(_col_h)
            _p = Pezzo(f'LFoto{_nfoto}', _a, _b, _col_h)
            _n_assi = max(2, min(7, int(round(_L / 3.1))))
            _passo = _L / _n_assi; _y_pt = _yp + 3.65
            _ops_pt = [ap((_k + .5) * _passo, min(_passo * .62, 1.8 if _k == 0 else 1.45), _g, _yp + (2.75 if _k == 0 else 2.45), 'p' if _k == 0 else 'v', r=.55 if _k == 0 else 0, inc=.34, dav=0, cor='semplice', tc=_PEP_SC100, l=.20) for _k in range(_n_assi)]
            _n_piani = max(1, min(3, int((_top - _y_pt) / 3.15))); _hp = (_top - _y_pt) / max(1, _n_piani)
            _ops_up = []
            for _pl in range(_n_piani):
                _yb = _y_pt + _pl * _hp + .75; _yt = min(_top - .45, _yb + min(1.85, _hp * .56))
                if _yt - _yb < .9: continue
                for _k in range(_n_assi): _ops_up.append(ap((_k + .5) * _passo, 1.12, _yb, _yt, inc=.22, scuri='#3b2d22', cor='semplice', tc=_PEP_100, l=.14))
            _p.parete(0, _L, _g, _y_pt, 'pietra', _PEP_100, _ops_pt)
            _p.parete(0, _L, _y_pt, _top, 'intonaco', _col_l, _ops_up)
            for _o in _ops_pt + _ops_up: _p.apri(_o, _Rf, _col_l)
            _p.box(-.06, _L + .06, _y_pt - .14, _y_pt + .10, 0, .20, 'pietra', _PEP_100)
            _p.gronda(_top + .08, .46, '#584638', '#966446')
            _nfoto += 1
    except Exception as _ex:
        print('landmark_100 foto warn:', _ex, flush=True)
print(f'landmark_100 foto: {_nfoto} ulteriori fronti da foto reali modellati in 3D', flush=True)
