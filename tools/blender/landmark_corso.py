# Corso Italia & Via dell'Orologio Vecchio (Digital Twin 1:1):
# Estrae i fronti stradali reali da viterbo-carta.bin non ancora coperti da landmark_luoghi.py / landmark_sancarluccio.py / landmark_teatro.py.
# - Corso Italia: vetrine storiche incorniciate in peperino, tendoni sobri, balconi con ringhiera in ferro battuto, intonaci caldi viterbesi e marcapiano.
# - Via dell'Orologio Vecchio: basamenti e facciate medievali in peperino a faccia-vista, portali ad arco di botteghe/osterie, cornici in pietra e gronde in legno.

_VIE_CO = {'corso italia', 'via orologio vecchio'}
_segs_co = []
for _s in _carta['strade']:
    _nm = (_s[0] or '').lower()
    if _nm not in _VIE_CO:
        continue
    _pts = _dec(_s[12])
    for _i in range(len(_pts) - 1):
        _segs_co.append((_pts[_i], _pts[_i + 1], _nm))

_INT_CO = ['#dfc9a3', '#d4b386', '#e4d5b7', '#c99b76', '#d8c29e', '#cca87e']
_TEND_CO = ['#ebe4d3', '#6b2e2a', '#2e473b', '#2b3a52', '#8c6d46']
_SCURI_CO = ['#3d2e22', '#2f3d30', '#4a3628', '#332d28']
_PEP_CO = lin('#8c8272')

