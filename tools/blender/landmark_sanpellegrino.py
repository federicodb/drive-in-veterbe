# Quartiere San Pellegrino fino a Borgolungo (Via San Pellegrino, Via Borgolungo, Via del Borgolungo).
# Letto da landmark.py dopo landmark_sancarluccio.py.
# Estrae i fronti stradali esatti dalla carta regionale (public/data/viterbo-carta.bin) evitando ogni edificio già modellato
# in landmark_sancarluccio.py, in src/pellegrino.js (Piazza San Pellegrino) e gli edifici a ponte/arco che scavalcano il vicolo.
import gzip as _gz, struct as _st

_ROOT = os.path.abspath(os.path.join(Q, '../..'))
_tb = _gz.decompress(open(os.path.join(_ROOT, 'public/data/viterbo-terreno.bin'), 'rb').read())
_hlen = _st.unpack_from('<I', _tb, 0)[0]
_base_elev = json.loads(_tb[4:4 + _hlen].decode('utf-8'))['base']
_carta = json.loads(_gz.decompress(open(os.path.join(_ROOT, 'public/data/viterbo-carta.bin'), 'rb').read()).decode('utf-8'))
_sc = _carta['s']

def _dec(arr):
    out, x, z = [], 0, 0
    for i in range(0, len(arr), 2):
        x += arr[i]; z += arr[i + 1]; out.append((x / _sc, z / _sc))
    return out

_VIE_SP = {'via san pellegrino', 'via borgolungo', 'via del borgolungo'}
_segs = []
_str_pts = []
for _s in _carta['strade']:
    if (_s[0] or '').lower() not in _VIE_SP:
        continue
    _pts = _dec(_s[12])
    _str_pts.extend(_pts)
    for _i in range(len(_pts) - 1):
        _segs.append((_pts[_i], _pts[_i + 1], _s[0]))

