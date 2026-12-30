"""Quote del terreno già calcolate da terreno.py, rilette dal file del gioco (passo 2 cm): evita di rifare due minuti di calcolo a ogni prova."""
import gzip
from base import *
_f = gzip.open(f'{USCITA}/viterbo-terreno.bin').read(); _n = int.from_bytes(_f[:4], 'little'); _t = json.loads(_f[4:4 + _n]); _g = _t['griglie'][0]; nx, nz, PASSO = _g['nx'], _g['nz'], _g['p']
h = np.frombuffer(_f, '<i2', nx * nz, 4 + _n).reshape(nz, nx).astype(np.int64); h[:, 0] = h[:, 0].cumsum(); h = h.cumsum(1) * _t['q'] + _t['base']
_h0 = h.copy()
def H(p):
    u = (np.asarray(p)[:, 0] - _g['x']) / PASSO; v = (np.asarray(p)[:, 1] - _g['z']) / PASSO; i = np.clip(u.astype(int), 0, nx - 2); j = np.clip(v.astype(int), 0, nz - 2); a, b = u - i, v - j
    A, B, C, D = h[j, i], h[j, i + 1], h[j + 1, i], h[j + 1, i + 1]      # stessi triangoli del gioco (carta.js): su un muro di sostegno la media dei quattro nodi sbaglierebbe di oltre un metro
    return np.where(a + b <= 1, A + (B - A) * a + (C - A) * b, D + (C - D) * (1 - a) + (B - D) * (1 - b))
def scrivi(h):
    i = np.round((h - _t['base']) / _t['q']).astype(np.int64); d = i.copy(); d[:, 1:] = i[:, 1:] - i[:, :-1]; d[1:, 0] = i[1:, 0] - i[:-1, 0]; assert abs(d).max() < 32767
    open(f'{USCITA}/viterbo-terreno.bin', 'wb').write(gzip.compress(_f[:4 + _n] + d.astype('<i2').tobytes() + _f[4 + _n + nx * nz * 2:], 9))