_n_co = 0
for _idx, _ed in enumerate(_carta['edifici']):
    _poly = _dec(_ed[0][0])
    if len(_poly) < 3:
        continue
    if math.hypot(_poly[0][0] - _poly[-1][0], _poly[0][1] - _poly[-1][1]) < 0.05:
        _poly.pop()
    if len(_poly) < 3:
        continue
    _cx = sum(p[0] for p in _poly) / len(_poly)
    _cz = sum(p[1] for p in _poly) / len(_poly)
    # Bounding box Corso Italia + Via dell'Orologio Vecchio
    if not (-95.0 <= _cx <= 245.0 and -365.0 <= _cz <= 125.0):
        continue
    # Escludi edifici già modellati su Piazza delle Erbe e Teatro dell'Unione
    if (math.hypot(_cx + 67, _cz + 8) < 16) or (math.hypot(_cx - 120, _cz + 360) < 25):
        continue
    _y0 = _ed[1] / 10.0 - _base_elev
    _top = _ed[2] / 10.0 - _base_elev
    _H = _top - _y0
    if _H < 5.2 or _H > 22.0:
        continue

    for _i in range(len(_poly)):
        _a, _b = _poly[_i], _poly[(_i + 1) % len(_poly)]
        _L = math.hypot(_b[0] - _a[0], _b[1] - _a[1])
        if _L < 5.2 or _L > 34.0:
            continue
        _mx, _mz = (_a[0] + _b[0]) * .5, (_a[1] + _b[1]) * .5
        # Trova la strada più vicina tra Corso Italia e Via Orologio Vecchio
        _best_d, _best_nm = 999.0, ''
        for _sa, _sb, _snm in _segs_co:
            _d, _, _ = _dist_seg(_mx, _mz, _sa, _sb)
            if _d < _best_d:
                _best_d, _best_nm = _d, _snm
        if _best_d > 7.5:
            continue
        if _gia_modellato(_a, _b):
            continue

        # Orienta la normale verso la strada (fuori dal poligono)
        _ux, _uz = (_b[0] - _a[0]) / _L, (_b[1] - _a[1]) / _L
        _nx, _nz = -_uz, _ux
        if _in_poly(_mx + _nx * .35, _mz + _nz * .35, _poly):
            _a, _b = _b, _a
            _ux, _uz = -_ux, -_uz
            _nx, _nz = -_nx, -_nz

        _Rc = random.Random(30000 + _idx * 17 + _i)
        _is_oro = (_best_nm == 'via orologio vecchio')
        _col_hex = _Rc.choice(_INT_CO)
        _p = Pezzo(f'Co{_n_co}', _a, _b, None if _is_oro and _Rc.random() < .55 else _col_hex)
        _n_co += 1
        _g = min(_p.terra(m, .4) for m in (1.0, _L * .5, _L - 1.0)) - .35
        _yp = max(_p.terra(m, .4) for m in (1.0, _L * .5, _L - 1.0))
        _h_eff = _top - _yp
        if _h_eff < 4.5:
            continue
        _scuro = _Rc.choice(_SCURI_CO)
        _tenda = _Rc.choice(_TEND_CO) if not _is_oro and _Rc.random() < .65 else None
        _n_assi = max(2, min(8, int(round(_L / (3.1 if not _is_oro else 2.8)))))
        _passo = _L / _n_assi

        # Piano terra: vetrine commerciali incorniciate in peperino su Corso Italia; archi/botteghe in peperino su Via dell'Orologio Vecchio
        _ops_pt = []
        for _k in range(_n_assi):
            _mc = (_k + .5) * _passo
            if _is_oro:
                # Portali ad arco ribassato / tutto sesto in peperino
                _w = min(_passo * .62, 1.85 if _k % 2 == 0 else 1.25)
                _ops_pt.append(ap(_mc, _w, _g, _yp + (2.75 if _k % 2 == 0 else 2.35), 'n' if _k % 2 == 0 else 'p', r=_w * .45, inc=.35, dav=0, cor='semplice', tc=_PEP_CO, l=.20))
            else:
                # Vetrine storiche di Corso Italia con sopraluce e tendone sobrio
                _is_port = (_k == 0 and _n_assi >= 3)
                _w = min(_passo * .68, 1.35 if _is_port else 2.15)
                _ops_pt.append(ap(_mc, _w, _g, _yp + (2.65 if _is_port else 2.85), 'p' if _is_port else 'v', r=_w * .42 if _is_port else 0, inc=.32, dav=0, cor='semplice', tc=_PEP_CO, l=.22, tenda=None if _is_port else _tenda))

        # Piani superiori (2 o 3 piani in base all'altezza reale)
        _y_pt = _yp + 3.65
        _n_piani = max(1, min(3, int((_top - _y_pt) / 3.15)))
        _hp = (_top - _y_pt) / max(1, _n_piani)
        _ops_up = []
        for _pl in range(_n_piani):
            _yb = _y_pt + _pl * _hp + .75
            _yt = min(_top - .45, _yb + min(1.85, _hp * .56))
            if _yt - _yb < .95:
                continue
            for _k in range(_n_assi):
                _mc = (_k + .5) * _passo
                _ops_up.append(ap(_mc, 1.12, _yb, _yt, inc=.22, scuri=_scuro, cor='semplice', tc=_PEP_CO, l=.14))

        # Pareti: basamento in peperino a vista (su Via Orologio Vecchio spesso tutta la facciata in peperino!)
        _tutta_pietra = _is_oro and (_idx % 2 == 0)
        _col_up = lin(_col_hex)
        _p.parete(0, _L, _g, _y_pt, 'pietra', _PEP_CO, _ops_pt)
        _p.parete(0, _L, _y_pt, _top, 'pietra' if _tutta_pietra else 'intonaco', _PEP_CO if _tutta_pietra else _col_up, _ops_up)
        for _o in _ops_pt + _ops_up:
            _p.apri(_o, _Rc, _PEP_CO if _tutta_pietra else _col_up)
        # Marcapiano in peperino sopra il piano terra
        _p.box(-.06, _L + .06, _y_pt - .14, _y_pt + .10, 0, .20, 'pietra', _PEP_CO)
        # Balconcini in ferro battuto al 1° piano su Corso Italia (1 ogni 2 edifici)
        if not _is_oro and _n_piani >= 1 and _idx % 2 == 0 and _n_assi >= 3:
            _mb = (_n_assi // 2 + .5) * _passo
            _p.balcone(_mb - 1.15, _mb + 1.15, _y_pt + .52, pr=.68, tinta='#8c8272', mens=2)
        _p.gronda(_top + .08, .46, '#584638', '#966446')
print(f'landmark_corso: {_n_co} fronti costruiti su Corso Italia e Via Orologio Vecchio', flush=True)