def _dist_seg(px, pz, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dz * dz or 1.0
    t = max(0.0, min(1.0, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2))
    qx, qz = a[0] + dx * t, a[1] + dz * t
    return math.hypot(px - qx, pz - qz), qx, qz

def _in_poly(x, z, poly):
    ins, n = False, len(poly)
    j = n - 1
    for i in range(n):
        xi, zi = poly[i]; xj, zj = poly[j]
        if ((zi > z) != (zj > z)) and (x < (xj - xi) * (z - zi) / ((zj - zi) or 1e-9) + xi):
            ins = not ins
        j = i
    return ins

def _gia_modellato(a, b):
    mx, mz = (a[0] + b[0]) * .5, (a[1] + b[1]) * .5
    for _p in PEZZI:
        pmx, pmz = (_p.a[0] + _p.b[0]) * .5, (_p.a[1] + _p.b[1]) * .5
        if math.hypot(mx - pmx, mz - pmz) < 2.2:
            return True
    return False

# Palette autentiche del quartiere San Pellegrino (conci di peperino) e Borgolungo (peperino + intonaci storici viterbesi)
_PIETRE_SP = [('#958976', '#827766', '#a49883'), ('#8d8373', '#7a7163', '#9d9382'), ('#9c8e78', '#897b67', '#aa9c86')]
_INTONACI_BL = ['#c9a476', '#bf8a64', '#d4be98', '#b88c6c', '#ccad84']
_SCURI_SP = ['#4a3728', '#3c4a38', '#563e2c', '#3d342b']
_LEGNI_SP = ['#3b2a1e', '#2f2219', '#4a3525']

_n_sp = 0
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
    # Escludi Piazza San Carluccio (già in landmark_sancarluccio.py) e Piazza San Pellegrino (già in src/pellegrino.js)
    if _cx < -208.0 or (-136.0 <= _cx <= -92.0 and 416.0 <= _cz <= 458.0):
        continue
    # Escludi edifici fuori dalla griglia suolo spel
    if not (-214.0 <= _cx <= -22.0 and 366.0 <= _cz <= 558.0):
        continue
    # Escludi edifici a ponte/arco che scavalcano la via
    if any(_in_poly(sx_, sz_, _poly) for sx_, sz_ in _str_pts):
        continue

    _y0 = _ed[1] / 10.0 - _base_elev
    _top = _ed[2] / 10.0 - _base_elev
    if _top - _y0 < 3.6:
        continue

    for _i in range(len(_poly)):
        _a, _b = _poly[_i], _poly[(_i + 1) % len(_poly)]
        _L = math.hypot(_b[0] - _a[0], _b[1] - _a[1])
        if _L < 3.5 or _L > 26.0:
            continue
        _mx, _mz = (_a[0] + _b[0]) * .5, (_a[1] + _b[1]) * .5
        if not (-213.0 <= _a[0] <= -22.0 and -213.0 <= _b[0] <= -22.0 and 367.0 <= _a[1] <= 558.0 and 367.0 <= _b[1] <= 558.0):
            continue
        _bd, _qx, _qz, _via = 1e9, 0.0, 0.0, ''
        for _s0, _s1, _vn in _segs:
            _d, _tx, _tz = _dist_seg(_mx, _mz, _s0, _s1)
            if _d < _bd:
                _bd, _qx, _qz, _via = _d, _tx, _tz, _vn
        if _bd > 8.5:
            continue
        # Orientazione: n = (-u_z, u_x) deve guardare verso la strada e lontano dal centro dell'edificio
        _ux, _uz = (_b[0] - _a[0]) / _L, (_b[1] - _a[1]) / _L
        _nx, _nz = -_uz, _ux
        _pA, _pB = _a, _b
        if (_qx - _mx) * _nx + (_qz - _mz) * _nz < 0:
            _pA, _pB = _b, _a
            _nx, _nz = -_nx, -_nz
        if (_cx - _mx) * _nx + (_cz - _mz) * _nz > 0.15:
            continue
        if _gia_modellato(_pA, _pB):
            continue

        _n_sp += 1
        _R = random.Random(_idx * 97 + _i * 17 + 13)
        _is_sp = (_via.lower() == 'via san pellegrino') or (_mx < -80.0)
        _usa_pietra = _is_sp or (_R.random() < 0.42)
        _pal = _PIETRE_SP[_idx % len(_PIETRE_SP)]
        _m_hex = _pal[0] if _usa_pietra else _INTONACI_BL[_idx % len(_INTONACI_BL)]
        _tm = 'conci' if _usa_pietra else 'intonaco'
        _tinta = lin(_m_hex)
        _tc_cor = lin(_pal[2])
        _zoc_c = lin(_pal[1])

        _p = Pezzo(f'Sp{_n_sp:03d}', (round(_pA[0], 2), round(_pA[1], 2)), (round(_pB[0], 2), round(_pB[1], 2)), _m_hex)
        _g = giu(_p)
        _yt = _p.terra(_p.L * .5, .4)
        _h_eff = _top - _yt
        if _h_eff < 3.4:
            PEZZI.pop()
            _n_sp -= 1
            continue

        _npiani = max(1, min(4, int(round(_h_eff / 3.25))))
        _fh = _h_eff / _npiani
        _nc = max(1, int(_p.L / 2.85))
        _w_col = _p.L / _nc
        _ops = []
        _scuri_col = _R.choice(_SCURI_SP)
        _legno_col = _R.choice(_LEGNI_SP)
        _port_col = _R.randrange(_nc)
        # Profferlo viterbese autentico sui fronti medievali in pietra con sufficiente spazio stradale (non invade la carreggiata)
        _con_profferlo = _usa_pietra and _bd >= 2.85 and _p.L >= 7.2 and _npiani >= 2 and (_n_sp % 3 == 1)
        _pm_bal = _p.L * .32 if _con_profferlo else -99.0
        _py_bal = _yt + 1.48

        for _fl in range(_npiani):
            _y_base = _yt + _fl * _fh
            for _ci in range(_nc):
                _m = (_ci + .5) * _w_col + _R.uniform(-.10, .10)
                if _m < .75 or _m > _p.L - .75:
                    continue
                if _fl == 0:
                    _g_loc = _p.terra(_m, .3)
                    if _con_profferlo and abs(_m - _pm_bal) < 2.2:
                        continue
                    if _ci == _port_col and _fh >= 2.8:
                        _w_p = min(1.35, _w_col * .52)
                        _arco = _usa_pietra and (_R.random() < .72)
                        _hp = min(2.35, _fh - .55)
                        if _arco:
                            _o = ap(_m, _w_p, _g_loc - .1, _g_loc + _hp - _w_p * .45, 'p', r=_w_p * .48, dav=0, legno=_legno_col, inc=.38)
                            _ops.append(_o)
                        else:
                            _ops.append(ap(_m, _w_p, _g_loc - .1, _g_loc + _hp, 'p', cor='semplice', l=.18, dav=0, tc=_tc_cor, legno=_legno_col, inc=.35))
                    elif _R.random() < .58 and _fh >= 2.7:
                        # Finestra piccola con inferriata al piano terra (tipica dei vicoli di San Pellegrino)
                        _ops.append(ap(_m, min(.85, _w_col * .38), _g_loc + 1.35, min(_y_base + _fh - .35, _g_loc + 2.25), cor='semplice', l=.12, tc=_tc_cor, grata=1, telaio='#4a3a2c'))
                else:
                    if _R.random() < .08 and _nc > 1:
                        continue
                    _wf = min(1.05, _w_col * .44)
                    _is_balc = (not _con_profferlo) and _fl == 1 and _bd >= 2.5 and _ci == _port_col and _R.random() < .42
                    _yf0 = (_y_base + .10) if _is_balc else (_y_base + .85)
                    _yf1 = min(_y_base + _fh - .38, _yf0 + (2.15 if _is_balc else 1.42))
                    if _yf1 - _yf0 < .65:
                        continue
                    _con_scuri = _scuri_col if _R.random() < .72 else None
                    _ops.append(ap(_m, _wf, _yf0, _yf1, cor='semplice', l=.13, tc=_tc_cor, dav=0 if _is_balc else 1, telaio='#4e3b2b', scuri=_con_scuri, _balc=_is_balc))

        if _con_profferlo:
            # Porta rialzata sul ballatoio del profferlo + arco cantina sottoscala
            _ops.append(ap(_pm_bal, 1.05, _py_bal, min(_top - .8, _py_bal + 2.10), 'p', cor='semplice', l=.16, dav=0, tc=_tc_cor, legno=_legno_col, inc=.36))

        _p.parete(0, _p.L, _g, _top, _tm, _tinta, _ops)
        for _o in _ops:
            _p.apri(_o, _R, _zoc_c if _usa_pietra else _tinta, _tm)
            if _o['k'] == 'p' and _o['r']:
                _p.ghiera(_o, .24, 0, .06, _tc_cor, chiave=True)
            if _o.get('_balc'):
                _p.balcone(_o['m'] - _o['w'] * .78, _o['m'] + _o['w'] * .78, _o['b'] - .06, pr=.78, tinta=_pal[2], ferro=FERRO, mens=2, pietra=_tc_cor)

        # Costruzione 3D completa del profferlo viterbese (ballatoio, scala in peperino, parapetto, sottoscala ad arco e tettoia di coppi)
        if _con_profferlo:
            _g0 = _p.terra(_pm_bal, .5)
            _b0, _b1 = max(.2, _pm_bal - .90), min(_p.L - .2, _pm_bal + .90)
            _prof = 1.08
            _p.box(_b0, _b1, _g0 - .4, _py_bal, 0, _prof, 'conci', _zoc_c, facce='fsda')
            _p.solido(_b0, _b1, _g0 - .4, _py_bal, 0, _prof)
            # 7 gradini in peperino che scendono lungo la facciata
            _ng = 7
            for _ig in range(_ng):
                _yg = _py_bal - (_ig + 1) * ((_py_bal - _g0) / _ng)
                _xg = _b1 + _ig * .28
                if _xg + .28 > _p.L - .1:
                    break
                _p.box(_xg, _xg + .28, _g0 - .4, _yg, 0, _prof, 'pietra', _tc_cor, facce='fda')
                _p.solido(_xg, _xg + .28, _g0 - .4, _yg, 0, _prof)
            # Parapetto pieno in conci di peperino lungo ballatoio e scala
            _p.box(_b0 - .18, _b0, _g0 - .4, _py_bal + .88, 0, _prof + .18, 'conci', _tc_cor, facce='frsda')
            _p.box(_b0 - .18, _b1 + .10, _g0 - .4, _py_bal + .88, _prof, _prof + .18, 'conci', _tc_cor, facce='frsda')
            for _is in range(5):
                _xs = _b1 + .10 + _is * .40
                if _xs + .40 > _p.L - .1:
                    break
                _ys = _py_bal + .82 - _is * .24
                _p.box(_xs, _xs + .40, _g0 - .4, _ys, _prof, _prof + .18, 'conci', _tc_cor, facce='frsda')
            _p.solido(_b0 - .18, min(_p.L - .1, _b1 + 2.1), _g0 - .4, _py_bal + .88, _prof, _prof + .18)
            # Tettoia in coppi sopra il ballatoio del profferlo (sostenuta da due mensole in legno/pietra)
            _ytet = min(_top - .4, _py_bal + 2.55)
            _p.quad([(_b0 - .15, _ytet - .28, _prof + .32), (_b1 + .25, _ytet - .28, _prof + .32), (_b1 + .25, _ytet + .18, 0), (_b0 - .15, _ytet + .18, 0)], (0, 1, .65), 'coppi', lin('#9c6a4c'), (_b1 - _b0 + .4, 1.4))
            for _xm in (_b0 + .08, _b1 - .08):
                _p.mensola(_xm, _ytet - .36, .14, .95, .36, _tc_cor)

        # Marcapiano in peperino tra i piani + buche pontaie medievali sotto la gronda
        if _npiani >= 2:
            _p.cornice(0, _p.L, _yt + _fh - .08, .15, .10, _tc_cor, giro=False)
        if _usa_pietra and _p.L > 4.2:
            for _kb in range(int((_p.L - 1.2) / 1.55)):
                _xb = .85 + _kb * 1.55
                _p.box(_xb - .07, _xb + .07, _top - .85, _top - .70, 0, .025, 'pietra', lin('#3d3832'), facce='f', liv=0)

        _p.gronda(_top + .12, .48, '#5d4736', '#9c6a4c')
        zoccolo(_p, .34, .05, _zoc_c)
        if _p.L > 5.0 and _R.random() < .65:
            _p.pluviale(_p.L - .18, _top - .1)
        if _usa_pietra and not _con_profferlo and _p.L > 6.0 and _R.random() < .22:
            edera(_p, .1, 1.4, _yt + 1.0, min(_top - 1.2, _yt + 4.8), seme=_idx + 1)

print(f'Quartiere San Pellegrino / Borgolungo: {_n_sp} fronti modellati', flush=True)
